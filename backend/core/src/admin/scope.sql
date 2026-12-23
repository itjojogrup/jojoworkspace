WITH principal AS (
 SELECT a.id actor,a.organization_id org,a.role_code,m.enabled
 FROM jojo_workspace_dev.account_session s JOIN jojo_workspace_dev.session_principal a ON a.id=s.account_id
 JOIN jojo_workspace_dev.module_setting m ON m.organization_id=a.organization_id AND m.module_code=CASE
 WHEN ($2::text::jsonb)->>'action' IN ('recruitment_read','job','stage') THEN 'recruitment' ELSE 'hr' END
 WHERE s.token_hash=decode($1,'hex') AND s.expires_at>clock_timestamp() AND a.enabled
 FOR SHARE OF s,a,m
), auth AS (
 SELECT actor,org FROM principal WHERE enabled AND (role_code IN ('owner','hr') OR
 (role_code='recruiter' AND ($2::text::jsonb)->>'action' IN ('recruitment_read','job','stage')
 AND EXISTS (SELECT FROM jojo_workspace_dev.hr_recruiter h JOIN jojo_recruitment_dev.recruiters rr ON rr.id=h.recruiter_id
 WHERE h.account_id=principal.actor AND h.organization_id=principal.org AND rr.active=1)))
), input AS (SELECT $2::text::jsonb AS d),
brands AS (
 SELECT b.id,b.name,b.code FROM jojo_workspace_dev.brands b
 JOIN jojo_workspace_dev.hr_brand h ON h.brand_id=b.id JOIN auth ON auth.org=h.organization_id WHERE b.is_active=1
), companies AS (
 SELECT c.id,c.name,c.brand_id,c.letterhead_logo_path IS NOT NULL has_logo FROM jojo_workspace_dev.companies c JOIN brands b ON b.id=c.brand_id
 JOIN jojo_workspace_dev.hr_company h ON h.company_id=c.id JOIN auth ON auth.org=h.organization_id WHERE c.is_active=1 AND ($2::text::jsonb)->>'action' NOT IN ('recruitment_read','job','stage')
), locations AS (
 SELECT l.id,l.name,l.brand_id,l.timezone_name,oc.company_id FROM jojo_workspace_dev.locations l
 LEFT JOIN jojo_workspace_dev.outlet_companies oc ON oc.location_id=l.id JOIN brands b ON b.id=l.brand_id WHERE l.is_active=1
 AND ( ($2::text::jsonb)->>'action'<>'job' OR EXISTS (
 SELECT FROM jojo_workspace_dev.companies c JOIN jojo_workspace_dev.hr_company h ON h.company_id=c.id
 JOIN auth ON auth.org=h.organization_id WHERE c.id=oc.company_id AND c.brand_id=l.brand_id AND c.is_active=1))
), divisions AS (
 SELECT d.id,d.name FROM jojo_workspace_dev.divisions d JOIN jojo_workspace_dev.hr_division h ON h.division_id=d.id
 JOIN auth ON auth.org=h.organization_id WHERE d.is_active=1
), positions AS (
 SELECT p.id,p.name,p.division_id FROM jojo_workspace_dev.positions p JOIN divisions d ON d.id=p.division_id WHERE p.is_active=1
), reasons AS (
 SELECT r.id,r.name FROM jojo_workspace_dev.exit_reasons r
 JOIN jojo_workspace_dev.hr_event e ON e.action='reason' AND e.entity_id=r.id
 JOIN auth ON auth.org=e.organization_id WHERE r.is_active=1 AND ($2::text::jsonb)->>'action' IN ('read','master_rename','master_detail','master_update','exit','reason')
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
 e.join_date,e.exit_date,e.exit_reason_id,
 (SELECT r.rehirable=1 FROM jojo_workspace_dev.exit_reasons r WHERE r.id=e.exit_reason_id) can_rehire,
 e.is_active=1 active,e.xmin::text revision,
 outlet.name outlet_name,outlet.is_active=1 outlet_active,
 array_remove(ARRAY[
 CASE WHEN outlet.is_active<>1 AND e.is_active=1 THEN 'Outlet nonaktif' END,
 CASE WHEN e.birth_date>=e.join_date THEN 'Cek tanggal lahir' END,
 CASE WHEN e.birth_date IS NULL OR nullif(trim(e.birth_place),'') IS NULL THEN 'Data lahir' END,
 CASE WHEN nullif(trim(e.email),'') IS NULL THEN 'Email' END,
 CASE WHEN nullif(trim(e.phone),'') IS NULL THEN 'Telepon' END,
 CASE WHEN e.join_date IS NULL THEN 'Tanggal masuk' END,
 CASE WHEN a.role_code='owner' AND e.nik_encrypted IS NULL THEN 'NIK' END,
 CASE WHEN a.role_code='owner' AND e.npwp_encrypted IS NULL THEN 'NPWP' END,
 CASE WHEN a.role_code='owner' AND (e.bank_account_encrypted IS NULL OR nullif(trim(e.bank_name),'') IS NULL) THEN 'Bank atau rekening' END
 ],NULL) gaps
 FROM jojo_workspace_dev.employees e JOIN companies c ON c.id=e.company_id AND c.brand_id=e.brand_id
 JOIN jojo_workspace_dev.locations outlet ON outlet.id=e.location_id
 CROSS JOIN principal a WHERE a.role_code IN ('owner','hr')
), destination AS (
 SELECT c.brand_id,c.id company_id,l.id location_id,p.id position_id
 FROM companies c JOIN jojo_workspace_dev.locations l ON l.brand_id=c.brand_id
 LEFT JOIN jojo_workspace_dev.outlet_companies oc ON oc.location_id=l.id CROSS JOIN positions p CROSS JOIN input
 WHERE c.id=(d->>'company')::int AND l.id=(d->>'location')::int AND p.id=(d->>'position')::int
 AND oc.company_id=c.id
 AND (NOT (d ? 'division') OR d->>'division'=p.division_id::text)
 AND (NOT (d ? 'brand') OR d->>'brand'=c.brand_id::text)
 AND (l.is_active=1 OR (d->>'action'='edit' AND EXISTS
 (SELECT FROM staff old WHERE old.id=(d->>'id')::int AND old.location_id=l.id AND old.company_id=c.id AND old.position_id=p.id)))
 AND (nullif(d->>'birth_date','') IS NULL OR
 (d->>'birth_date')::date < CASE WHEN d->>'action'='create' THEN (d->>'join')::date
 ELSE coalesce((SELECT join_date FROM staff WHERE id=(d->>'id')::int),current_date+1) END
 OR (d->>'action'='edit' AND EXISTS(SELECT FROM jojo_workspace_dev.employees prev
 WHERE prev.id=(d->>'id')::int AND prev.birth_date=(d->>'birth_date')::date)))
)
