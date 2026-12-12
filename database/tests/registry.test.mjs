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
    "INSERT INTO workspace_core.organization(name) VALUES ($1) RETURNING id",
    [name],
  );
  return result.rows[0].id;
}
async function settings(db, id) {
  const { rows } = await db.query(
    "SELECT module_code, enabled FROM workspace_core.module_setting WHERE organization_id=$1 ORDER BY module_code",
    [id],
  );
  return rows;
}
const toggle = (db, id, code, enabled) =>
  db.query(
    "UPDATE workspace_core.module_setting SET enabled=$3 WHERE organization_id=$1 AND module_code=$2",
    [id, code, enabled],
  );
const overtime = (db, id) =>
  db.query(
    "INSERT INTO workspace_core.source_setting VALUES ($1,'finance','overtime','integrated','attendance')",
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
      "UPDATE workspace_core.source_setting SET mode='manual', source_module=NULL WHERE organization_id=$1 AND target_module='finance' AND data_key='overtime'",
      [a],
    );
    await toggle(tx, a, "attendance", false);
  });
  assert.deepEqual(await settings(db, a), initial);
  await toggle(db, b, "finance", false);
  await assert.rejects(
    db.query(
      "INSERT INTO workspace_core.source_setting VALUES ($1,'finance','overtime','manual',NULL)",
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
    "INSERT INTO workspace_core.module_setting VALUES ($1,'hr',false),($1,'operations',true)",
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
