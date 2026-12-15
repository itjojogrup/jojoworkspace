import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
import worker from "./worker.mjs";

const db = new PGlite();
const originalFetch = globalThis.fetch;
try {
  const dir = new URL("../../database/migrations/", import.meta.url);
  for (const file of readdirSync(dir).filter(f => /^00[1-6]_.*\.sql$/.test(f)).sort())
    await db.exec(readFileSync(new URL(file, dir), "utf8"));
  await db.exec(execFileSync(process.execPath, ["gateway.mjs"], { encoding: "utf8" }));
  await db.exec(`
    SET search_path=jojo_workspace_dev;
    INSERT INTO organization(name) VALUES ('A'),('B');
    INSERT INTO users(name,email,role_id,organization_id,password_hash)
    SELECT alias,alias||'@example.invalid',r.id,o.id,'!test'
    FROM (VALUES ('maker','hr','A'),('peer','hr','A'),('reviewer','owner','A'),
      ('other','owner','B'),('limited','outlet_supervisor','A')) v(alias,role,org)
    JOIN roles r ON r.code=v.role JOIN organization o ON o.name=v.org;
    UPDATE module_setting SET enabled=true WHERE module_code IN ('operations','self_service');
  `);
  const token = n => n.toString(16).padStart(64, "0");
  const hash = n => createHash("sha256").update(token(n)).digest("hex");
  const issue = (n, name, minutes=10) => db.query(`
    INSERT INTO account_session SELECT decode($1,'hex'),account_uuid,
    now()+$3::int*interval '1 minute' FROM users WHERE name=$2`, [hash(n),name,minutes]);
  const call = async (n, action="session", data={}) => {
    const { rows } = await db.query("SELECT web_call($1,$2) AS result",
      [hash(n), JSON.stringify({ action, ...data })]);
    return rows.length ? JSON.parse(rows[0].result) : null;
  };
  for (const [i, name] of ['maker','peer','reviewer','other','limited'].entries())
    await issue(i+1,name);
  const create = module => ({ module, kind: module === "finance" ? "period" : "report",
    title:"QA", scope:"A", due:"2026-12-15", target:"100", actual:"75" });
  assert.equal(await call(5,"work_create",create("operations")),null);
  const leave = await call(5,"work_create",{...create("self_service"),kind:"leave"});
  const submit = { module:"self_service", id:leave.id, revision:1, to:"review" };
  assert.ok(await call(5,"work_move",submit));
  const approve = { ...submit, revision:2, to:"approved" };
  assert.equal(await call(5,"work_move",approve),null);
  assert.ok(await call(2,"work_move",approve));
  for (const module of ["finance","operations"]) {
    const { id } = await call(1,"work_create",create(module));
    const move = (n,revision,to) => call(n,"work_move",{ module,id,revision,to });
    assert.ok(await move(1,1,"review"));
    assert.equal(await move(1,2,"approved"),null);
    assert.equal(await move(4,2,"approved"),null);
    assert.deepEqual(await call(4,"work_list",{module}),{items:[]});
    if (module === "finance") {
      assert.equal(await move(2,2,"approved"),null);
      assert.ok(await move(3,2,"approved"));
    } else {
      assert.ok(await move(2,2,"draft"));
      assert.ok(await call(1,"work_edit",{...create(module),id,revision:3,note:"updated"}));
      assert.ok(await move(1,4,"review"));
      assert.ok(await move(2,5,"approved"));
    }
    assert.equal(await move(3,2,"approved"),null);
    const events = await db.query("SELECT state FROM work_event WHERE item_id=$1 ORDER BY revision",[id]);
    assert.deepEqual(events.rows.map(e=>e.state),module==="finance"
      ? ["draft","review","approved"] : ["draft","review","draft","draft","review","approved"]);
  }
  await issue(6,"maker",-1);
  assert.equal(await call(6),null);
  assert.equal(await call(6,"logout_all"),null);
  assert.ok(await call(1));
  await issue(7,"maker");
  await call(7,"logout");
  assert.equal(await call(7),null);
  await issue(8,"maker");
  globalThis.fetch = async (_,init) => {
    const {query,params} = JSON.parse(init.body);
    const {rows} = await db.query(query,params);
    return Response.json({rows});
  };
  const logout = origin => worker.fetch(new Request("https://workspace.example/logout-all",{
    method:"POST", headers:{ origin, cookie:"__Host-work="+token(1) }
  }),{WEB_DATABASE_URL:"test",WEB_PEPPER:"test"});
  assert.equal((await logout("https://other.example")).status,403);
  assert.ok(await call(8));
  const response = await logout("https://workspace.example");
  assert.equal(response.status,303);
  assert.match(response.headers.get("set-cookie"),/Max-Age=0/);
  assert.equal(await call(1),null);
  assert.equal(await call(8),null);
  assert.ok(await call(2));
  await db.exec("UPDATE users SET role_id=(SELECT id FROM roles WHERE code='hr') WHERE name='reviewer'");
  await db.exec("UPDATE users SET is_active=0 WHERE name='peer'");
  await db.exec("UPDATE users SET is_active=1 WHERE name='peer'");
  assert.equal(await call(2),null);
  assert.equal(await call(3),null);
  assert.ok(await call(4));
  console.log("Approval, organization isolation, expiry and revocation passed");
} finally {
  globalThis.fetch = originalFetch;
  await db.close();
}
