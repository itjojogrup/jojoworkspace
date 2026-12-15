CREATE OR REPLACE FUNCTION jojo_workspace_dev.web_call(text,text)
RETURNS SETOF text LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $gateway$
DECLARE
 selected_id integer;
 selected_version text;
 selected_state integer;
 ref_count bigint;
 ref_summary text;
 payload_in jsonb := $2::jsonb;
 op_code text := payload_in->>'action';
 member jojo_workspace_dev.session_principal%ROWTYPE;
 usr jojo_workspace_dev.users%ROWTYPE;
 org_revision bigint;
 overtime text;
 desired boolean;
 selected text[];
BEGIN
 IF op_code='health' THEN RETURN NEXT '{"ok":true}'; RETURN; END IF;
 IF $1 IS NULL OR $1 !~ '^[0-9a-f]{64}$' THEN RETURN; END IF;
 IF op_code IN ('activate','login') THEN
  SELECT u.* INTO usr FROM jojo_workspace_dev.users u JOIN jojo_workspace_dev.session_principal p ON p.id=u.account_uuid WHERE lower(trim(u.email))=payload_in->>'email' FOR UPDATE OF u;
  IF NOT FOUND OR (payload_in->>'proof') IS NULL OR (payload_in->>'proof') !~ '^[a-f0-9]{64}$' THEN RETURN; END IF;
  IF op_code='activate' THEN
   IF usr.is_active<>0 OR usr.password_hash<>'!pending' OR usr.invite_until IS NULL OR usr.invite_until<=now()
    OR usr.invite_digest IS NULL OR usr.invite_digest IS DISTINCT FROM (payload_in->>'invite') THEN RETURN; END IF;
   UPDATE jojo_workspace_dev.users SET password_hash=jojo_workspace_dev.crypt(payload_in->>'proof',jojo_workspace_dev.gen_salt('bf',11)),
    is_active=1,invite_digest=NULL,invite_until=NULL,failed=0,locked_until=NULL WHERE account_uuid=usr.account_uuid;
  ELSE
   IF usr.is_active<>1 OR usr.password_hash NOT LIKE '$2%' OR usr.locked_until>now() THEN RETURN; END IF;
   IF jojo_workspace_dev.crypt(payload_in->>'proof',usr.password_hash) IS DISTINCT FROM usr.password_hash THEN
    UPDATE jojo_workspace_dev.users SET failed=(failed+1)%5,locked_until=CASE WHEN failed>=4 THEN now()+interval '15 minutes' END WHERE account_uuid=usr.account_uuid;
    RETURN;
   END IF;
   UPDATE jojo_workspace_dev.users SET failed=0,locked_until=NULL WHERE account_uuid=usr.account_uuid;
  END IF;
  UPDATE jojo_workspace_dev.users SET last_login_at=now() AT TIME ZONE 'UTC' WHERE account_uuid=usr.account_uuid;
  DELETE FROM jojo_workspace_dev.account_session WHERE account_id=usr.account_uuid AND expires_at<=now();
  INSERT INTO jojo_workspace_dev.account_session VALUES(decode($1,'hex'),usr.account_uuid,now()+interval '30 minutes');
  RETURN NEXT '{"ok":true}'; RETURN;
 ELSIF op_code='logout_all' THEN
  DELETE FROM jojo_workspace_dev.account_session
  WHERE account_id=(
   SELECT s.account_id FROM jojo_workspace_dev.account_session s
   JOIN jojo_workspace_dev.session_principal p ON p.id=s.account_id
   WHERE s.token_hash=decode($1,'hex') AND s.expires_at>clock_timestamp() AND p.enabled
  );
  IF FOUND THEN RETURN NEXT '{"ok":true}'; END IF;
  RETURN;
 ELSIF op_code='logout' THEN
  DELETE FROM jojo_workspace_dev.account_session WHERE token_hash=decode($1,'hex');
  RETURN NEXT '{"ok":true}'; RETURN;
 END IF;
 IF op_code IN ('session','toggle') THEN
  SELECT a.* INTO member FROM jojo_workspace_dev.account_session s JOIN jojo_workspace_dev.session_principal a ON a.id=s.account_id
   WHERE s.token_hash=decode($1,'hex') AND s.expires_at>now() AND a.enabled FOR SHARE OF a,s;
  IF NOT FOUND THEN RETURN; END IF;
  IF op_code='toggle' THEN
   IF member.role_code<>'owner' THEN RETURN; END IF;
   SELECT module_revision INTO org_revision FROM jojo_workspace_dev.organization WHERE id=member.organization_id FOR UPDATE;
   IF org_revision IS DISTINCT FROM (payload_in->>'revision')::bigint THEN RETURN; END IF;
   desired:=(payload_in->>'enabled')::boolean;
   UPDATE jojo_workspace_dev.module_setting SET enabled=desired WHERE organization_id=member.organization_id AND module_code=payload_in->>'module' AND enabled<>desired;
   IF NOT FOUND THEN RETURN; END IF;
   UPDATE jojo_workspace_dev.organization SET module_revision=module_revision+1 WHERE id=member.organization_id RETURNING module_revision INTO org_revision;
   SELECT mode INTO overtime FROM jojo_workspace_dev.source_setting WHERE organization_id=member.organization_id AND target_module='finance' AND data_key='overtime';
   SELECT coalesce(array_agg(module_code ORDER BY module_code),'{}') INTO selected FROM jojo_workspace_dev.module_setting WHERE organization_id=member.organization_id AND enabled;
   INSERT INTO jojo_workspace_dev.module_audit(organization_id,revision,actor_id,active,overtime_mode)
    VALUES(member.organization_id,org_revision,member.id,selected,coalesce(overtime,'manual'));
  END IF;
  RETURN QUERY SELECT jsonb_build_object('organization',o.name,'role',member.role_code,'revision',o.module_revision::text,'active',
   coalesce((SELECT jsonb_agg(m.module_code ORDER BY m.module_code) FROM jojo_workspace_dev.module_setting m WHERE m.organization_id=o.id AND m.enabled),'[]'))::text
   FROM jojo_workspace_dev.organization o WHERE o.id=member.organization_id;
  RETURN;
 END IF;
 IF op_code='stage' AND NOT ((payload_in->>'from',payload_in->>'to') IN
 (('Applied','Screening'),('Screening','Interview'),('Interview','Offering'),('Applied','Rejected'),('Screening','Rejected'),('Interview','Rejected'))) THEN RETURN; END IF;
 IF op_code='job' AND (payload_in->>'count')::int NOT BETWEEN 1 AND 10000 THEN RETURN; END IF;
 -- ADMIN_STATEMENTS
END $gateway$
