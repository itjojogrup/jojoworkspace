import { employeeChange, profile } from "./employee.mjs";
// Generate static PL/pgSQL branches from the same statements used by Rust.
// No submitted form data is interpolated into the generated SQL.
import { readFileSync } from "node:fs";
const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const core = (file) => read("../../backend/core/src/admin/" + file);
const rust = core("mod.rs"),
  scope = core("scope.sql");
const log = rust.split('Some(format!("{scope}, {op}, ')[1]?.split('"))')[0];
if (!log?.endsWith("FROM logged")) throw Error("Audit clause changed");
const branches = [
  ["'employee_profile'", scope + profile],
  ["'read','recruitment_read'", scope + core("read.sql")],
  ["'work_create','work_edit','work_move','work_list'", core("work.sql")],
];
for (const [, key, sql] of rust.matchAll(
  /^ "(\w+)" if .*?=>"\n([\s\S]*?)",$/gm,
)) {
  branches.push([
    "'" + key + "'",
    scope + ", " + employeeChange(key, sql) + ", " + log,
  ]);
}
if (branches.length !== 14)
  throw Error("Unexpected operation count " + branches.length);
const body = branches
  .map(
    ([keys, sql]) =>
      "IF op_code IN (" +
      keys +
      ") THEN RETURN QUERY " +
      sql +
      "; RETURN; END IF;",
  )
  .join("\n");
console.log(read("gateway.sql").replace("-- ADMIN_STATEMENTS", () => body));
