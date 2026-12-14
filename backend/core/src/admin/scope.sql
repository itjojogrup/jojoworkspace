WITH principal AS (
 SELECT a.id actor,a.organization_id org,a.role_code,m.enabled
 FROM jojo_workspace_dev.account_session s JOIN jojo_workspace_dev.session_principal a ON a.id=s.account_id
 JOIN jojo_workspace_dev.module_setting m ON m.organization_id=a.organization_id AND m.module_code=CASE
 WHEN ($2::text::jsonb)->>'action' IN ('recruitment_read','job','stage') THEN 'recruitment' ELSE 'hr' END
 WHERE s.token_hash=decode($1,'hex') AND s.expires_at>clock_timestamp() AND a.enabled
 FOR SHARE OF s,a,m
), auth AS (
 SELECT actor,org FROM principal WHERE enabled AND role_code IN ('owner','hr')
), input AS (SELECT $2::text::jsonb AS d),
brands AS (
 SELECT b.id,b.name,b.code FROM jojo_workspace_dev.brands b
 JOIN jojo_workspace_dev.hr_brand h ON h.brand_id=b.id JOIN auth ON auth.org=h.organization_id WHERE b.is_active=1
), companies AS (
 SELECT c.id,c.name,c.brand_id,c.letterhead_logo_path IS NOT NULL has_logo FROM jojo_workspace_dev.companies c JOIN brands b ON b.id=c.brand_id
 JOIN jojo_workspace_dev.hr_company h ON h.company_id=c.id JOIN auth ON auth.org=h.organization_id WHERE c.is_active=1 AND ($2::text::jsonb)->>'action' NOT IN ('recruitment_read','job','stage')
), locations AS (
 SELECT l.id,l.name,l.brand_id,l.timezone_name FROM jojo_workspace_dev.locations l JOIN brands b ON b.id=l.brand_id WHERE l.is_active=1
), divisions AS (
 SELECT d.id,d.name FROM jojo_workspace_dev.divisions d JOIN jojo_workspace_dev.hr_division h ON h.division_id=d.id
 JOIN auth ON auth.org=h.organization_id WHERE d.is_active=1
), positions AS (
 SELECT p.id,p.name,p.division_id FROM jojo_workspace_dev.positions p JOIN divisions d ON d.id=p.division_id WHERE p.is_active=1
), reasons AS (
 SELECT r.id,r.name FROM jojo_workspace_dev.exit_reasons r
 JOIN jojo_workspace_dev.hr_event e ON e.action='reason' AND e.entity_id=r.id
 JOIN auth ON auth.org=e.organization_id WHERE r.is_active=1 AND ($2::text::jsonb)->>'action'='read'
), recruiting AS (
 SELECT auth.org FROM auth JOIN jojo_workspace_dev.module_setting m ON m.organization_id=auth.org
 WHERE m.module_code='recruitment' AND m.enabled FOR SHARE OF m
), recruiter AS (
 SELECT r.id FROM recruiting g JOIN jojo_workspace_dev.hr_recruiter h ON h.organization_id=g.org
 JOIN auth ON auth.actor=h.account_id JOIN jojo_recruitment_dev.recruiters r ON r.id=h.recruiter_id
 WHERE r.active=1
), jobs AS (
 SELECT j.id::text id,j.title,j.status,t.headcount,l.name location FROM jojo_recruitment_dev.jobs j
 JOIN jojo_workspace_dev.recruitment_job_targets t ON t.job_id=j.id
 JOIN locations l ON l.id=t.location_id JOIN positions p ON p.id=t.position_id CROSS JOIN recruiting
), staff AS (
 SELECT e.id,e.employee_code code,e.full_name name,e.brand_id,e.company_id,e.position_id,e.location_id,
 e.join_date,e.is_active=1 active,e.xmin::text revision
 FROM jojo_workspace_dev.employees e JOIN companies c ON c.id=e.company_id AND c.brand_id=e.brand_id
), destination AS (
 SELECT c.brand_id,c.id company_id,l.id location_id,p.id position_id
 FROM companies c JOIN locations l ON l.brand_id=c.brand_id CROSS JOIN positions p CROSS JOIN input
 WHERE c.id=(d->>'company')::int AND l.id=(d->>'location')::int AND p.id=(d->>'position')::int
)
