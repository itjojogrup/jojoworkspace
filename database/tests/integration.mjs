import { readFileSync } from "node:fs";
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
  async function call(token, status, body) {
    const res = await fetch("http://127.0.0.1:3000/api/modules", {
      headers: {
        authorization: "Bearer " + token,
        "content-type": "application/json",
      },
      method: body ? "PUT" : "GET",
      body: JSON.stringify(body),
    });
    assert.equal(res.status, status);
    if (res.ok) return res.json();
  }
  const testHR = process.env.TEST_HR === "1";
  async function search(token, status, options = {}) {
    const res = await fetch("http://127.0.0.1:3000/api/employees", {
      method: "POST",
      headers: {
        authorization: "Bearer " + token,
        "content-type": "application/json",
      },
      body: JSON.stringify({ page: 0, active: true, query: "", ...options }),
    });
    assert.equal(res.status, status);
    if (res.ok) return res.json();
  }
  if (testHR) {
    await db.query("BEGIN");
    await db.query(readFileSync("database/tests/hr-fixture.sql", "utf8"));
    await db.query(readFileSync("database/adapters/jojo_hr.sql", "utf8"));
    await db.query("INSERT INTO jojo_workspace_dev.hr_company VALUES (1,$1)", [id]);
    await db.query("COMMIT");
    assert.equal((await search(other, 200)).mapped, false);
    const first = await search(viewer, 200, { query: "kASir" });
    assert.equal(first.rows.length, 20);
    assert.equal(first.more, true);
    assert.equal(JSON.stringify(first).includes("private"), false);
    assert.equal((await search(admin, 200, { page: 1 })).rows.length, 1);
    assert.equal(
      (await search(viewer, 200, { active: false })).rows[0].code,
      "K22",
    );
    assert.equal((await search(admin, 200, { query: "K23" })).rows.length, 0);
    await search(admin, 400, { page: -1 });
    await search("0".repeat(64), 401);
  }
  await call("0".repeat(64), 401);
  const initial = await call(admin, 200);
  assert.deepEqual(initial.active, ["finance", "hr"]);
  const change = {
    revision: 0,
    active: ["attendance", "finance", "hr"],
    mode: "integrated",
  };
  await call(viewer, 403, change);
  for (const role of [
    "operations_manager",
    "area_manager",
    "outlet_supervisor",
  ]) {
    const token = await issue(id, role);
    assert.equal((await call(token, 200)).role, role);
    await call(token, 403, change);
    if (testHR) await search(token, 403);
  }
  await call(admin, 200, change);
  await call(admin, 409, change);
  await call(admin, 400, { ...change, revision: 1, active: initial.active });
  assert.equal((await call(other, 200)).revision, 0);
  assert.equal((await call(viewer, 200)).mode, "integrated");
  await db.query(
    "INSERT INTO jojo_workspace_dev.source_setting VALUES ($1,'hr','test','integrated','attendance')",
    [id],
  );
  const manual = { revision: 1, active: initial.active, mode: "manual" };
  await call(admin, 409, manual);
  assert.equal((await call(admin, 200)).mode, "integrated");
  await db.query(
    "DELETE FROM jojo_workspace_dev.source_setting WHERE organization_id=$1 AND data_key='test'",
    [id],
  );
  await call(admin, 200, manual);
  assert.equal(
    (
      await db.query(
        "select * from jojo_workspace_dev.module_audit where organization_id=$1",
        [id],
      )
    ).rowCount,
    2,
  );
  await db.query(
    "UPDATE jojo_workspace_dev.users SET role_id=(SELECT id FROM jojo_workspace_dev.roles WHERE code='area_manager') WHERE organization_id=$1 AND role_id=(SELECT id FROM jojo_workspace_dev.roles WHERE code='owner')",
    [id],
  );
  await call(admin, 401);
  if (testHR) {
    await search(admin, 401);
    await db.query(
      "UPDATE jojo_workspace_dev.module_setting SET enabled=false WHERE organization_id=$1 AND module_code='hr'",
      [id],
    );
    await search(viewer, 403);
  }
  assert.equal(
    (
      await fetch(url, {
        method: "DELETE",
        headers: { authorization: "Bearer " + viewer },
      })
    ).status,
    204,
  );
  await call(viewer, 401);
  console.log("Integration passed");
} finally {
  await db.end();
}
