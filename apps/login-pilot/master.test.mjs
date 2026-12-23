import { readFileSync } from "node:fs";
import { references } from "./master-status.mjs";
import { PGlite } from "@electric-sql/pglite";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
const db = new PGlite();
try {
  await db.exec(`create schema jojo_workspace_dev; create schema jojo_recruitment_dev;
set search_path=jojo_workspace_dev;
create table users(id int);
create table organization(id uuid primary key);
create table session_principal(id int,organization_id int,role_code text,enabled bool);
create table account_session(token_hash bytea, account_id int,expires_at timestamptz);
create table module_setting(organization_id int,module_code text,enabled bool);
create table brands(id int,name text,code text,is_active int);
create table hr_brand(brand_id int,organization_id int);
create table hr_company(company_id int,organization_id int);
create table hr_division(division_id int,organization_id int);
create table companies(id int,name text,brand_id int,letterhead_logo_path text,is_active int);
create table locations(id serial primary key,name text,brand_id int,timezone_name text,timezone_verified int,city text,address text,is_active int default 1);
create table outlet_companies(location_id int primary key references locations(id),company_id int);
create table workspace_timezones(timezone_name text,is_active int);
create table divisions(id int,name text,is_active int);
create table positions(id int,name text,division_id int,is_active int);
create table exit_reasons(id int,name text,is_active int);
create table hr_event(organization_id int,actor_id int,action text,entity_id int,reason text,previous_placement jsonb,new_placement jsonb);
create table hr_recruiter(organization_id int,account_id int,recruiter_id int);
create table jojo_recruitment_dev.recruiters(id int,active int);
create table jojo_recruitment_dev.jobs(id bigint,title text,status text);
create table recruitment_job_targets(job_id bigint,headcount int,location_id int,position_id int);
create table employees(id int,employee_code text,full_name text,brand_id int,company_id int,position_id int,location_id int,join_date date,is_active int,birth_date date,birth_place text,email text,phone text,nik_encrypted text,npwp_encrypted text,bank_account_encrypted text,bank_name text);
alter table employees add column exit_date date,add column exit_reason_id int;
alter table brands add column description text;
alter table companies add column address text,add column npwp text,add column nib text,add column phone text,add column email text;
alter table exit_reasons add column severity text default 'GREEN',add column rehirable int default 1;
insert into brands values(1,'A','A',1),(2,'B','B',1),(3,'C','C',1);insert into hr_brand values(1,1),(2,1),(3,2);
insert into companies values(1,'A',1,null,1);insert into hr_company values(1,1);
insert into workspace_timezones values('WIB',1);insert into divisions values(1,'A',1);insert into hr_division values(1,1);
insert into positions values(1,'A',1,1);insert into exit_reasons values(1,'A',1); insert into hr_event values(1,1,'reason',1);
insert into module_setting values(1,'hr',true);insert into session_principal values(1,1,'hr',true);insert into account_session values(decode(repeat('1',64),'hex'),1,now()+interval '10 minutes');`);
  await db.exec(
    execFileSync(
      process.execPath,
      [fileURLToPath(new URL("./gateway.mjs", import.meta.url))],
      { encoding: "utf8" },
    ),
  );
  for (const pair of new Set(Object.values(references).flat())) {
    const [table, column] = pair.split(".");
    await db.exec(`CREATE TABLE IF NOT EXISTS ${table} ();
      ALTER TABLE ${table} ADD COLUMN IF NOT EXISTS ${column} int`);
  }
  const fetchOne = async (body) => {
    const { rows } = await db.query(
      "SELECT web_call(repeat('1',64),$1) AS value",
      [JSON.stringify(body)],
    );
    return rows.length ? JSON.parse(rows[0].value) : null;
  };
  const run = async (body) =>
    (
      await db.query(
        "select * from jojo_workspace_dev.web_call(repeat('1',64),$1)",
        [JSON.stringify(body)],
      )
    ).rows.length;
  const add = {
    action: "location",
    brand: "1",
    company: "1",
    zone: "WIB",
    name: "A",
  };
  assert.equal(await run({ ...add, brand: "2" }), 0);
  assert.equal(await run({ ...add, zone: "bad" }), 0);
  assert.equal(await run({ ...add, company: undefined }), 0);
  assert.equal(await run(add), 1);
  assert.equal(await run({ ...add, name: " a " }), 0);
  const edit = {
    action: "master_rename",
    original: "A",
    name: "Z",
    entity: "brand",
    id: "1",
    reason: "QA",
  };
  for (const patch of [
    { name: "B" },
    { original: "Q" },
    { entity: "reason" },
    { id: "3", original: "C" },
  ])
    assert.equal(await run({ ...edit, ...patch }), 0);
  await db.exec("update session_principal set role_code='owner'");
  for (const entity of [
    "brand",
    "company",
    "location",
    "division",
    "position",
    "reason",
  ])
    assert.equal(await run({ ...edit, entity }), 1);
  assert.equal(await run(edit), 0);
  assert.equal((await db.query("select * from hr_event")).rows.length, 8);
  assert.equal(
    (await db.query("select * from outlet_companies")).rows.length,
    1,
  );
  const detail = async (entity, id = "1") => {
    const result = await db.query(
      "SELECT web_call(repeat('1',64),$1) AS data",
      [JSON.stringify({ action: "master_detail", entity, id })],
    );
    return result.rows.length ? JSON.parse(result.rows[0].data) : null;
  };
  for (const [entity, patch] of Object.entries({
    brand: { code: "NEW", description: "Uji" },
    company: {
      phone: "081",
      email: "qa@example.invalid",
      address: "Kantor",
      npwp: "private",
      nib: "secret",
    },
    location: { city: "Pontianak", address: "Outlet" },
    division: { name: "Operasional" },
    position: { name: "Staf" },
    reason: { severity: "RED", rehirable: "0" },
  })) {
    const { revision, name } = await detail(entity);
    const body = {
      action: "master_update",
      entity,
      id: "1",
      name,
      revision,
      reason: "QA",
      ...patch,
    };
    assert.equal(await run({ ...body, reason: " " }), 0);
    assert.equal(await run({ ...body, brand_id: "2" }), 0);
    if (entity === "location")
      assert.equal(await run({ ...body, timezone_name: "invalid" }), 0);
    if (entity === "brand") assert.equal(await run({ ...body, code: "b" }), 0);
    if (entity === "reason")
      assert.equal(await run({ ...body, severity: "BLUE" }), 0);
    assert.equal(await run(body), 1, entity);
    assert.equal(await run({ ...body, name: "stale" }), 0);
    const current = await detail(entity);
    for (const [k, v] of Object.entries(patch))
      assert.equal(String(current[k]), v);
  }
  assert.equal(await detail("brand", "3"), null);
  assert.equal(
    (await db.query("select * from hr_event where reason like '%private%'"))
      .rows.length,
    0,
  );
  await db.exec("update session_principal set role_code='hr'");
  assert.equal(
    await fetchOne({ action: "master_impact", entity: "brand", id: "1" }),
    null,
  );
  const cv = await detail("company");
  assert.equal(cv.npwp, null);
  assert.equal(
    await run({
      action: "master_update",
      entity: "company",
      id: "1",
      revision: cv.revision,
      name: cv.name,
      reason: "QA",
      nib: "x",
    }),
    0,
  );
  assert.equal(await detail("reason"), null);
  await db.exec("update session_principal set role_code='owner'");
  const impact = (entity, id = "1") =>
    fetchOne({ action: "master_impact", entity, id });
  assert.equal(await impact("brand", "3"), null);
  for (const entity of ["brand", "company", "division"]) {
    const info = await impact(entity);
    assert.ok(info.count > 0);
    assert.equal(
      await run({
        action: "master_status",
        entity,
        id: "1",
        revision: info.revision,
        to: "archive",
        reason: "QA",
      }),
      0,
    );
  }
  for (const entity of ["location", "position", "reason"]) {
    const { revision, count } = await impact(entity);
    assert.equal(count, 0);
    const op = {
      action: "master_status",
      entity,
      id: "1",
      revision,
      to: "archive",
      reason: "QA",
    };
    if (entity === "location") {
      await db.exec("INSERT INTO attendance_records(location_id) VALUES (1)");
      assert.equal(await run(op), 0);
      await db.exec("DELETE FROM attendance_records");
    }
    assert.equal(await run({ ...op, reason: "  " }), 0);
    assert.equal(await run(op), 1);
    assert.equal(await detail(entity), null);
    const { items } = await fetchOne({ action: "master_archived", entity });
    assert.equal(items.length, 1);
    assert.equal(await run({ ...op, to: "restore" }), 0);
    assert.equal(
      await run({ ...op, to: "restore", revision: items[0].revision }),
      1,
    );
    assert.ok(await detail(entity));
  }
  assert.equal(
    (await db.query("select * from outlet_companies")).rows.length,
    1,
  );
  const migration = readFileSync(
    new URL("../../database/adapters/master_integrity.sql", import.meta.url),
    "utf8",
  );
  await db.exec("INSERT INTO locations(brand_id,name) VALUES(2,'Incomplete')");
  await assert.rejects(db.exec(migration), /inconsistent master/);
  await db.exec("ROLLBACK; DELETE FROM locations WHERE name='Incomplete'");
  await db.exec(migration);
  await db.exec(`SET search_path=jojo_workspace_dev;
    INSERT INTO companies(id,name,brand_id,is_active) VALUES(2,'Same',1,1),(3,'Other',2,1);
    INSERT INTO hr_company VALUES(2,1),(3,1);
    INSERT INTO locations(id,name,brand_id) VALUES(100,'Wrong',2)`);
  await assert.rejects(
    db.exec(
      "insert into outlet_companies(location_id,company_id) values(100,1)",
    ),
    /master_mapping_company/,
  );
  await assert.rejects(
    db.exec(
      "insert into outlet_companies(location_id,company_id,brand_id) values(100,1,1)",
    ),
    /master_mapping_outlet/,
  );
  assert.equal(await run({ ...add, name: "Extra", company: "2" }), 1);
  assert.equal(await run({ ...add, name: "Bad CV", company: "3" }), 0);
  assert.equal(
    await run({ action: "position", name: "staf", division: "1" }),
    0,
  );
  assert.equal(
    await run({ action: "position", name: "QA", division: "999" }),
    0,
  );
  const placement =
    "insert into employees(id,location_id,company_id,brand_id,position_id,is_active) values";
  for (const row of ["(1,1,2,1,1,1)", "(1,1,1,2,1,1)", "(1,1,null,1,1,1)"])
    await assert.rejects(db.exec(placement + row), /master_employee_placement/);
  await db.exec(placement + "(1,1,1,1,1,1)");
  await assert.rejects(
    db.exec("update outlet_companies set company_id=2 where location_id=1"),
    /master_employee_placement/,
  );
  await db.exec(
    "alter table employees add column updated_at timestamp",
  );
  const revision = (
    await db.query("select xmin::text rev from employees where id=1")
  ).rows[0].rev;
  const scope = readFileSync(
    new URL("../../backend/core/src/admin/scope.sql", import.meta.url),
    "utf8",
  );
  const destinations = async (patch = {}) =>
    (
      await db.query(scope + " SELECT * FROM destination", [
        "1".repeat(64),
        JSON.stringify({
          action: "create",
          brand: "1",
          company: "1",
          location: "1",
          position: "1",
          division: "1",
          ...patch,
        }),
      ])
    ).rows.length;
  assert.equal(await destinations(), 1);
  for (const patch of [
    { brand: "2" },
    { company: "2" },
    { division: "2" },
    { position: "999" },
  ])
    assert.equal(await destinations(patch), 0);
  await db.exec("UPDATE locations SET is_active=0 WHERE id=1");
  assert.equal(await destinations(), 0);
  assert.equal(await destinations({ action: "edit", id: "1" }), 1);
  const exit = {
    action: "exit",
    id: "1",
    revision,
    exitDate: "2025-01-01",
    exitReason: "1",
  };
  assert.equal(await run({ ...exit, exitReason: "999" }), 0);
  assert.equal(await run(exit), 1);
  assert.equal(
    (await db.query("select exit_reason_id from employees where id=1")).rows[0]
      .exit_reason_id,
    1,
  );
  const rev = async () => (await db.query("select xmin::text rev from employees where id=1")).rows[0].rev;
  const status = async () => (await db.query("select is_active,exit_date::text,exit_reason_id,join_date::text,employee_code from employees where id=1")).rows[0];
  await db.exec("update employees set join_date='2024-01-01',employee_code='EMP-000001' where id=1");
  let correction = {action:"reactivate",id:"1",revision:await rev(),reason:"Kesalahan administrasi"};
  assert.equal(await run({...correction,revision:"0"}),0);
  assert.equal(await run({...correction,reason:" "}),0);
  assert.equal(await run(correction),1);
  assert.deepEqual(await status(),{is_active:1,exit_date:null,exit_reason_id:null,join_date:"2024-01-01",employee_code:"EMP-000001"});
  assert.equal(await run(correction),0);
  assert.equal((await db.query("select previous_placement->>'exit_date' AS old_exit from hr_event where action='reactivate'")).rows[0].old_exit,"2025-01-01");
  await db.exec("update locations set is_active=1 where id=1");
  assert.equal(await run({...exit,revision:await rev()}),1);
  let rehire = {action:"rehire",id:"1",revision:await rev(),reason:"Bergabung kembali",rejoin:"2025-01-02",brand:"1",company:"1",location:"1",division:"1",position:"1"};
  await db.exec("update exit_reasons set rehirable=0 where id=1");
  assert.equal(await run(rehire),0);
  await db.exec("update exit_reasons set rehirable=1 where id=1");
  assert.equal(await run({...rehire,rejoin:"2025-01-01"}),0);
  assert.equal(await run({...rehire,rejoin:"2099-01-01"}),0);
  assert.equal(await run({...rehire,company:"999"}),0);
  assert.equal(await run({...rehire,revision:"0"}),0);
  await db.exec("update session_principal set role_code='recruiter'");
  assert.equal(await run(rehire),0);
  await db.exec("update session_principal set role_code='owner'");
  assert.equal(await run(rehire),1);
  assert.deepEqual(await status(),{is_active:1,exit_date:null,exit_reason_id:null,join_date:"2025-01-02",employee_code:"EMP-000001"});
  assert.equal((await db.query("select previous_placement->>'join_date' AS old_join,new_placement->>'join_date' AS new_join from hr_event where action='rehire'")).rows[0].old_join,"2024-01-01");
  assert.equal(await run(rehire),0);
  await db.exec("update module_setting set enabled=false");
  assert.equal(await detail("brand"), null);
  console.log("Postgres master and outlet tests passed");
} catch (e) {
  console.log(e.message, e.where?.slice(0, 150), e.detail);
  process.exitCode = 1;
} finally {
  await db.close();
}
