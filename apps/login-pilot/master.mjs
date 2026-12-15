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
 AND NOT EXISTS(SELECT FROM ${scope} other WHERE lower(trim(other.name))=lower(trim(d->>'name')) AND other.id<>t.id)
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

export const outlet = `
 added AS (INSERT INTO jojo_workspace_dev.locations(brand_id,name,timezone_name,timezone_verified,city,address)
 SELECT c.brand_id,trim(d->>'name'),z.timezone_name,1,nullif(trim(d->>'city'),''),nullif(trim(d->>'address'),'')
 FROM input,companies c,jojo_workspace_dev.workspace_timezones z
 WHERE c.id=(d->>'company')::int AND c.brand_id=(d->>'brand')::int
 AND z.timezone_name=d->>'zone' AND z.is_active=1 AND length(trim(d->>'name')) BETWEEN 1 AND 150
 RETURNING id),
 changed AS (INSERT INTO jojo_workspace_dev.outlet_companies(location_id,company_id)
 SELECT id,(d->>'company')::int FROM added,input RETURNING location_id AS id)`;
