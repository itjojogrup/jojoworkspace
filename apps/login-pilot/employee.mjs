// Use only fixed column names here. Values always come from SQL parameters.
const basic = [
  "email",
  "phone",
  "address_current",
  "address_ktp",
  "birth_date",
  "birth_place",
];
const personal = [
  "religion",
  "blood_type",
  "marital_status",
  "mother_name",
  "children_count",
  "bank_name",
];
const sealed = [
  "ktp_photo_path",
  "cv_file_path",
  "nik_encrypted",
  "nik_hash",
  "npwp_encrypted",
  "bank_account_encrypted",
];
const fields = [...basic, ...personal, ...sealed];
const owner =
  "EXISTS (SELECT FROM principal WHERE role_code='owner' AND enabled)";
const pairs = (keys) => keys.map((k) => "'" + k + "',e." + k).join(",");
export const profile = `
 SELECT (jsonb_build_object(${pairs(basic)}) ||
 CASE WHEN ${owner} THEN jsonb_build_object(${pairs(personal)},
 'ktp_source',CASE WHEN e.ktp_photo_path LIKE 'https://%' THEN 'external' WHEN e.ktp_photo_path LIKE 'workspace/v2/ktp/%' THEN 'r2' WHEN e.ktp_photo_path IS NOT NULL THEN 'legacy' END,
 'cv_source',CASE WHEN e.cv_file_path LIKE 'https://%' THEN 'external' WHEN e.cv_file_path LIKE 'workspace/v2/cv/%' THEN 'r2' WHEN e.cv_file_path IS NOT NULL THEN 'legacy' END,
 'nik_saved', e.nik_encrypted IS NOT NULL, 'npwp_saved', e.npwp_encrypted IS NOT NULL,
 'account_saved', e.bank_account_encrypted IS NOT NULL) ELSE '{}'::jsonb END)::text
 FROM staff s JOIN jojo_workspace_dev.employees e ON e.id=s.id CROSS JOIN input
 WHERE s.active AND s.id=(d->>'id')::int AND s.revision=d->>'revision'`;
export function employeeChange(key, sql) {
  if (key === "company")
    return sql
      .replace("npwp,nib)", "npwp,nib,letterhead_logo_path)")
      .replace(
        " FROM input,brands",
        " ,d->>'letterhead_logo_path' FROM input,brands",
      );
  if (!["create", "edit"].includes(key)) return sql;
  const value = (k) =>
    "nullif(trim(d->>'" +
    k +
    "'),'')" +
    (k === "birth_date" ? "::date" : k === "children_count" ? "::int" : "");
  const guard =
    " AND (" +
    owner +
    " OR NOT (d ?| ARRAY[" +
    [...personal, ...sealed].map((k) => "'" + k + "'").join(",") +
    "]))";
  if (key === "create") {
    if (
      !sql.includes("position_id)") ||
      !sql.includes(" FROM destination,input RETURNING")
    )
      throw Error("Employee insert changed");
    return sql
      .replace("position_id)", "position_id," + fields.join(",") + ")")
      .replace(
        " FROM destination,input RETURNING",
        ", " +
          fields.map(value).join(",") +
          " FROM destination,input WHERE true" +
          guard +
          " RETURNING",
      );
  }
  if (!sql.includes("updated_at=now()") || !sql.includes(" RETURNING e.id"))
    throw Error("Employee update changed");
  return sql
    .replace(
      "updated_at=now()",
      fields
        .map(
          (k) =>
            k +
            "=CASE WHEN d ? '" +
            k +
            "' THEN " +
            value(k) +
            " ELSE e." +
            k +
            " END",
        )
        .join(",\n ") + ",updated_at=now()",
    )
    .replace(" RETURNING e.id", guard + " RETURNING e.id");
}
