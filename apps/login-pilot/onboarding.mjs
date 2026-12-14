// Recruitment IDs belong in recruitment_employee_links. employees.application_id
// references the legacy workspace applications table, a different identity space.
const ready = `
 SELECT a.id::text candidate,a.full_name,a.email,a.phone,j.title,
  l.brand_id,l.id outlet,h.target_position_id position_id,o.start_date
 FROM jobs j JOIN jojo_recruitment_dev.applications a ON j.id=a.job_id::text
 JOIN jojo_workspace_dev.v_recruitment_handoff h ON h.external_application_id=a.id
 JOIN jojo_recruitment_dev.employment_offers o ON o.application_id=a.id
 JOIN locations l ON l.id=h.target_location_id
 WHERE EXISTS (SELECT FROM recruiter) AND h.link_state='PENDING'
 AND h.verified AND h.stage='Hired' AND h.cv_status='CLEAN' AND h.offer_status='Accepted'
 AND (h.approval_status IS NULL OR h.approval_status IN ('APPROVED','EXECUTED'))`;
export const candidates = `, eligible AS (${ready})
 SELECT jsonb_build_object('items',coalesce((SELECT jsonb_agg(q) FROM
 (SELECT * FROM eligible ORDER BY full_name,candidate LIMIT 100) q),'[]'))::text FROM auth`;
export function hire(sql) {
  return (
    `eligible AS (${ready}), ` +
    sql.replace(
      " WHERE true",
      `
 WHERE (nullif(d->>'candidate','') IS NULL OR EXISTS (
 SELECT FROM eligible q JOIN jojo_recruitment_dev.onboarding_transfers t ON t.application_id=q.candidate::bigint
 WHERE q.candidate=d->>'candidate' AND q.outlet=destination.location_id
 AND q.position_id=destination.position_id AND q.start_date=(d->>'join')::date
 AND q.full_name=trim(d->>'name') AND t.state='PENDING' AND t.verified_by IS NOT NULL
 FOR UPDATE OF t))`,
    ) +
    `, linked AS (
 INSERT INTO jojo_workspace_dev.recruitment_employee_links(external_application_id,employee_id,created_by)
 SELECT (d->>'candidate')::bigint,c.id,u.id FROM changed c CROSS JOIN input CROSS JOIN auth
 JOIN jojo_workspace_dev.users u ON u.account_uuid=auth.actor
 WHERE nullif(d->>'candidate','') IS NOT NULL RETURNING external_application_id
 ), transferred AS (
 UPDATE jojo_recruitment_dev.onboarding_transfers t SET state='TRANSFERRED'
 FROM linked WHERE t.application_id=linked.external_application_id RETURNING t.id)`
  );
}
