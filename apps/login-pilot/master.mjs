// Only these fixed identifiers enter SQL. Master IDs remain stable across corrections.
const entities = [
  ["brand", "brands", "brands", 100],
  ["company", "companies", "companies", 150],
  ["location", "locations", "locations", 150],
  ["division", "divisions", "divisions", 100],
  ["position", "positions", "positions", 120],
  ["reason", "exit_reasons", "reasons", 150],
];
export const rename =
  entities
    .map(
      ([key, table, scope, max]) => `
 rename_${key} AS (
 UPDATE jojo_workspace_dev.${table} t SET name=trim(d->>'name')
 FROM ${scope} visible, input, principal p
 WHERE d->>'entity'='${key}' AND t.id=visible.id AND t.is_active=1
 AND t.id=(d->>'id')::int AND t.name=d->>'original'
 AND p.enabled AND p.role_code IN (${key === "reason" ? "'owner'" : "'owner','hr'"})
 AND length(trim(d->>'name')) BETWEEN 1 AND ${max}
 AND length(trim(d->>'reason')) BETWEEN 1 AND 160
 AND NOT EXISTS(SELECT FROM ${scope} other WHERE lower(trim(other.name))=lower(trim(d->>'name')) AND other.id<>t.id ${key === "position" ? "AND other.division_id=t.division_id" : ""})
 AND t.name<>trim(d->>'name')
 RETURNING t.id)`,
    )
    .join(",") +
  `,
 changed AS (${entities.map(([key]) => "SELECT id FROM rename_" + key).join(" UNION ALL ")}),
 logged AS (
 INSERT INTO jojo_workspace_dev.hr_event(organization_id,actor_id,action,entity_id,reason)
 SELECT org,actor,'rename_'||(d->>'entity'),changed.id,
 jsonb_build_object('before',d->>'original','after',trim(d->>'name'),'reason',trim(d->>'reason'))::text
 FROM changed,auth,input RETURNING entity_id)
 SELECT jsonb_build_object('id',entity_id::text)::text FROM logged`;

// Relationship IDs never enter SET. Read sensitive company fields only on demand.
const fields = {
  brand: { code: 30, description: 1000 },
  company: { address: 1000, phone: 50, email: 100, npwp: 50, nib: 50 },
  location: { address: 1000, city: 100, timezone_name: 64 },
  division: {},
  position: {},
  reason: { severity: 6, rehirable: 1 },
};
const restricted = (column) => ["npwp", "nib"].includes(column);
const permitted = (key) =>
  key === "reason" ? "p.role_code='owner'" : "p.role_code IN ('owner','hr')";
const where = (key) => `p.enabled AND ${permitted(key)}
 AND d->>'entity'='${key}' AND t.id::text=d->>'id' AND t.is_active=1`;
export const detail = entities
  .map(([key, table, scope]) => {
    const pairs = Object.keys(fields[key]).map(
      (col) =>
        `'${col}',${restricted(col) ? "CASE WHEN p.role_code='owner' THEN t." + col + " END" : "t." + col}`,
    );
    return `SELECT jsonb_build_object('name',t.name,'revision',t.xmin::text
   ${pairs.length ? "," + pairs.join(",") : ""})::text
   FROM jojo_workspace_dev.${table} t JOIN ${scope} v ON v.id=t.id, input, principal p
   WHERE ${where(key)}`;
  })
  .join(" UNION ALL ");

function change([key, table, scope, max]) {
  const set = ["name=trim(d->>'name')"];
  const guards = [
    where(key),
    "t.id=v.id",
    "t.xmin::text=d->>'revision'",
    "length(trim(d->>'reason')) BETWEEN 1 AND 160",
    `length(trim(d->>'name')) BETWEEN 1 AND ${max}`,
    `NOT (d ?| ARRAY['brand','brand_id','company','company_id','location','location_id','division','division_id','is_active'])`,
    `NOT EXISTS(SELECT FROM ${scope} other WHERE other.id<>t.id
     ${key === "position" ? "AND other.division_id=t.division_id" : ""}
     AND lower(trim(other.name))=lower(trim(d->>'name')))`,
  ];
  const changed = ["t.name IS DISTINCT FROM trim(d->>'name')"];
  for (const [col, limit] of Object.entries(fields[key])) {
    const raw = `trim(d->>'${col}')`;
    let value = `nullif(${raw},'')`;
    guards.push(
      `(NOT (d ? '${col}') OR (jsonb_typeof(d->'${col}')='string' AND length(${raw})<=${limit}))`,
    );
    if (restricted(col))
      guards.push(`(p.role_code='owner' OR NOT (d ? '${col}'))`);
    if (col === "code") {
      value = `upper(${raw})`;
      guards.push(`(NOT (d ? 'code') OR (${raw}<>'' AND NOT EXISTS(
        SELECT FROM brands b WHERE b.id<>t.id AND upper(b.code)=${value})))`);
    }
    if (col === "email")
      guards.push(
        `(coalesce(${raw},'')='' OR ${raw} ~ '^[^@[:space:]]+@[^@[:space:]]+$')`,
      );
    if (col === "timezone_name") {
      guards.push(
        `(NOT (d ? 'timezone_name') OR EXISTS(SELECT FROM jojo_workspace_dev.workspace_timezones z WHERE z.timezone_name=${raw} AND z.is_active=1))`,
      );
      set.push(
        "timezone_verified=CASE WHEN d ? 'timezone_name' THEN 1 ELSE t.timezone_verified END",
      );
    }
    if (col === "severity")
      guards.push(
        `(NOT (d ? 'severity') OR ${raw} IN ('GREEN','YELLOW','RED'))`,
      );
    if (col === "rehirable") {
      guards.push(`(NOT (d ? 'rehirable') OR ${raw} IN ('0','1'))`);
      value = `CASE ${raw} WHEN '1' THEN 1 ELSE 0 END`;
    }
    set.push(`${col}=CASE WHEN d ? '${col}' THEN ${value} ELSE t.${col} END`);
    changed.push(`(d ? '${col}' AND t.${col} IS DISTINCT FROM ${value})`);
  }
  return `update_${key} AS (
    UPDATE jojo_workspace_dev.${table} t SET ${set.join(", ")}
    FROM ${scope} v,input,principal p WHERE ${guards.join(" AND ")}
    AND (${changed.join(" OR ")}) RETURNING t.id, v.name AS previous_name)`;
}
export const update =
  entities.map(change).join(",\n") +
  `,
 changed AS (${entities.map(([key]) => "SELECT * FROM update_" + key).join(" UNION ALL ")}),
 logged AS (
 INSERT INTO jojo_workspace_dev.hr_event(organization_id,actor_id,action,entity_id,reason)
 SELECT org,actor,'update_'||(d->>'entity'),changed.id,
 jsonb_build_object('before',previous_name,'after',trim(d->>'name'),'reason',trim(d->>'reason'))::text
 FROM changed,auth,input RETURNING entity_id)
 SELECT jsonb_build_object('id',entity_id::text)::text FROM logged`;
