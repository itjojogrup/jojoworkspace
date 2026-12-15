// Inbound Workspace FKs. Ownership mappings and the outlet's own CV mapping
// survive archiving. All other references, including history, block archival.
export const references = {
  brands: [
    "companies.brand_id",
    "employee_import_staging.brand_id",
    "employees.brand_id",
    "locations.brand_id",
    "operations_plans.brand_id",
    "people_announcements.brand_id",
    "performance_reviews.brand_id",
    "user_brand_access.brand_id",
    "workspace_role_grants.brand_id",
  ],
  companies: [
    "assets.company_id",
    "compensation_policies.company_id",
    "employees.company_id",
    "letter_sequences.company_id",
    "letter_templates.company_id",
    "letters.company_id",
    "outlet_companies.company_id",
    "payroll_periods.company_id",
    "performance_reviews.company_id",
    "salary_grade_bands.company_id",
    "vacancies.company_id",
    "workspace_role_grants.company_id",
  ],
  divisions: ["positions.division_id"],
  exit_reasons: ["employees.exit_reason_id"],
  locations: [
    "approval_delegations.location_id",
    "approval_requests.location_id",
    "area_outlets.location_id",
    "attendance_devices.location_id",
    "attendance_holidays.location_id",
    "attendance_overtime.location_id",
    "attendance_punches.location_id",
    "attendance_records.location_id",
    "attendance_rosters.location_id",
    "attendance_schedules.location_id",
    "attendance_shift_requests.location_id",
    "employees.location_id",
    "learning_cohorts.location_id",
    "learning_staff_scope.location_id",
    "learning_version_scope.location_id",
    "location_operating_exceptions.location_id",
    "location_operating_hours.location_id",
    "location_shift_configs.location_id",
    "location_staffing_requirements.location_id",
    "operations_corrective_actions.location_id",
    "operations_daily_reports.location_id",
    "operations_targets.location_id",
    "outlet_aliases.alias_location_id",
    "outlet_aliases.canonical_location_id",
    "performance_reviews.location_id",
    "recruitment_job_targets.location_id",
    "vacancies.location_id",
    "workspace_role_grants.location_id",
  ],
  positions: [
    "employees.position_id",
    "location_staffing_requirements.position_id",
    "performance_reviews.position_id",
    "performance_scorecard_templates.position_id",
    "position_salary_grades.position_id",
    "recruitment_job_targets.position_id",
    "vacancies.position_id",
  ],
};

const scopes = {
  brand: ["brands", "JOIN jojo_workspace_dev.hr_brand h ON h.brand_id=t.id"],
  company: [
    "companies",
    "JOIN jojo_workspace_dev.hr_company h ON h.company_id=t.id JOIN brands b ON b.id=t.brand_id",
  ],
  location: [
    "locations",
    `JOIN jojo_workspace_dev.hr_brand h ON h.brand_id=t.brand_id
    JOIN jojo_workspace_dev.outlet_companies mapping ON mapping.location_id=t.id
    JOIN companies c ON c.id=mapping.company_id AND c.brand_id=t.brand_id
    JOIN jojo_workspace_dev.workspace_timezones z ON z.timezone_name=t.timezone_name AND z.is_active=1`,
  ],
  division: [
    "divisions",
    "JOIN jojo_workspace_dev.hr_division h ON h.division_id=t.id",
  ],
  position: [
    "positions",
    "JOIN jojo_workspace_dev.hr_division h ON h.division_id=t.division_id JOIN divisions dv ON dv.id=t.division_id",
  ],
  reason: [
    "exit_reasons",
    "JOIN jojo_workspace_dev.hr_event h ON h.entity_id=t.id AND h.action='reason'",
  ],
};

export function lifecycle(scope) {
  return Object.entries(scopes)
    .map(([key, [table, join]]) => {
      const from = `FROM jojo_workspace_dev.${table} t ${join}
      JOIN principal p ON p.org=h.organization_id CROSS JOIN input
      WHERE p.enabled AND p.role_code='owner'`;
      const archived = `t.is_active=0 AND EXISTS(SELECT FROM jojo_workspace_dev.hr_event a
      WHERE a.organization_id=p.org AND a.action='archive_${key}' AND a.entity_id=t.id)`;
      const counts = references[table]
        .map((pair) => {
          const [source, column] = pair.split(".");
          return `SELECT '${source}' source,count(*) n FROM jojo_workspace_dev.${source}
        WHERE ${column}=selected_id HAVING count(*)>0`;
        })
        .join(" UNION ALL ");
      return `
 IF op_code IN ('master_archived','master_impact','master_status') AND payload_in->>'entity'='${key}' THEN
   IF op_code='master_archived' THEN
     RETURN QUERY ${scope}
       SELECT jsonb_build_object('items',coalesce(jsonb_agg(jsonb_build_object(
         'id',t.id,'name',t.name,'revision',t.xmin::text) ORDER BY t.name),'[]'))::text
       ${from} AND ${archived} HAVING EXISTS(SELECT FROM principal WHERE role_code='owner' AND enabled);
     RETURN;
   END IF;
   ${scope}
   SELECT t.id,t.xmin::text,t.is_active INTO selected_id,selected_version,selected_state
   ${from} AND t.id::text=d->>'id' AND (t.is_active=1 OR (${archived}))
   FOR UPDATE OF t;
   IF NOT FOUND THEN RETURN; END IF;
   SELECT coalesce(sum(n),0),string_agg(source||' ('||n||')',', ' ORDER BY source)
     INTO ref_count,ref_summary FROM (${counts}) refs;
   IF op_code='master_impact' THEN
     RETURN NEXT jsonb_build_object('revision',selected_version,'active',selected_state=1,
       'count',ref_count,'sources',ref_summary)::text;
     RETURN;
   END IF;
   IF payload_in->>'revision' IS DISTINCT FROM selected_version
      OR payload_in->>'to' IS DISTINCT FROM (CASE WHEN selected_state=1 THEN 'archive' ELSE 'restore' END)
      OR length(trim(coalesce(payload_in->>'reason',''))) NOT BETWEEN 1 AND 160
      OR (selected_state=1 AND ref_count>0) THEN RETURN; END IF;
   RETURN QUERY ${scope}, changed AS (
     UPDATE jojo_workspace_dev.${table} t SET is_active=1-selected_state
     FROM principal p WHERE p.enabled AND p.role_code='owner' AND t.id=selected_id AND t.xmin::text=selected_version
     RETURNING t.id,p.org,p.actor
   ), logged AS (
     INSERT INTO jojo_workspace_dev.hr_event(organization_id,actor_id,action,entity_id,reason)
     SELECT org,actor,(d->>'to')||'_${key}',id,trim(d->>'reason') FROM changed,input RETURNING entity_id
   ) SELECT jsonb_build_object('id',entity_id)::text FROM logged;
   RETURN;
 END IF;`;
    })
    .join("\n");
}
