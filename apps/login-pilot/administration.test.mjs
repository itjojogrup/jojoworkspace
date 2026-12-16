import { PGlite } from "@electric-sql/pglite";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import worker from "./worker.mjs";
const db = new PGlite();
const sha = (s) => createHash("sha256").update(s).digest("hex");
const token = (n) => String(n).repeat(64);
try {
  await db.exec(`create schema jojo_workspace_dev;set search_path=jojo_workspace_dev;
 create table organization(id uuid primary key default gen_random_uuid(),name text);
 create table areas(id serial primary key,code text unique,name text,is_active int default 1);
 create table roles(id serial primary key,code text unique,name text,is_system int);
 create table users(id serial primary key,name text, email text unique,role_id int,organization_id uuid,account_uuid uuid default gen_random_uuid(),password_hash text,invite_digest text,invite_until timestamptz,last_login_at timestamp,is_active int,session_version int default 0,failed int,locked_until timestamptz);
 create view session_principal as select account_uuid id,organization_id,email,r.code role_code,is_active=1 enabled from users u join roles r on r.id=u.role_id;
 create table account_session(token_hash bytea,account_id uuid,expires_at timestamptz);
 create table hr_event(id serial,organization_id uuid,actor_id uuid,action text,entity_id bigint,reason text,recorded_at timestamptz default now());
 create table module_audit(organization_id uuid,revision bigint,actor_id uuid,recorded_at timestamptz);
 create table work_event(item_id uuid,revision int,actor uuid,state text,recorded_at timestamptz);
 create table work_item(id uuid,organization_id uuid);
 create schema jojo_recruitment_dev;
 create table jojo_recruitment_dev.recruiters(id serial primary key,email text unique,password_hash text,role text,active int);
 create table hr_recruiter(account_id uuid primary key,organization_id uuid,recruiter_id int);
 insert into roles(code,name) values('owner','Owner'),('hr','HR'),('area_manager','Area');
 insert into organization(name) values('A'),('B');
 insert into users(name,email,role_id,organization_id,is_active,password_hash)
 select n,n||'@example.invalid',r,o.id,1,'$2dummy' from (values('one',1,'A'),('two',2,'A'),('three',1,'B'),('four',2,'B')) v(n,r,org) join organization o on o.name=v.org;
 `);
  await db.exec(
    readFileSync(new URL("./team.test.sql", import.meta.url), "utf8"),
  );
  await db.exec(
    readFileSync(new URL("./team-schema.sql", import.meta.url), "utf8"),
  );
  const generated = process.env.GATEWAY_FIXTURE
    ? readFileSync(process.env.GATEWAY_FIXTURE, "utf8")
    : execFileSync(process.execPath, ["gateway.mjs"], { encoding: "utf8" });
  await db.exec(generated);
  for (const [i, name] of ["one", "two", "three"].entries())
    await db.query(
      "insert into account_session select decode($1,'hex'),account_uuid,now()+interval '1 hour' from users where name=$2",
      [sha(token(i + 1)), name],
    );
  const call = async (n, action, data = {}) => {
    const { rows } = await db.query("select web_call($1,$2) result", [
      sha(token(n)),
      JSON.stringify({ action, ...data }),
    ]);
    return rows.length ? JSON.parse(rows[0].result) : null;
  };
  const dir = async (n = 1) => (await call(n, "admin_directory")).users;
  assert.equal(await call(2, "admin_directory"), null);
  assert.equal(await call(2, "admin_audit"), null);
  const user = async (name, n) => (await dir(n)).find((x) => x.name === name);
  assert.equal((await dir()).length, 2);
  assert.equal(await user("four"), undefined);
  const change = async (target, verb, entity = "hr") =>
    call(1, "admin_user", {
      verb,
      entity,
      id: String(target.id),
      version: target.version,
      reason: "QA test",
    });
  assert.equal(await change(await user("one"), "disable"), null);
  assert.equal(await change(await user("four", 3), "disable"), null);
  const who = await user("two");
  assert.equal(await change(who, "role", "owner"), null);
  const rights = {
    entity: "hr",
    permission: "employees",
    reason: "QA test",
    verb: "block",
  };
  assert.equal(await call(2, "admin_access", rights), null);
  assert.ok(await call(1, "admin_access", rights));
  assert.deepEqual((await call(1, "admin_directory")).roles[1].blocked, [
    "employees",
  ]);
  assert.equal(await call(2, "create"), null);
  assert.deepEqual((await call(3, "admin_directory")).roles[1].blocked, []);
  assert.ok(await call(1, "admin_access", { ...rights, verb: "restore" }));
  assert.ok(await change(who, "role", "area_manager"));
  assert.equal(await change(who, "disable"), null);
  assert.equal(
    (
      await db.query(
        "select * from account_session where token_hash=decode($1,'hex')",
        [sha(token(2))],
      )
    ).rows.length,
    0,
  );
  assert.ok(await change(await user("two"), "disable"));
  assert.ok(await change(await user("two"), "enable"));
  const payload = {
    action: "admin_user",
    verb: "invite",
    name: "New",
    email: "new@example.invalid",
    entity: "hr",
    reason: "QA test",
  };
  const origin = "https://example.invalid";
  globalThis.fetch = async (_, init) => {
    const { query, params } = JSON.parse(init.body);
    return Response.json({ rows: (await db.query(query, params)).rows });
  };
  const body = JSON.stringify(payload);
  const resp = await worker.fetch(
    new Request(origin + "/api/admin", {
      method: "POST",
      headers: {
        origin,
        cookie: "__Host-work=" + token(1),
        "content-type": "application/json",
        "content-length": String(body.length),
      },
      body,
    }),
    { WEB_DATABASE_URL: "mock", WEB_PEPPER: "mock" },
  );
  const { inviteCode } = await resp.json();
  assert.equal(inviteCode.length, 32);
  assert.equal(
    (await db.query("select invite_digest from users where name='New'")).rows[0]
      .invite_digest,
    sha(inviteCode),
  );
  assert.equal((await user("New")).status, "Diundang");
  await db.exec(
    "update users set invite_until=now()-interval '1 minute' where name='New'",
  );
  assert.equal(
    await call(4, "activate", {
      email: payload.email,
      invite: sha(inviteCode),
      proof: sha("testing"),
    }),
    null,
  );
  assert.equal((await user("New")).status, "Belum aktif");
  const renewed = await user("New");
  assert.ok(
    await call(1, "admin_user", {
      id: String(renewed.id),
      version: renewed.version,
      verb: "renew",
      reason: "QA test",
      invite: sha("new code"),
    }),
  );
  assert.equal(
    await call(4, "activate", {
      email: payload.email,
      invite: sha(inviteCode),
      proof: sha("testing"),
    }),
    null,
  );
  assert.ok(await change(await user("New"), "cancel"));
  const log = await call(1, "admin_audit", {
    page: "0",
    source: "Administrasi",
  });
  assert.equal(log.events.length, 8);
  assert.equal(JSON.stringify(log).includes(inviteCode), false);
  assert.equal((await call(3, "admin_audit", { page: "0" })).events.length, 0);
  await db.exec(`
 INSERT INTO roles(code,name) VALUES('operations_manager','Manager'),('outlet_supervisor','Supervisor');
 CREATE TABLE module_setting(organization_id uuid,module_code text,enabled bool);
 INSERT INTO module_setting SELECT id,x,true FROM organization,unnest(array['operations','attendance','training','finance','performance','self_service']) x;
 ALTER TABLE work_item ALTER COLUMN id SET DEFAULT gen_random_uuid(),ADD COLUMN module_code text, ADD COLUMN kind text, ADD COLUMN title text, ADD COLUMN scope text, ADD COLUMN due date, ADD COLUMN note text, ADD COLUMN target numeric, ADD COLUMN actual numeric, ADD COLUMN author uuid, ADD COLUMN revision int default 1, ADD COLUMN state text default 'draft', ADD COLUMN updated_at timestamptz default now();`);
  const upgrade = readFileSync(
    new URL("./roles-upgrade.sql", import.meta.url),
    "utf8",
  );
  await db.exec(upgrade);
  await db.exec(upgrade);
  assert.equal((await call(1, "admin_directory")).roles.length, 12);
  assert.ok(
    await call(1, "admin_user", {
      verb: "rename",
      id: String(renewed.id),
      version: (await user("New")).version,
      name: "Test rename",
      reason: "QA test",
    }),
  );
  assert.ok(await user("Test rename"));
  for (const [i, role] of [
    "finance",
    "auditor",
    "training",
    "staff",
    "area_manager",
    "payroll",
    "recruiter",
    "it_admin",
  ].entries()) {
    const n = i + 4;
    await db.query(
      "insert into users(name,email,role_id,organization_id,is_active,password_hash) select code,code||'@example.invalid',roles.id,o.id,1,'!test' from roles,organization o where o.name='A' and code=$1",
      [role],
    );
    await db.query(
      "insert into account_session select decode($1,'hex'),account_uuid,now()+interval '1 hour' from users where name=$2",
      [sha(token(n)), role],
    );
    assert.equal(await call(n, "admin_directory"), null);
    assert.ok(await call(n, "work_list", { module: "self_service" }));
    for (const module of [
      "operations",
      "training",
      "finance",
      "attendance",
      "performance",
    ]) {
      const allowed =
        role === "area_manager"
          ? ["operations", "attendance", "performance"].includes(module)
          : role === "training"
            ? module === "training"
            : ["finance", "payroll"].includes(role) && module === "finance";
      assert.equal(!!(await call(n, "work_list", { module })), allowed);
    }
  }
  assert.ok(await change(await user("recruiter"), "assign_recruiter"));
  assert.equal((await user("recruiter")).assigned, true);
  assert.equal(await change(await user("recruiter"), "assign_recruiter"), null);
  assert.equal(await change(await user("staff"), "assign_recruiter"), null);
  const audit = await call(5, "admin_audit", { page: "0" });
  assert.ok(
    audit.events.length &&
      audit.events.every((x) => x.actor === "Internal" && x.note === null),
  );
  const draft = {
    module: "finance",
    kind: "period",
    title: "A",
    scope: "B",
    due: "2027-01-01",
  };
  const { id } = await call(4, "work_create", draft);
  const move = (n, revision, to) =>
    call(n, "work_move", { module: "finance", id, revision, to });
  const list = async (n, archive = "no") =>
    (await call(n, "work_list", { module: "finance", archive })).items;
  assert.equal((await list(9)).length, 0);
  assert.equal(await move(9, 1, "archived"), null);
  assert.ok(
    await call(4, "work_edit", { ...draft, id, revision: 1, title: "C" }),
  );
  assert.equal(await move(4, 1, "archived"), null);
  assert.ok(await move(4, 2, "archived"));
  assert.equal((await list(4)).length, 0);
  assert.equal((await list(4, "yes"))[0].title, "C");
  assert.equal(await move(4, 3, "review"), null);
  assert.equal(await call(4, "work_edit", { ...draft, id, revision: 3 }), null);
  assert.ok(await move(4, 3, "restore"));
  assert.ok(await move(4, 4, "review"));
  assert.equal(await move(4, 5, "archived"), null);
  assert.equal(await move(4, 5, "approved"), null);
  assert.ok(await move(1, 5, "approved"));
  assert.ok(
    await call(1, "admin_access", {
      ...rights,
      entity: "finance",
      permission: "submit",
    }),
  );
  assert.equal(await call(4, "work_create", draft), null);
  await db.exec(
    "insert into module_setting select id,'hr',true from organization",
  );
  const team = (n = 1) => call(n, "team_list");
  const save = async (verb, id, dest, extra = {}, n = 1) =>
    call(n, "team_change", {
      version: (await team(n)).version,
      reason: "Test",
      verb,
      id,
      dest,
      ...extra,
    });
  assert.equal((await team()).staff.length, 2);
  assert.equal((await team()).activeCount, 3);
  assert.equal((await team()).closedCount, 1);
  assert.equal((await team()).dateCount, 1);
  assert.equal((await team(8)).activeCount, undefined);
  assert.equal((await team(3)).staff.length, 1);
  assert.equal(await team(7), null);
  assert.equal((await team(8)).staff.length, 0);
  assert.equal(
    await save("area", null, null, { name: "Test", code: "T" }, 8),
    null,
  );
  assert.ok(await save("area", null, null, { name: "North", code: "N" }));
  assert.ok(await save("place", 1, 1));
  assert.equal(await save("place", 3, 1), null);
  assert.equal(await save("archive_area", 1), null);
  assert.ok(await save("report", 1, 2));
  assert.equal(await save("report", 2, 1), null);
  assert.equal(await save("report", 2, 3), null);
  const manager = (await user("area_manager")).id;
  assert.equal(await save("grant", manager, 3, { scope: "OUTLET" }), null);
  assert.equal(await save("grant", manager, 1, { scope: "BRAND" }), null);
  assert.ok(await save("grant", manager, 1, { scope: "AREA" }));
  assert.equal((await team(8)).staff.length, 1);
  assert.equal((await team(8)).staff[0].boss, null);
  assert.equal((await team(8)).accounts, undefined);
  assert.ok(await save("place", 1, ""));
  assert.equal((await team(8)).staff.length, 0);
  assert.ok(await save("place", 2, 1));
  assert.equal((await team(8)).staff[0].id, 2);
  assert.ok(await save("revoke_scope", (await team()).grants[0].id));
  assert.equal((await team(8)).staff.length, 0);
  assert.ok(await save("link", manager, 1));
  assert.equal(await save("link", manager, 3), null);
  assert.ok(await save("place", 2, ""));
  assert.ok(await save("archive_area", 1));
  assert.ok(await save("restore_area", 1));
  const ledger = async (n = 1) => call(n, "ledger_list");
  const modify = async (verb, id, dest, extra = {}) =>
    call(1, "ledger_change", {
      verb,
      id,
      dest,
      reason: "Test",
      version: (await ledger()).version,
      ...extra,
    });
  assert.equal(await ledger(8), null);
  assert.ok(
    await modify("asset_add", null, 1, {
      name: "Laptop",
      code: "PC-1",
      category: "ELEKTRONIK",
    }),
  );
  assert.equal((await ledger(3)).assets.length, 0);
  assert.equal(await modify("asset_assign", 1, 3), null);
  assert.ok(await modify("asset_assign", 1, 1));
  assert.equal(await modify("asset_archive", 1), null);
  for (const op of [
    "return",
    "maintenance",
    "ready",
    "edit",
    "archive",
    "restore",
  ])
    assert.ok(
      await modify("asset_" + op, 1, null, {
        name: "PC",
        category: "ELEKTRONIK",
      }),
    );
  assert.equal(
    await modify("task_add", null, 3, { category: "ONBOARDING", name: "Task" }),
    null,
  );
  assert.ok(
    await modify("task_add", null, 1, { category: "ONBOARDING", name: "Task" }),
  );
  assert.equal((await ledger(3)).tasks.length, 0);
  for (const op of ["done", "reopen", "edit", "archive", "restore"])
    assert.ok(await modify("task_" + op, 1, null, { name: "Test checklist" }));
  assert.equal((await ledger()).tasks[0].state, "OPEN");
  const stale = (await team()).version;
  assert.ok(await save("grant", manager, 1, { scope: "OUTLET" }));
  assert.equal((await team(8)).staff.length, 1);
  assert.equal(await save("place", 1, 1, { version: stale }), null);
  assert.ok(await change(await user("area_manager"), "role", "staff"));
  assert.equal((await team()).grants.length, 0);
  assert.equal(await team(8), null);
  await db.exec(
    "update module_setting set enabled=false where module_code='hr'",
  );
  assert.equal(await team(), null);
  assert.equal(await ledger(), null);
  console.log(
    "Administration, scope, team, assets, checklist, sessions and audit passed",
  );
} catch (e) {
  console.error(
    e.message,
    e.where?.slice(0, 220),
    e.stack
      ?.split("\n")
      .filter((x) => x.includes("test.mjs"))
      .slice(0, 2),
  );
  process.exitCode = 1;
} finally {
  await db.close();
}
