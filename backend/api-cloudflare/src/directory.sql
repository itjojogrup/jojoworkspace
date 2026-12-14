WITH actor AS (
 SELECT a.organization_id, a.role_code IN ('owner','hr') AND m.enabled AS permitted
 FROM jojo_workspace_dev.account_session s
 JOIN jojo_workspace_dev.session_principal a ON a.id=s.account_id
 JOIN jojo_workspace_dev.module_setting m ON m.organization_id=a.organization_id AND m.module_code='hr'
 WHERE s.token_hash=decode($1,'hex') AND s.expires_at>clock_timestamp() AND a.enabled
), page AS (
 SELECT d.id,d.code,d.name,d.company,d.brand,d.position_name AS position,d.location,d.active
 FROM actor a JOIN jojo_workspace_dev.hr_directory d ON d.organization_id=a.organization_id
 WHERE a.permitted AND ($2::boolean IS NULL OR d.active=$2)
 AND strpos(lower(concat_ws(' ',d.code,d.name,d.company,d.brand,d.position_name,d.location)),lower($3))>0
 ORDER BY d.name,d.id LIMIT 21 OFFSET $4::integer
)
SELECT permitted,
 EXISTS(SELECT 1 FROM jojo_workspace_dev.hr_company WHERE organization_id=a.organization_id) AS mapped,
 COALESCE((SELECT json_agg(to_jsonb(p)-'id' ORDER BY p.name,p.id) FROM page p),'[]') AS employees
FROM actor a
