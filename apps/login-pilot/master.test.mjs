import { PGlite } from "@electric-sql/pglite";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
const db = new PGlite();
try {
  await db.exec(`create schema jojo_workspace_dev; create schema jojo_recruitment_dev;
set search_path=jojo_workspace_dev;
create table users(id int);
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
  assert.equal(await run(add), 1);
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
  console.log("Postgres master and outlet tests passed");
} catch (e) {
  console.log(e.message, e.where?.slice(0, 150), e.detail);
  process.exitCode = 1;
} finally {
  await db.close();
}
