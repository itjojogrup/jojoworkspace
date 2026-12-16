IF op_code IN ('team_list','team_change','ledger_list','ledger_change') THEN
 DECLARE
  d jsonb:=payload_in;
  verb text:=d->>'verb';
  why text:=trim(d->>'reason');
  org_id uuid;
  actor_id integer;
  who text;
  staff_ids int[];
  branch_ids int[];
  brand_ids int[];
  company_ids int[];
  area_ids int[];
  target int:=nullif(d->>'id','')::int;
  dest int:=nullif(d->>'dest','')::int;
  scope_name text:=d->>'scope';
  role_id_now int;
  role_now text;
  old_id int;
  old_state text;
  cv int;
  view_data jsonb;
  ver text;
 BEGIN
  SELECT u.organization_id,u.id,p.role_code,p.id INTO org_id,actor_id,who,member.id
  FROM jojo_workspace_dev.account_session s JOIN jojo_workspace_dev.session_principal p ON p.id=s.account_id
  JOIN jojo_workspace_dev.users u ON u.account_uuid=p.id
  JOIN jojo_workspace_dev.module_setting m ON m.organization_id=p.organization_id AND m.module_code='hr' AND m.enabled
  WHERE s.token_hash=decode($1,'hex') AND p.enabled AND s.expires_at>clock_timestamp()
  AND p.role_code IN ('owner','hr','operations_manager','area_manager','outlet_supervisor')
  FOR SHARE OF s,u,m;
  IF NOT FOUND THEN RETURN; END IF;
  IF op_code IN ('team_change','ledger_change') THEN
   IF who<>'owner' OR coalesce(length(why),0) NOT BETWEEN 3 AND 160 THEN RETURN; END IF;
   PERFORM 1 FROM jojo_workspace_dev.organization WHERE id=org_id FOR UPDATE;
  END IF;
  brand_ids:=ARRAY(SELECT brand_id FROM jojo_workspace_dev.hr_brand WHERE organization_id=org_id);
  company_ids:=ARRAY(SELECT company_id FROM jojo_workspace_dev.hr_company WHERE organization_id=org_id);
  area_ids:=ARRAY(SELECT area_id FROM jojo_workspace_dev.hr_area WHERE organization_id=org_id);
  branch_ids:=ARRAY(SELECT l.id FROM jojo_workspace_dev.locations l
   JOIN jojo_workspace_dev.outlet_companies o ON o.location_id=l.id
   JOIN jojo_workspace_dev.companies c ON c.id=o.company_id AND c.brand_id=l.brand_id
   JOIN jojo_workspace_dev.brands b ON b.id=l.brand_id
   LEFT JOIN jojo_workspace_dev.area_outlets ao ON ao.location_id=l.id
   WHERE l.is_active=1 AND b.is_active=1 AND c.is_active=1 AND l.brand_id=ANY(brand_ids) AND c.id=ANY(company_ids)
   AND (who IN ('owner','hr') OR EXISTS(
    SELECT FROM jojo_workspace_dev.workspace_role_grants g JOIN jojo_workspace_dev.users u ON u.id=g.user_id AND u.role_id=g.role_id
    WHERE g.user_id=actor_id AND g.is_active=1 AND
    ((who='operations_manager' AND (g.brand_id=l.brand_id OR g.company_id=c.id))
      OR (who IN ('operations_manager','area_manager') AND g.area_id=ao.area_id AND ao.area_id=ANY(area_ids))
      OR g.location_id=l.id))));
  staff_ids:=ARRAY(SELECT e.id FROM jojo_workspace_dev.employees e JOIN jojo_workspace_dev.locations l ON l.id=e.location_id AND l.brand_id=e.brand_id
   JOIN jojo_workspace_dev.outlet_companies o ON o.location_id=l.id AND o.company_id=e.company_id
   WHERE e.location_id=ANY(branch_ids) AND e.is_active=1);
  IF op_code IN ('ledger_list','ledger_change') THEN
   IF who<>'owner' THEN RETURN; END IF;
   -- Include past employees for returns and offboarding. Assignment requires active placement.
   SELECT jsonb_build_object(
    'people',(SELECT coalesce(jsonb_agg(jsonb_build_object('id',e.id,'name',e.full_name,'code',e.employee_code,'company',e.company_id,'active',e.id=ANY(staff_ids)) ORDER BY e.full_name,e.id),'[]')
      FROM jojo_workspace_dev.employees e WHERE e.company_id=ANY(company_ids) AND e.brand_id=ANY(brand_ids)),
    'companies',(SELECT coalesce(jsonb_agg(jsonb_build_object('id',id,'name',name) ORDER BY id),'[]') FROM jojo_workspace_dev.companies WHERE id=ANY(company_ids) AND is_active=1),
    'assets',(SELECT coalesce(jsonb_agg(jsonb_build_object('id',a.id,'name',a.name,'code',a.asset_code,'category',a.category,'serial',a.serial_number,'notes',a.notes,
       'company',a.company_id,'employee',a.assigned_employee_id,'date',a.assigned_at,'state',a.status) ORDER BY a.id DESC),'[]')
     FROM jojo_workspace_dev.assets a WHERE a.company_id=ANY(company_ids)),
    'tasks',(SELECT coalesce(jsonb_agg(jsonb_build_object('id',c.id,'name',c.title,'category',c.category,'employee',c.employee_id,
       'date',c.completed_at,'state',CASE WHEN c.is_completed=1 THEN 'DONE' WHEN
        (SELECT action FROM jojo_workspace_dev.hr_event h WHERE h.organization_id=org_id AND h.entity_id=c.id
         AND h.action IN ('admin_task_archive','admin_task_restore') ORDER BY h.id DESC LIMIT 1)='admin_task_archive' THEN 'RETIRED' ELSE 'OPEN' END) ORDER BY c.id DESC),'[]')
      FROM jojo_workspace_dev.checklist_items c JOIN jojo_workspace_dev.employees e ON c.employee_id=e.id WHERE e.company_id=ANY(company_ids) AND e.brand_id=ANY(brand_ids))
   ) INTO view_data;
   ver:=md5(view_data::text);
   IF op_code='ledger_list' THEN RETURN NEXT (view_data||jsonb_build_object('version',ver))::text; RETURN; END IF;
   IF ver IS DISTINCT FROM d->>'version' THEN RETURN; END IF;
   IF verb IN ('asset_add','asset_edit','task_add','task_edit') AND coalesce(length(trim(d->>'name')),0) NOT BETWEEN 1 AND 150 THEN RETURN; END IF;
   IF verb='asset_add' AND dest=ANY(company_ids) AND EXISTS(SELECT FROM jojo_workspace_dev.companies WHERE id=dest AND is_active=1)
    AND length(trim(d->>'code')) BETWEEN 1 AND 60 THEN
    INSERT INTO jojo_workspace_dev.assets(asset_code,name,category,serial_number,notes,company_id)
     VALUES(upper(trim(d->>'code')),trim(d->>'name'),d->>'category',nullif(d->>'serial',''),nullif(d->>'notes',''),dest) RETURNING id INTO target;
   ELSIF verb IN ('asset_edit','asset_assign','asset_return','asset_maintenance','asset_ready','asset_archive','asset_restore') THEN
    SELECT a.assigned_employee_id,a.status,a.company_id INTO old_id,old_state,cv FROM jojo_workspace_dev.assets a WHERE a.id=target AND a.company_id=ANY(company_ids) FOR UPDATE;
    IF NOT FOUND THEN RETURN; END IF;
    IF verb='asset_edit' AND old_state<>'RETIRED' THEN
     UPDATE jojo_workspace_dev.assets SET name=trim(d->>'name'),category=d->>'category',serial_number=nullif(d->>'serial',''),notes=nullif(d->>'notes','') WHERE id=target;
    ELSIF verb='asset_assign' AND old_state='AVAILABLE' AND dest=ANY(staff_ids) AND EXISTS(SELECT FROM jojo_workspace_dev.employees WHERE id=dest AND company_id=cv AND is_active=1 FOR SHARE) THEN
     UPDATE jojo_workspace_dev.assets SET assigned_employee_id=dest,assigned_at=(now() AT TIME ZONE 'Asia/Jakarta')::date,status='ASSIGNED' WHERE id=target;
    ELSIF verb='asset_return' AND old_state='ASSIGNED' THEN
     UPDATE jojo_workspace_dev.assets SET assigned_employee_id=NULL,assigned_at=NULL,status='AVAILABLE' WHERE id=target;
    ELSIF (verb='asset_archive' AND old_state='AVAILABLE') OR (verb='asset_restore' AND old_state='RETIRED')
      OR (verb='asset_maintenance' AND old_state='AVAILABLE') OR (verb='asset_ready' AND old_state='MAINTENANCE') THEN
     UPDATE jojo_workspace_dev.assets SET status=CASE verb WHEN 'asset_archive' THEN 'RETIRED' WHEN 'asset_maintenance' THEN 'MAINTENANCE' ELSE 'AVAILABLE' END WHERE id=target;
    ELSE RETURN; END IF;
   ELSIF verb='task_add' AND EXISTS(SELECT FROM jojo_workspace_dev.employees e WHERE e.id=dest AND e.company_id=ANY(company_ids) AND e.brand_id=ANY(brand_ids) FOR SHARE) THEN
    INSERT INTO jojo_workspace_dev.checklist_items(employee_id,category,title) VALUES(dest,d->>'category',trim(d->>'name')) RETURNING id INTO target;
   ELSE
    SELECT t->>'state' INTO old_state FROM jsonb_array_elements(view_data->'tasks') t WHERE (t->>'id')::int=target;
    IF NOT FOUND THEN RETURN; END IF;
    IF verb='task_edit' AND old_state='OPEN' THEN
     UPDATE jojo_workspace_dev.checklist_items SET title=trim(d->>'name') WHERE id=target;
    ELSIF verb='task_done' AND old_state='OPEN' THEN
     UPDATE jojo_workspace_dev.checklist_items SET is_completed=1,completed_at=now() AT TIME ZONE 'Asia/Jakarta',completed_by=actor_id WHERE id=target;
    ELSIF verb='task_reopen' AND old_state='DONE' THEN
     UPDATE jojo_workspace_dev.checklist_items SET is_completed=0,completed_at=NULL,completed_by=NULL WHERE id=target;
    ELSIF (verb='task_archive' AND old_state='OPEN') OR (verb='task_restore' AND old_state='RETIRED') THEN NULL;
    ELSE RETURN; END IF;
   END IF;
  ELSE
  SELECT jsonb_build_object(
   'staff', (SELECT coalesce(jsonb_agg(jsonb_build_object('id',e.id,'name',e.full_name,'code',e.employee_code,
   'location',e.location_id,'job',j.name,'company',e.company_id,'boss',CASE WHEN r.supervisor_employee_id=ANY(staff_ids) THEN r.supervisor_employee_id END)
   ORDER BY e.full_name,e.id),'[]') FROM jojo_workspace_dev.employees e LEFT JOIN jojo_workspace_dev.positions j ON j.id=e.position_id
   LEFT JOIN jojo_workspace_dev.workspace_reporting_lines r ON r.employee_id=e.id WHERE e.id=ANY(staff_ids)),
   'outlets',(SELECT coalesce(jsonb_agg(jsonb_build_object('id',l.id,'name',l.name,'brand',b.name,'company',c.name,
   'brandId',b.id,'companyId',c.id,'area',a.id,'areaName',a.name) ORDER BY l.name,l.id),'[]')
   FROM jojo_workspace_dev.locations l JOIN jojo_workspace_dev.brands b ON b.id=l.brand_id
   JOIN jojo_workspace_dev.outlet_companies o ON o.location_id=l.id JOIN jojo_workspace_dev.companies c ON c.id=o.company_id
   LEFT JOIN jojo_workspace_dev.area_outlets x ON x.location_id=l.id
   LEFT JOIN jojo_workspace_dev.areas a ON a.id=x.area_id AND a.id=ANY(area_ids) WHERE l.id=ANY(branch_ids))
  ) INTO view_data;
  IF who IN ('owner','hr') THEN
   SELECT view_data||jsonb_build_object('activeCount',count(*),
    'closedCount',count(*) FILTER (WHERE l.is_active<>1),
    'dateCount',count(*) FILTER (WHERE e.birth_date>=e.join_date)) INTO view_data
    FROM jojo_workspace_dev.employees e JOIN jojo_workspace_dev.locations l ON l.id=e.location_id
    JOIN jojo_workspace_dev.companies c ON c.id=e.company_id AND c.brand_id=e.brand_id AND c.is_active=1
    JOIN jojo_workspace_dev.brands b ON b.id=c.brand_id AND b.is_active=1
    WHERE e.is_active=1 AND c.id=ANY(company_ids) AND b.id=ANY(brand_ids);
  END IF;
  IF who='owner' THEN
   view_data:=view_data||jsonb_build_object(
    'areas',(SELECT coalesce(jsonb_agg(jsonb_build_object('id',id,'name',name,'code',code,'active',is_active) ORDER BY name,id),'[]')
     FROM jojo_workspace_dev.areas WHERE id=ANY(area_ids)),
    'accounts',(SELECT coalesce(jsonb_agg(jsonb_build_object('id',u.id,'name',u.name,'role',r.code,'employee',w.employee_id) ORDER BY u.id),'[]')
     FROM jojo_workspace_dev.users u JOIN jojo_workspace_dev.roles r ON r.id=u.role_id
     LEFT JOIN jojo_workspace_dev.workspace_user_employees w ON w.user_id=u.id WHERE u.organization_id=org_id AND u.is_active=1),
    'grants',(SELECT coalesce(jsonb_agg(jsonb_build_object('id',g.id,'account',u.id,'name',u.name,'scope',g.scope_type,'dest',g.scope_key) ORDER BY g.id),'[]')
     FROM jojo_workspace_dev.workspace_role_grants g JOIN jojo_workspace_dev.users u ON u.id=g.user_id
     WHERE u.organization_id=org_id AND g.is_active=1));
  END IF;
  ver:=md5(view_data::text);
  IF op_code='team_list' THEN RETURN NEXT (view_data||jsonb_build_object('version',ver))::text; RETURN; END IF;
  IF ver IS DISTINCT FROM d->>'version' THEN RETURN; END IF;
  IF verb IN ('area','rename_area') THEN
   IF coalesce(length(trim(d->>'name')),0) NOT BETWEEN 2 AND 120 THEN RETURN; END IF;
   IF verb='area' THEN
    IF coalesce(upper(trim(d->>'code')),'') !~ '^[A-Z0-9_-]{1,40}$' THEN RETURN; END IF;
    INSERT INTO jojo_workspace_dev.areas(code,name) VALUES(upper(trim(d->>'code')),trim(d->>'name')) RETURNING id INTO target;
    INSERT INTO jojo_workspace_dev.hr_area VALUES(target,org_id);
   ELSIF target=ANY(area_ids) THEN
    UPDATE jojo_workspace_dev.areas SET name=trim(d->>'name') WHERE id=target;
   ELSE RETURN; END IF;
  ELSIF verb IN ('archive_area','restore_area') AND target=ANY(area_ids) THEN
   UPDATE jojo_workspace_dev.areas SET is_active=1-is_active WHERE id=target AND is_active=CASE WHEN verb='archive_area' THEN 1 ELSE 0 END
   AND NOT EXISTS(SELECT FROM jojo_workspace_dev.area_outlets WHERE area_id=target)
   AND NOT EXISTS(SELECT FROM jojo_workspace_dev.workspace_role_grants WHERE area_id=target AND is_active=1);
   IF NOT FOUND THEN RETURN; END IF;
  ELSIF verb='place' AND target=ANY(branch_ids) THEN
   SELECT area_id INTO old_id FROM jojo_workspace_dev.area_outlets WHERE location_id=target FOR UPDATE;
   IF old_id IS NOT NULL AND NOT old_id=ANY(area_ids) THEN RETURN; END IF;
   IF dest IS NULL THEN
    DELETE FROM jojo_workspace_dev.area_outlets WHERE location_id=target;
   ELSIF dest=ANY(area_ids) AND EXISTS(SELECT FROM jojo_workspace_dev.areas WHERE id=dest AND is_active=1) THEN
    INSERT INTO jojo_workspace_dev.area_outlets(location_id,area_id,assigned_by) VALUES(target,dest,actor_id)
    ON CONFLICT(location_id) DO UPDATE SET area_id=excluded.area_id,assigned_at=now(),assigned_by=actor_id;
   ELSE RETURN; END IF;
  ELSIF verb='report' AND target=ANY(staff_ids) THEN
   SELECT supervisor_employee_id INTO old_id FROM jojo_workspace_dev.workspace_reporting_lines WHERE employee_id=target;
   IF dest IS NULL THEN
    DELETE FROM jojo_workspace_dev.workspace_reporting_lines WHERE employee_id=target;
   ELSIF dest=ANY(staff_ids) AND NOT EXISTS(WITH RECURSIVE chain(n) AS (SELECT dest UNION SELECT r.supervisor_employee_id FROM jojo_workspace_dev.workspace_reporting_lines r JOIN chain ON r.employee_id=chain.n) SELECT FROM chain WHERE n=target) THEN
    INSERT INTO jojo_workspace_dev.workspace_reporting_lines(employee_id,supervisor_employee_id,effective_from,assigned_by) VALUES(target,dest,(now() AT TIME ZONE 'Asia/Jakarta')::date,actor_id)
    ON CONFLICT(employee_id) DO UPDATE SET supervisor_employee_id=dest,effective_from=excluded.effective_from,assigned_by=actor_id;
   ELSE RETURN; END IF;
  ELSIF verb IN ('link','grant') THEN
   SELECT u.role_id,r.code INTO role_id_now,role_now FROM jojo_workspace_dev.users u JOIN jojo_workspace_dev.roles r ON r.id=u.role_id
   WHERE u.id=target AND u.organization_id=org_id AND u.is_active=1 FOR UPDATE OF u;
   IF NOT FOUND THEN RETURN; END IF;
   IF verb='link' THEN
    SELECT employee_id INTO old_id FROM jojo_workspace_dev.workspace_user_employees WHERE user_id=target;
    IF dest IS NULL THEN DELETE FROM jojo_workspace_dev.workspace_user_employees WHERE user_id=target;
    ELSIF dest=ANY(staff_ids) THEN
     INSERT INTO jojo_workspace_dev.workspace_user_employees(user_id,employee_id,linked_by) VALUES(target,dest,actor_id)
     ON CONFLICT(user_id) DO UPDATE SET employee_id=dest,linked_by=actor_id,linked_at=now();
    ELSE RETURN; END IF;
   ELSE
    IF role_now NOT IN ('operations_manager','area_manager','outlet_supervisor') OR NOT coalesce((
     (scope_name='OUTLET' AND dest=ANY(branch_ids))
     OR (role_now<>'outlet_supervisor' AND scope_name='AREA' AND dest=ANY(area_ids) AND EXISTS(SELECT FROM jojo_workspace_dev.areas WHERE id=dest AND is_active=1))
     OR (role_now='operations_manager' AND ((scope_name='BRAND' AND dest=ANY(brand_ids)) OR (scope_name='COMPANY' AND dest=ANY(company_ids))))),false) THEN RETURN; END IF;
    INSERT INTO jojo_workspace_dev.workspace_role_grants(user_id,role_id,scope_type,brand_id,company_id,area_id,location_id,granted_by)
    VALUES(target,role_id_now,scope_name,CASE WHEN scope_name='BRAND' THEN dest END,CASE WHEN scope_name='COMPANY' THEN dest END,
     CASE WHEN scope_name='AREA' THEN dest END,CASE WHEN scope_name='OUTLET' THEN dest END,actor_id)
    ON CONFLICT(user_id,role_id,scope_type,scope_key) DO UPDATE SET is_active=1,granted_by=actor_id;
   END IF;
  ELSIF verb='revoke_scope' THEN
   UPDATE jojo_workspace_dev.workspace_role_grants g SET is_active=0 FROM jojo_workspace_dev.users u WHERE g.id=target AND u.id=g.user_id AND u.organization_id=org_id AND g.is_active=1
   RETURNING g.scope_key,g.scope_type,g.user_id INTO old_id,scope_name,dest;
   IF NOT FOUND THEN RETURN; END IF;
  ELSE RETURN; END IF;
  END IF;
  INSERT INTO jojo_workspace_dev.hr_event(organization_id,actor_id,action,entity_id,reason)
   VALUES(org_id,member.id,'admin_'||verb,target,concat_ws(' · ',scope_name,coalesce(old_id::text,'–')||' → '||coalesce(dest::text,'–'),why));
  RETURN NEXT '{"ok":true}'; RETURN;
 END;
END IF;
