// Only constant SQL fragments are combined. All form values use $2.
use serde_json::Value;

pub fn statement(data: &Value) -> Option<String> {
    let action = data.get("action")?.as_str()?;
    let scope = include_str!("scope.sql");
    let text = |key: &str| max_text(data.get(key));
    let has = |key: &str| text(key).is_some();
    let valid = |keys: &[&str]| keys.iter().all(|k| has(k));
    if !data.as_object()?.values().all(|v| {
        v.as_str()
            .is_some_and(|s| s.len() <= 4096 && !s.contains('\0'))
    }) {
        return None;
    }
    if matches!(action, "work_list" | "work_create" | "work_edit" | "work_move") {
        if !has("module") || (action == "work_edit" && !valid(&["id","revision"]))
            || (matches!(action,"work_create" | "work_edit") && !valid(&["kind","title","scope","due"]))
            || (action == "work_move" && !valid(&["id","revision","to"])) {
            return None;
        }
        if let Some(page) = data.get("page") {
            if page.as_str()?.parse::<u32>().ok()? > 100000 {
                return None;
            }
        }
        return Some(include_str!("work.sql").to_owned());
    }
    if matches!(action, "read" | "recruitment_read") {
        for key in ["page", "appPage"] {
            if let Some(page) = data.get(key) {
                if page.as_str()?.parse::<u32>().ok()? > 100000 {
                    return None;
                }
            }
        }
        return Some(format!("{scope} {}", include_str!("read.sql")));
    }
    let placement = valid(&["company", "location", "position"]);
    let op=match action{
 "brand" if valid(&["code","name"])=>"
 added AS (INSERT INTO jojo_workspace_dev.brands(code,name,description) SELECT upper(trim(d->>'code')),trim(d->>'name'),nullif(trim(d->>'description'),'') FROM input,auth
 WHERE length(trim(d->>'name')) BETWEEN 1 AND 100 AND length(trim(d->>'code')) BETWEEN 1 AND 30
 AND NOT EXISTS(SELECT FROM brands b WHERE lower(trim(b.name))=lower(trim(d->>'name')) OR upper(b.code)=upper(trim(d->>'code'))) RETURNING id),
 changed AS (INSERT INTO jojo_workspace_dev.hr_brand SELECT id,org FROM added,auth RETURNING brand_id AS id)",
 "company" if valid(&["brand","name"])=>"
 added AS (INSERT INTO jojo_workspace_dev.companies(brand_id,name,address,phone,email,npwp,nib) SELECT id,trim(d->>'name'),nullif(trim(d->>'address'),''),nullif(trim(d->>'phone'),''),nullif(trim(d->>'email'),''),nullif(trim(d->>'companyTax'),''),nullif(trim(d->>'nib'),'') FROM input,brands WHERE id=(d->>'brand')::int AND length(trim(d->>'name')) BETWEEN 1 AND 150
 AND NOT EXISTS(SELECT FROM companies c WHERE lower(trim(c.name))=lower(trim(d->>'name')))
 AND (NOT (d ?| ARRAY['companyTax','nib']) OR EXISTS(SELECT FROM principal WHERE role_code='owner')) RETURNING id),
 changed AS (INSERT INTO jojo_workspace_dev.hr_company SELECT id,org FROM added,auth RETURNING company_id AS id)",
 "location" if valid(&["brand","company","name","zone"])=>"
 added AS (INSERT INTO jojo_workspace_dev.locations(brand_id,name,timezone_name,timezone_verified,city,address)
 SELECT c.brand_id,trim(d->>'name'),z.timezone_name,1,nullif(trim(d->>'city'),''),nullif(trim(d->>'address'),'')
 FROM input,companies c,jojo_workspace_dev.workspace_timezones z
 WHERE c.id=(d->>'company')::int AND c.brand_id=(d->>'brand')::int
 AND z.timezone_name=d->>'zone' AND NOT EXISTS(SELECT FROM locations l WHERE lower(trim(l.name))=lower(trim(d->>'name')))
 AND z.is_active=1 AND length(trim(d->>'name')) BETWEEN 1 AND 150
 RETURNING id),
 changed AS (INSERT INTO jojo_workspace_dev.outlet_companies(location_id,company_id)
 SELECT id,(d->>'company')::int FROM added,input RETURNING location_id AS id)",
 "division" if has("name")=>"
 added AS (INSERT INTO jojo_workspace_dev.divisions(name) SELECT trim(d->>'name') FROM input,auth
 WHERE length(trim(d->>'name')) BETWEEN 1 AND 100 AND NOT EXISTS(SELECT FROM divisions dv WHERE lower(trim(dv.name))=lower(trim(d->>'name'))) RETURNING id),
 changed AS (INSERT INTO jojo_workspace_dev.hr_division SELECT id,org FROM added,auth RETURNING division_id AS id)",
 "position" if valid(&["division","name"])=>"
 changed AS (INSERT INTO jojo_workspace_dev.positions(division_id,name) SELECT id,trim(d->>'name') FROM input,divisions WHERE id=(d->>'division')::int AND length(trim(d->>'name')) BETWEEN 1 AND 120
 AND NOT EXISTS(SELECT FROM positions pos WHERE pos.division_id=divisions.id AND lower(trim(pos.name))=lower(trim(d->>'name'))) RETURNING id)",
 "reason" if has("name")=>"
 changed AS (INSERT INTO jojo_workspace_dev.exit_reasons(name,severity,rehirable) SELECT trim(d->>'name'),coalesce(d->>'severity','GREEN'),CASE WHEN d->>'rehirable'='0' THEN 0 ELSE 1 END FROM input,principal WHERE role_code='owner' AND enabled
 AND length(trim(d->>'name')) BETWEEN 1 AND 150 AND coalesce(d->>'severity','GREEN') IN ('GREEN','YELLOW','RED')
 AND coalesce(d->>'rehirable','1') IN ('0','1')
 AND NOT EXISTS(SELECT FROM reasons r WHERE lower(trim(r.name))=lower(trim(d->>'name'))) RETURNING id)",
 "create" if placement && valid(&["name","code","join"])=>"
 changed AS (INSERT INTO jojo_workspace_dev.employees(employee_code,full_name,join_date,brand_id,company_id,location_id,position_id)
 SELECT trim(d->>'code'),trim(d->>'name'),(d->>'join')::date,brand_id,company_id,location_id,position_id FROM destination,input RETURNING id)",
 "edit" if placement && valid(&["name","reason","id","revision"])=>"
 changed AS (UPDATE jojo_workspace_dev.employees e SET full_name=trim(d->>'name'),brand_id=t.brand_id,company_id=t.company_id,location_id=t.location_id,position_id=t.position_id,updated_at=now()
 FROM destination t,staff s,input WHERE e.id=s.id AND e.id=(d->>'id')::int AND e.is_active=1 AND e.xmin::text=d->>'revision' RETURNING e.id)",
 "exit" if valid(&["id","revision","exitDate","exitReason"])=>"
 changed AS (UPDATE jojo_workspace_dev.employees e SET is_active=0,exit_date=(d->>'exitDate')::date,exit_reason_id=r.id,updated_at=now()
 FROM staff s,input,reasons r WHERE e.id=s.id AND e.id=(d->>'id')::int AND e.is_active=1 AND e.xmin::text=d->>'revision' AND r.id=(d->>'exitReason')::int
 AND (e.join_date IS NULL OR e.join_date<=(d->>'exitDate')::date) AND (d->>'exitDate')::date<=(now() at time zone 'Asia/Jakarta')::date RETURNING e.id)",
 "reactivate" if valid(&["id","revision","reason"])=>"
 changed AS (UPDATE jojo_workspace_dev.employees e SET is_active=1,exit_date=NULL,exit_reason_id=NULL,updated_at=now()
 FROM staff s,input WHERE e.id=s.id AND e.id=(d->>'id')::int AND e.is_active=0 AND e.xmin::text=d->>'revision'
 AND length(trim(d->>'reason')) BETWEEN 1 AND 160 RETURNING e.id)",
 "rehire" if placement && valid(&["id","revision","reason","rejoin"])=>"
 changed AS (UPDATE jojo_workspace_dev.employees e SET is_active=1,exit_date=NULL,exit_reason_id=NULL,join_date=(d->>'rejoin')::date,
 brand_id=t.brand_id,company_id=t.company_id,location_id=t.location_id,position_id=t.position_id,updated_at=now()
 FROM staff s,input,destination t WHERE e.id=s.id AND e.id=(d->>'id')::int AND e.is_active=0 AND e.xmin::text=d->>'revision'
 AND s.can_rehire IS TRUE AND e.exit_date IS NOT NULL AND (d->>'rejoin')::date>e.exit_date
 AND (d->>'rejoin')::date<=(now() at time zone 'Asia/Jakarta')::date
 AND length(trim(d->>'reason')) BETWEEN 1 AND 160 RETURNING e.id)",
 "job" if valid(&["name","location","position","employment","description","count"]) && (1..=10000).contains(&text("count")?.parse::<i32>().ok()?)=>"
 added AS (INSERT INTO jojo_recruitment_dev.jobs(title,brand,location,employment,description,created_by)
 SELECT trim(d->>'name'),b.name,l.name,d->>'employment',d->>'description',r.id FROM locations l JOIN brands b ON b.id=l.brand_id,recruiter r,input,positions p
 WHERE l.id=(d->>'location')::int AND p.id=(d->>'position')::int
 AND (NOT (d ? 'division') OR d->>'division'=p.division_id::text)
 AND (NOT (d ? 'brand') OR d->>'brand'=l.brand_id::text) RETURNING id),
 changed AS (INSERT INTO jojo_workspace_dev.recruitment_job_targets(job_id,location_id,position_id,headcount)
 SELECT id,(d->>'location')::int,(d->>'position')::int,(d->>'count')::int FROM added,input RETURNING job_id AS id)",
 "stage" if valid(&["id","from","to","reason"]) && matches!((text("from")?,text("to")?),("Applied","Screening")|("Screening","Interview")|("Interview","Offering")|("Applied"|"Screening"|"Interview","Rejected"))=>"
 advanced AS (UPDATE jojo_recruitment_dev.applications a SET stage=d->>'to' FROM jobs j,input,recruiter r
 WHERE a.id=(d->>'id')::bigint AND a.job_id=j.id::bigint AND a.stage=d->>'from' RETURNING a.id,r.id recruiter_id),
 changed AS (INSERT INTO jojo_recruitment_dev.stage_events(application_id,recruiter_id,from_stage,to_stage,reason)
 SELECT id,recruiter_id,d->>'from',d->>'to',d->>'reason' FROM advanced,input RETURNING application_id AS id)",
 _=>return None};
    Some(format!("{scope}, {op}, logged AS (
 INSERT INTO jojo_workspace_dev.hr_event(organization_id,actor_id,action,entity_id,reason,previous_placement,new_placement)
 SELECT org,actor,d->>'action',c.id,CASE WHEN d->>'action' IN ('stage','edit','reactivate','rehire') THEN d->>'reason' END,
 CASE WHEN d->>'action' IN ('reactivate','rehire') THEN jsonb_build_object('company',s.company_id,'position',s.position_id,'location',s.location_id,'join_date',s.join_date,'exit_date',s.exit_date,'exit_reason_id',s.exit_reason_id,'active',false)
 WHEN d->>'action' IN ('edit','exit') THEN jsonb_build_object('company',s.company_id,'position',s.position_id,'location',s.location_id,'join_date',s.join_date) END,
 CASE WHEN d->>'action'='rehire' THEN jsonb_build_object('company',d->>'company','position',d->>'position','location',d->>'location','join_date',d->>'rejoin','active',true)
 WHEN d->>'action'='reactivate' THEN jsonb_build_object('company',s.company_id,'position',s.position_id,'location',s.location_id,'join_date',s.join_date,'active',true)
 WHEN d->>'action'='exit' THEN jsonb_build_object('exit_date',d->>'exitDate','exit_reason_id',d->>'exitReason','active',false)
 WHEN d->>'action' IN ('edit','create') THEN jsonb_build_object('company',d->>'company','position',d->>'position','location',d->>'location') END
 FROM changed c CROSS JOIN input CROSS JOIN auth LEFT JOIN staff s ON s.id=c.id AND d->>'action' IN ('edit','exit','reactivate','rehire')
 RETURNING entity_id)
 SELECT jsonb_build_object('id',entity_id::text)::text AS payload FROM logged"))
}
fn max_text(v: Option<&Value>) -> Option<&str> {
    v?.as_str().map(str::trim).filter(|s| !s.is_empty())
}
