-- Insert in web_call after session handling. Owner cannot delegate Owner.
DECLARE
 adm_target jojo_workspace_dev.users%ROWTYPE;
 adm_role integer;
 adm_id integer;
 adm_recruiter bigint;
 adm_kind text := payload_in->>'entity';
 adm_verb text := payload_in->>'verb';
 adm_permission text;
 adm_reason text := trim(payload_in->>'reason');
BEGIN
 IF op_code IN ('admin_directory','admin_audit','admin_user','admin_access') THEN
  SELECT p.* INTO member FROM jojo_workspace_dev.account_session s
   JOIN jojo_workspace_dev.session_principal p ON p.id=s.account_id
   WHERE s.token_hash=decode($1,'hex') AND p.enabled AND (p.role_code='owner' OR (op_code='admin_audit' AND p.role_code='auditor'))
   AND s.expires_at>clock_timestamp() FOR SHARE OF s,p;
  IF NOT FOUND THEN RETURN; END IF;
  IF op_code='admin_directory' THEN
   RETURN QUERY SELECT jsonb_build_object(
    'users',coalesce((SELECT jsonb_agg(jsonb_build_object(
     'id',u.id,'name',u.name,'email',u.email,'role',r.code,'version',u.xmin::text,
     'last',u.last_login_at AT TIME ZONE 'UTC','self',u.account_uuid=member.id,
     'assigned',EXISTS(SELECT FROM jojo_workspace_dev.hr_recruiter h JOIN jojo_recruitment_dev.recruiters rr ON rr.id=h.recruiter_id WHERE h.account_id=u.account_uuid AND h.organization_id=u.organization_id AND rr.active=1),
     'status',CASE WHEN u.is_active=1 THEN 'Aktif' WHEN u.password_hash='!pending' THEN
      CASE WHEN u.invite_until>now() THEN 'Diundang' ELSE 'Belum aktif' END ELSE 'Nonaktif' END,
     'sessions',(SELECT count(*) FROM jojo_workspace_dev.account_session ss WHERE ss.account_id=u.account_uuid AND ss.expires_at>now()))
     ORDER BY lower(u.name),u.id) FROM jojo_workspace_dev.users u JOIN jojo_workspace_dev.roles r ON r.id=u.role_id
     WHERE u.organization_id=member.organization_id AND u.account_uuid IS NOT NULL),'[]'),
    'roles',(SELECT jsonb_agg(jsonb_build_object('code',r.code,'name',r.name,
     'blocked',coalesce((SELECT jsonb_agg(b.permission) FROM jojo_workspace_dev.workspace_role_blocks b
      WHERE b.organization_id=member.organization_id AND b.role_code=r.code),'[]')) ORDER BY r.id)
     FROM jojo_workspace_dev.roles r WHERE r.code IN ('owner','hr','operations_manager','area_manager','outlet_supervisor','finance','payroll','recruiter','training','auditor','it_admin','staff'))
   )::text; RETURN;
  END IF;
  IF op_code='admin_audit' THEN
   RETURN QUERY SELECT jsonb_build_object('events',coalesce(jsonb_agg(x),'[]'))::text FROM (
    SELECT e.at_time,e.source,e.event,e.ref,CASE WHEN member.role_code='owner' THEN coalesce(a.name,'Sistem') ELSE 'Internal' END actor,CASE WHEN member.role_code='owner' THEN e.note END note FROM (
     SELECT h.recorded_at at_time,h.actor_id,CASE WHEN left(h.action,6)='admin_' THEN 'Administrasi' ELSE 'HR' END source,
      h.action event,h.entity_id::text ref,CASE WHEN left(h.action,6)='admin_' THEN h.reason END note,'h'||h.id tie
      FROM jojo_workspace_dev.hr_event h WHERE h.organization_id=member.organization_id
     UNION ALL SELECT m.recorded_at,m.actor_id,'Modul','module_change',m.revision::text,NULL,'m'||m.revision
      FROM jojo_workspace_dev.module_audit m WHERE m.organization_id=member.organization_id
     UNION ALL SELECT w.recorded_at,w.actor,'Pengajuan',w.state,w.item_id::text,NULL,'w'||w.item_id||'/'||w.revision
      FROM jojo_workspace_dev.work_event w JOIN jojo_workspace_dev.work_item i ON i.id=w.item_id WHERE i.organization_id=member.organization_id
    ) e LEFT JOIN jojo_workspace_dev.users a ON a.account_uuid=e.actor_id AND a.organization_id=member.organization_id
    WHERE coalesce(payload_in->>'source','') IN ('',e.source)
    ORDER BY e.at_time DESC,e.tie DESC LIMIT 51 OFFSET (least(100000,greatest(0,(payload_in->>'page')::int))*50)
   ) x; RETURN;
  END IF;
  IF coalesce(length(adm_reason),0) NOT BETWEEN 3 AND 160 THEN RETURN; END IF;
  SELECT id INTO adm_role FROM jojo_workspace_dev.roles
   WHERE code=adm_kind AND code IN ('hr','operations_manager','area_manager','outlet_supervisor','finance','payroll','recruiter','training','auditor','it_admin','staff');
  IF op_code='admin_access' THEN
   adm_permission:=payload_in->>'permission';
   IF adm_role IS NULL OR adm_permission IS NULL OR
    NOT (adm_permission='submit' OR (adm_kind='recruiter' AND adm_permission='recruit') OR (adm_kind='hr' AND adm_permission IN ('employees','master','recruit','review'))) THEN RETURN; END IF;
   IF adm_verb='block' THEN
    INSERT INTO jojo_workspace_dev.workspace_role_blocks(organization_id,role_code,permission)
    VALUES(member.organization_id,adm_kind,adm_permission) ON CONFLICT DO NOTHING;
   ELSIF adm_verb='restore' THEN
    DELETE FROM jojo_workspace_dev.workspace_role_blocks WHERE organization_id=member.organization_id AND role_code=adm_kind AND permission=adm_permission;
   ELSE RETURN; END IF;
   IF NOT FOUND THEN RETURN; END IF;
   adm_id:=adm_role;
   adm_reason:=adm_kind||' / '||adm_permission||' · '||adm_reason;
  ELSE
   IF adm_verb IN ('invite','renew') AND coalesce(payload_in->>'invite','') !~ '^[a-f0-9]{64}$' THEN RETURN; END IF;
   IF adm_verb='invite' THEN
    IF adm_role IS NULL OR coalesce(length(trim(payload_in->>'name')),0) NOT BETWEEN 1 AND 120
     OR coalesce(length(payload_in->>'email'),0) NOT BETWEEN 5 AND 150
     OR payload_in->>'email' !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
     OR EXISTS (SELECT FROM jojo_workspace_dev.users WHERE lower(trim(email))=lower(payload_in->>'email')) THEN RETURN; END IF;
    INSERT INTO jojo_workspace_dev.users(name,email,role_id,organization_id,is_active,password_hash,invite_digest,invite_until)
    VALUES(trim(payload_in->>'name'),lower(payload_in->>'email'),adm_role,member.organization_id,0,'!pending',payload_in->>'invite',now()+interval '24 hours')
    RETURNING id INTO adm_id;
   ELSE
    SELECT u.* INTO adm_target FROM jojo_workspace_dev.users u JOIN jojo_workspace_dev.roles r ON r.id=u.role_id
     WHERE u.id=(payload_in->>'id')::int AND u.xmin::text=payload_in->>'version' AND u.organization_id=member.organization_id
     AND u.account_uuid<>member.id AND r.code IN ('hr','operations_manager','area_manager','outlet_supervisor','finance','payroll','recruiter','training','auditor','it_admin','staff') FOR UPDATE OF u;
    IF NOT FOUND THEN RETURN; END IF;
    adm_id:=adm_target.id;
    IF adm_verb='assign_recruiter' AND adm_target.is_active=1 AND EXISTS
     (SELECT FROM jojo_workspace_dev.roles WHERE id=adm_target.role_id AND code='recruiter') THEN
     IF EXISTS(SELECT FROM jojo_workspace_dev.hr_recruiter WHERE account_id=adm_target.account_uuid)
       OR EXISTS(SELECT FROM jojo_recruitment_dev.recruiters WHERE lower(email)=lower(adm_target.email)) THEN RETURN; END IF;
     INSERT INTO jojo_recruitment_dev.recruiters(email,password_hash,role,active)
       VALUES(adm_target.email,'!workspace-only','RECRUITER',1) RETURNING id INTO adm_recruiter;
     INSERT INTO jojo_workspace_dev.hr_recruiter(account_id,organization_id,recruiter_id)
       VALUES(adm_target.account_uuid,member.organization_id,adm_recruiter);
    ELSIF adm_verb='rename' AND length(trim(payload_in->>'name')) BETWEEN 1 AND 120
      AND trim(payload_in->>'name')<>adm_target.name THEN
     UPDATE jojo_workspace_dev.users SET name=trim(payload_in->>'name') WHERE id=adm_id;
    ELSIF adm_verb='renew' AND adm_target.password_hash='!pending' AND adm_target.is_active=0 THEN
     UPDATE jojo_workspace_dev.users SET invite_digest=payload_in->>'invite',invite_until=now()+interval '24 hours' WHERE id=adm_id;
    ELSIF adm_verb='cancel' AND adm_target.password_hash='!pending' THEN
     UPDATE jojo_workspace_dev.users SET invite_digest=NULL,invite_until=NULL WHERE id=adm_id;
    ELSIF adm_verb='role' AND adm_role IS NOT NULL AND adm_target.role_id<>adm_role THEN
     adm_reason:=adm_target.role_id||' → '||adm_role||' · '||adm_reason;
     UPDATE jojo_workspace_dev.users SET role_id=adm_role,invite_digest=NULL,invite_until=NULL WHERE id=adm_id;
    ELSIF adm_verb='disable' AND adm_target.is_active=1 THEN
     UPDATE jojo_workspace_dev.users SET is_active=0 WHERE id=adm_id;
    ELSIF adm_verb='enable' AND adm_target.is_active=0 AND adm_target.password_hash LIKE '$2%' THEN
     UPDATE jojo_workspace_dev.users SET is_active=1 WHERE id=adm_id;
    ELSIF adm_verb='revoke' AND adm_target.is_active=1 THEN
     UPDATE jojo_workspace_dev.users SET session_version=session_version+1 WHERE id=adm_id;
    ELSE RETURN; END IF;
    IF adm_verb IN ('role','disable') THEN UPDATE jojo_workspace_dev.workspace_role_grants SET is_active=0 WHERE user_id=adm_id AND is_active=1; END IF;
    IF adm_verb NOT IN ('rename','assign_recruiter') THEN
     DELETE FROM jojo_workspace_dev.account_session WHERE account_id=adm_target.account_uuid;
    END IF;
   END IF;
  END IF;
  INSERT INTO jojo_workspace_dev.hr_event(organization_id,actor_id,action,entity_id,reason)
   VALUES(member.organization_id,member.id,'admin_'||adm_verb,adm_id,adm_reason);
  RETURN NEXT '{"ok":true}'; RETURN;
 END IF;
 -- These controls only narrow existing permissions. Native role checks still run.
 adm_permission:=CASE
  WHEN op_code IN ('create','edit','exit') THEN 'employees'
  WHEN op_code IN ('brand','company','location','division','position','reason','master_update','master_status','master_rename') THEN 'master'
  WHEN op_code IN ('job','stage') THEN 'recruit'
  WHEN op_code IN ('work_create','work_edit') OR (op_code='work_move' AND payload_in->>'to' IN ('review','archived','restore')) THEN 'submit'
  WHEN op_code='work_move' THEN 'review' END;
 IF adm_permission IS NOT NULL AND EXISTS (
   SELECT FROM jojo_workspace_dev.account_session s JOIN jojo_workspace_dev.session_principal p ON p.id=s.account_id
   JOIN jojo_workspace_dev.workspace_role_blocks b ON b.organization_id::text=p.organization_id::text AND b.role_code=p.role_code
   WHERE s.token_hash=decode($1,'hex') AND b.permission=adm_permission
 ) THEN RETURN; END IF;
END;
