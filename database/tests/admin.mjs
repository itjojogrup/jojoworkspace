import { execFileSync } from "node:child_process";
import pg from "pg";
import { randomBytes } from "node:crypto";
import assert from "node:assert/strict";
const db = new pg.Client({
  host: "127.0.0.1",
  port: Number(process.env.TEST_PORT || 55433),
  user: "workspace",
  database: "workspace",
  password: process.env.POSTGRES_PASSWORD,
});
await db.connect();
try {
  async function create() {
    return (
      await db.query(
        "insert into jojo_workspace_dev.organization(name) values ('Integration test') returning id",
      )
    ).rows[0].id;
  }
  const url = "http://127.0.0.1:3000/api/session";
  const password = randomBytes(24).toString("hex");
  async function issue(id, role) {
    const email = randomBytes(12).toString("hex") + "@example.invalid";
    execFileSync("target/debug/create-account", [id, email, role], {
      input: password,
      env: {
        ...process.env,
        WORKSPACE_DATABASE_URL: "",
        MODULE_DB_HOST: "127.0.0.1",
        MODULE_DB_PORT: process.env.TEST_PORT || "55433",
        MODULE_DB_PASSWORD: process.env.POSTGRES_PASSWORD || "local-test",
      },
    });
    const login = (password) =>
      fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
    assert.equal((await login("invalid")).status, 401);
    const res = await login(password);
    assert.equal(res.status, 200);
    return (await res.json()).token;
  }
  const id = await create(),
    admin = await issue(id, "owner"),
    viewer = await issue(id, "hr"),
    other = await issue(await create(), "owner");
  const request = async (token, action, fields = {}, status = 200) => {
    const response = await fetch("http://127.0.0.1:3000/api/admin", {
      method: "POST",
      headers: {
        authorization: "Bearer " + token,
        "content-type": "application/json",
      },
      body: JSON.stringify({ action, ...fields }),
    });
    assert.equal(response.status, status, action + " " + response.status);
    return response.ok ? response.json() : null;
  };
  const tag = randomBytes(5).toString("hex");
  const add = async (action, fields = {}) =>
    (await request(admin, action, { name: tag + action, ...fields })).id;
  await request("0".repeat(64), "read", {}, 403);
  await request(await issue(id, "area_manager"), "read", {}, 403);
  const brand = await add("brand", { code: tag });
  const company = await add("company", { brand });
  const location = await add("location", { brand, company, zone: "Asia/Pontianak" });
  const division = await add("division"),
    position = await add("position", { division });
  const exitReason = await add("reason");
  const placement = { company, location, position };
  const employee = {
    name: "Test",
    code: tag,
    join: "2025-01-01",
    ...placement,
  };
  await request(other, "create", employee, 403);
  assert.equal((await request(other, "read")).reasons.length, 0);
  const second = await add("brand", { code: "B" + tag, name: "Second" + tag });
  const wrong = await add("location", {
    name: "Other" + tag,
    brand: second,
    company: await add("company", { brand: second, name: "OtherCV" + tag }),
    zone: "Asia/Jakarta",
  });
  await request(admin, "create", { ...employee, location: wrong }, 403);
  const moved = await add("location", {
    name: "Moved" + tag,
    brand,
    company,
    zone: "Asia/Jakarta",
  });
  const staff = await add("create", employee);
  const before = await request(viewer, "read");
  assert.equal(before.staff.length, 1);
  assert.equal((await request(other, "read")).staff.length, 0);
  const edit = {
    id: staff,
    name: "Updated",
    reason: "Correction",
    revision: before.staff[0].revision,
    ...placement,
    location: moved,
  };
  await request(viewer, "edit", edit);
  await request(viewer, "edit", edit, 403);
  const changed = (await request(admin, "read")).staff[0];
  assert.equal(changed.name, "Updated");
  assert.equal(String(changed.location_id), moved);
  const exit = {
    id: staff,
    exitDate: "2025-03-01",
    exitReason,
    revision: changed.revision,
  };
  await request(admin, "exit", { ...exit, exitDate: "2024-01-01" }, 403);
  await request(admin, "exit", exit);
  assert.equal((await request(admin, "read")).staff[0].active, false);
  const jobData = {
    name: "QA",
    location,
    position,
    employment: "PKWT",
    description: "QA",
    count: "1",
  };
  await request(admin, "job", jobData, 403);
  const rec = (
    await db.query(
      "insert into jojo_recruitment_dev.recruiters(email,password_hash) values($1,'disabled') returning id",
      [tag + "@example.invalid"],
    )
  ).rows[0].id;
  await db.query(
    "insert into jojo_workspace_dev.hr_recruiter select id,organization_id,$2 from jojo_workspace_dev.session_principal where organization_id=$1 and role_code='owner'",
    [id, rec],
  );
  await db.query(
    "update jojo_workspace_dev.module_setting set enabled=true where module_code='recruitment' and organization_id=$1",
    [id],
  );
  await request(viewer, "job", jobData, 403);
  const job = await add("job", jobData);
  const application = (
    await db.query(
      "insert into jojo_recruitment_dev.applications(job_id,full_name,email,phone,cv_key) values($1,'Example',$2,'000','test') returning id",
      [job, tag + "@example.invalid"],
    )
  ).rows[0].id;
  const transition = {
    id: application,
    from: "Applied",
    to: "Screening",
    reason: "QA",
  };
  await request(admin, "stage", { ...transition, to: "Hired" }, 400);
  await request(admin, "stage", transition);
  await request(admin, "stage", transition, 403);
  assert.equal(
    (await request(admin, "read")).applications[0].stage,
    "Screening",
  );
  assert.equal(
    (
      await db.query(
        "select count(*) from jojo_workspace_dev.hr_event where organization_id=$1",
        [id],
      )
    ).rows[0].count,
    "14",
  );
  await db.query(
    "update jojo_workspace_dev.module_setting set enabled=false where module_code='hr' and organization_id=$1",
    [id],
  );
  await request(admin, "read", {}, 403);
  const recruitment = await request(admin, "recruitment_read");
  assert.equal(recruitment.staff.length, 0);
  assert.equal(recruitment.companies.length, 0);
  assert.equal(recruitment.applications[0].stage, "Screening");
  await request(admin, "create", employee, 403);
  console.log("Admin integration passed");
} finally {
  await db.end();
}
