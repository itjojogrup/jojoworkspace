-- Run once after the two JOJO schemas are present. Existing orphans abort the migration.
BEGIN;
SET LOCAL lock_timeout = '3s';

ALTER TABLE jojo_workspace_dev.recruitment_employee_links
 ADD CONSTRAINT fk_external_recruitment_application
 FOREIGN KEY (external_application_id)
 REFERENCES jojo_recruitment_dev.applications(id) ON DELETE RESTRICT;

INSERT INTO jojo_workspace_dev.workspace_timezones
 (timezone_name,timezone_code,display_name,utc_offset,offset_minutes)
VALUES
 ('Asia/Pontianak','WIB','Pontianak (WIB)','+07:00',420),
 ('Asia/Jakarta','WIB','Jakarta (WIB)','+07:00',420),
 ('Asia/Makassar','WITA','Makassar (WITA)','+08:00',480),
 ('Asia/Jayapura','WIT','Jayapura (WIT)','+09:00',540)
ON CONFLICT (timezone_name) DO NOTHING;

-- Internal reconciliation only. Business decisions and writes belong in the service.
CREATE VIEW jojo_workspace_dev.v_recruitment_handoff
WITH (security_invoker=true) AS
SELECT a.id AS external_application_id, a.job_id, a.stage, a.cv_status,
       o.status AS offer_status, ap.status AS approval_status,
       t.state AS transfer_state, t.verified_by IS NOT NULL AS verified,
       l.employee_id, e.company_id, j.location_id AS target_location_id,
       j.position_id AS target_position_id,
       CASE WHEN j.job_id IS NOT NULL AND l.employee_id IS NOT NULL
            THEN (e.location_id=j.location_id AND e.position_id=j.position_id)
       END AS placement_matches,
       CASE
         WHEN l.employee_id IS NOT NULL AND t.state IS DISTINCT FROM 'TRANSFERRED' THEN 'LINK_WITHOUT_TRANSFER'
         WHEN t.state='TRANSFERRED' AND l.employee_id IS NULL THEN 'TRANSFER_WITHOUT_LINK'
         WHEN l.employee_id IS NOT NULL THEN 'LINKED'
         WHEN t.state='FAILED' THEN 'FAILED'
         WHEN t.state='PENDING' THEN 'PENDING'
         ELSE 'NO_TRANSFER'
       END AS link_state
FROM jojo_recruitment_dev.applications a
LEFT JOIN jojo_recruitment_dev.employment_offers o ON o.application_id=a.id
LEFT JOIN jojo_recruitment_dev.onboarding_transfers t ON t.application_id=a.id
LEFT JOIN jojo_workspace_dev.recruitment_job_targets j ON j.job_id=a.job_id
LEFT JOIN jojo_workspace_dev.recruitment_offer_approvals oa ON oa.application_id=a.id
LEFT JOIN jojo_workspace_dev.approval_requests ap ON ap.id=oa.approval_request_id
LEFT JOIN jojo_workspace_dev.recruitment_employee_links l ON l.external_application_id=a.id
LEFT JOIN jojo_workspace_dev.employees e ON e.id=l.employee_id;

REVOKE ALL ON jojo_workspace_dev.v_recruitment_handoff FROM PUBLIC;
COMMIT;
