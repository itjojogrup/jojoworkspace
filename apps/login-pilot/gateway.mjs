import { lifecycle } from "./master-status.mjs";
import { rename, detail, update } from "./master.mjs";
import { hire, candidates } from "./onboarding.mjs";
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
  [
    "'document'",
    scope +
      ` SELECT jsonb_build_object('path',CASE d->>'kind' WHEN 'ktp' THEN e.ktp_photo_path WHEN 'cv' THEN e.cv_file_path END)::text
 FROM staff s JOIN jojo_workspace_dev.employees e ON e.id=s.id CROSS JOIN input CROSS JOIN principal p
 WHERE p.role_code='owner' AND s.id=(d->>'id')::int AND d->>'kind' IN ('ktp','cv')
 UNION ALL SELECT jsonb_build_object('path',c.letterhead_logo_path)::text FROM companies co JOIN jojo_workspace_dev.companies c ON c.id=co.id CROSS JOIN input CROSS JOIN principal p
 WHERE p.role_code='owner' AND p.enabled AND d->>'kind'='logo' AND c.id=(d->>'id')::int`,
  ],
  ["'hire_candidates'", scope + candidates],
  ["'employee_profile'", scope + profile],
  ["'read','recruitment_read'", scope + core("read.sql")],
  ["'work_create','work_edit','work_move','work_list'", core("work.sql")],
];
for (const [, key, sql] of rust.matchAll(
  /^ "(\w+)" if .*?=>"\n([\s\S]*?)",$/gm,
)) {
  const change = employeeChange(key, sql);
  branches.push([
    "'" + key + "'",
    scope + ", " + (key === "create" ? hire(change) : change) + ", " + log,
  ]);
}
if (branches.length !== 16)
  throw Error("Unexpected operation count " + branches.length);
branches.push(["'master_rename'", scope + ", " + rename]);
branches.push(["'master_detail'", scope + " " + detail]);
branches.push(["'master_update'", scope + ", " + update]);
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
console.log(
  read("administration-schema.sql") +
    "\n" +
    read("gateway.sql")
      .replace(
        " -- ADMIN_STATEMENTS",
        () =>
          read("team.sql") +
          "\n" +
          read("administration.sql") +
          "\n -- ADMIN_STATEMENTS",
      )
      .replace("-- ADMIN_STATEMENTS", () => lifecycle(scope) + "\n" + body),
);
