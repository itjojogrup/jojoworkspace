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
        "insert into workspace_core.organization(name) values ('Integration test') returning id",
      )
    ).rows[0].id;
  }
  async function issue(id, manage) {
    const token = randomBytes(32).toString("hex");
    await db.query(
      "insert into workspace_core.module_session values(sha256(convert_to($1,'UTF8')),$2,gen_random_uuid(),$3,now()+interval '5 minutes')",
      [token, id, manage],
    );
    return token;
  }
  const id = await create(),
    admin = await issue(id, true),
    viewer = await issue(id, false),
    other = await issue(await create(), true);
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
  await call("0".repeat(64), 401);
  const initial = await call(admin, 200);
  assert.deepEqual(initial.active, ["finance", "hr"]);
  const change = {
    revision: 0,
    active: ["attendance", "finance", "hr"],
    mode: "integrated",
  };
  await call(viewer, 403, change);
  await call(admin, 200, change);
  await call(admin, 409, change);
  await call(admin, 400, { ...change, revision: 1, active: initial.active });
  assert.equal((await call(other, 200)).revision, 0);
  assert.equal((await call(viewer, 200)).mode, "integrated");
  await db.query(
    "INSERT INTO workspace_core.source_setting VALUES ($1,'hr','test','integrated','attendance')",
    [id],
  );
  const manual = { revision: 1, active: initial.active, mode: "manual" };
  await call(admin, 409, manual);
  assert.equal((await call(admin, 200)).mode, "integrated");
  await db.query(
    "DELETE FROM workspace_core.source_setting WHERE organization_id=$1 AND data_key='test'",
    [id],
  );
  await call(admin, 200, manual);
  assert.equal(
    (
      await db.query(
        "select * from workspace_core.module_audit where organization_id=$1",
        [id],
      )
    ).rowCount,
    2,
  );
  console.log("Integration passed");
} finally {
  await db.end();
}
