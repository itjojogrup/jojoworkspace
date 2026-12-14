import { PGlite } from "@electric-sql/pglite";
import { readFile, readdir } from "node:fs/promises";
import assert from "node:assert/strict";
import test from "node:test";

const dir = new URL("../migrations/", import.meta.url);
const files = (await readdir(dir)).filter((f) => f.endsWith(".sql")).sort();
async function migrate(db, names) {
  for (const name of names)
    await db.exec(await readFile(new URL(name, dir), "utf8"));
}
async function create(db, name) {
  const result = await db.query(
    "INSERT INTO jojo_workspace_dev.organization(name) VALUES ($1) RETURNING id",
    [name],
  );
  return result.rows[0].id;
}
async function settings(db, id) {
  const { rows } = await db.query(
    "SELECT module_code, enabled FROM jojo_workspace_dev.module_setting WHERE organization_id=$1 ORDER BY module_code",
    [id],
  );
  return rows;
}
const toggle = (db, id, code, enabled) =>
  db.query(
    "UPDATE jojo_workspace_dev.module_setting SET enabled=$3 WHERE organization_id=$1 AND module_code=$2",
    [id, code, enabled],
  );
const overtime = (db, id) =>
  db.query(
    "INSERT INTO jojo_workspace_dev.source_setting VALUES ($1,'finance','overtime','integrated','attendance')",
    [id],
  );

test("fresh install isolates module settings and checks payroll dependencies", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  await migrate(db, files);
  const a = await create(db, "A"),
    b = await create(db, "B");
  const initial = await settings(db, a);
  assert.equal(initial.length, 8);
  assert.deepEqual(
    initial.filter((m) => m.enabled).map((m) => m.module_code),
    ["finance", "hr"],
  );
  await toggle(db, a, "attendance", true);
  await overtime(db, a);
  await assert.rejects(overtime(db, b), { code: "23514" });
  await assert.rejects(toggle(db, a, "attendance", false), { code: "23514" });
  assert.deepEqual(await settings(db, b), initial);
  await db.transaction(async (tx) => {
    await tx.query(
      "UPDATE jojo_workspace_dev.source_setting SET mode='manual', source_module=NULL WHERE organization_id=$1 AND target_module='finance' AND data_key='overtime'",
      [a],
    );
    await toggle(tx, a, "attendance", false);
  });
  assert.deepEqual(await settings(db, a), initial);
  await toggle(db, b, "finance", false);
  await assert.rejects(
    db.query(
      "INSERT INTO jojo_workspace_dev.source_setting VALUES ($1,'finance','overtime','manual',NULL)",
      [b],
    ),
    { code: "23514" },
  );
});

test("upgrade preserves existing decisions and never enables missing modules", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  await migrate(db, files.slice(0, 2));
  const id = await create(db, "Existing");
  await db.query(
    "INSERT INTO jojo_workspace_dev.module_setting VALUES ($1,'hr',false),($1,'operations',true)",
    [id],
  );
  await migrate(db, files.slice(2));
  const rows = await settings(db, id);
  assert.equal(rows.length, 8);
  assert.deepEqual(
    rows.filter((m) => m.enabled).map((m) => m.module_code),
    ["operations"],
  );
});

test("module work is scoped, versioned and requires an independent reviewer", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  await migrate(db, files);
  const org = await create(db, "QA"),
    other = await create(db, "Other");
  const sql = await readFile(
    new URL("../../backend/core/src/admin/work.sql", import.meta.url),
    "utf8",
  );
  for (const [i, role] of ["hr", "owner", "owner", "area_manager"].entries()) {
    await db.query(
      `WITH a AS (INSERT INTO jojo_workspace_dev.users(organization_id,email,password_hash,role_id,name)
 VALUES ($1,$2,'$argon2id$fixture',(SELECT id FROM jojo_workspace_dev.roles WHERE code=$3),'QA') RETURNING account_uuid AS id)
 INSERT INTO jojo_workspace_dev.account_session SELECT decode($4,'hex'),id,now()+interval '5 minutes' FROM a`,
      [
        i === 2 ? other : org,
        i + "@example.invalid",
        role,
        String(i).repeat(64),
      ],
    );
  }
  async function run(i, fields = {}) {
    const { rows } = await db.query(sql, [
      String(i).repeat(64),
      JSON.stringify({ module: "operations", action: "work_list", ...fields }),
    ]);
    return rows.length ? JSON.parse(Object.values(rows[0])[0]) : null;
  }
  assert.equal(await run(0), null);
  await toggle(db, org, "operations", true);
  await toggle(db, other, "operations", true);
  const { id } = await run(0, {
    action: "work_create",
    kind: "report",
    title: "Report",
    scope: "Store",
    due: "2026-12-14",
    target: "10",
    actual: "8",
  });
  assert.equal((await run(2)).items.length, 0);
  assert.equal(await run(3), null);
  const edit = {
    action: "work_edit",
    id,
    revision: "1",
    kind: "report",
    title: "Updated",
    scope: "Store",
    due: "2026-12-14",
    target: "10",
    actual: "9",
  };
  assert.equal(await run(1, edit), null);
  assert.ok(await run(0, edit));
  assert.equal((await run(0)).items[0].title, "Updated");
  const move = { action: "work_move", id, revision: "2", to: "review" };
  assert.equal(await run(2, move), null);
  assert.ok(await run(0, move));
  Object.assign(move, { revision: "3", to: "approved" });
  assert.equal(await run(0, move), null);
  assert.ok(await run(1, move));
  assert.equal(await run(1, move), null);
  await toggle(db, org, "operations", false);
  assert.equal(await run(0), null);
  await toggle(db, org, "operations", true);
  assert.equal((await run(0)).items[0].state, "approved");
  assert.equal(
    (await db.query("select * from jojo_workspace_dev.work_event")).rows.length,
    4,
  );
});
