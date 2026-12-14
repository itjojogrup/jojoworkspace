DO $qa$
DECLARE u uuid; key1 text:=encode(jojo_workspace_dev.gen_random_bytes(32),'hex'); key2 text:=encode(jojo_workspace_dev.gen_random_bytes(32),'hex'); mail text:=gen_random_uuid()::text||'@example.invalid'; v jsonb; b text; x text;
BEGIN
 BEGIN
 INSERT INTO jojo_workspace_dev.organization(name) VALUES('Isolated QA') RETURNING id INTO u;
 INSERT INTO jojo_workspace_dev.users(organization_id,email,password_hash,role_id,name,is_active,invite_digest,invite_until) VALUES(u,mail,'!pending',(SELECT id FROM jojo_workspace_dev.roles WHERE code='owner'),'QA',0,key2,now()+interval '5 minutes');
 SELECT jojo_workspace_dev.web_call(key1,jsonb_build_object('action','activate','email',mail,'invite',key2,'proof',key2)::text)::jsonb INTO v;
 IF v IS NULL THEN RAISE EXCEPTION 'activation'; END IF;
 IF EXISTS (select from jojo_workspace_dev.web_call(key2,jsonb_build_object('action','activate','email',mail,'invite',key2,'proof',key2)::text)) THEN RAISE EXCEPTION 'replay'; END IF;
 SELECT jojo_workspace_dev.web_call(key1,'{"action":"session"}')::jsonb INTO v;
 IF v->>'role' IS DISTINCT FROM 'owner' THEN RAISE EXCEPTION 'role'; END IF;
 SELECT jojo_workspace_dev.web_call(key1,'{"action":"toggle","module":"recruitment","enabled":true,"revision":"0"}')::jsonb INTO v;
 IF v IS NULL THEN RAISE EXCEPTION 'toggle'; END IF;
 SELECT jojo_workspace_dev.web_call(key1,'{"action":"brand","name":"QA","code":"QA'||substr(key1,1,12)||'"}')::jsonb INTO v;
 b:=v->>'id'; IF b IS NULL THEN RAISE EXCEPTION 'brand'; END IF;
 SELECT jojo_workspace_dev.web_call(key1,'{"action":"read"}')::jsonb INTO v;
 IF v->'brands'->0->>'id' IS DISTINCT FROM b THEN RAISE EXCEPTION 'read'; END IF;
 SELECT jojo_workspace_dev.web_call(key1,'{"action":"recruitment_read"}')::jsonb INTO v;
 IF v IS NULL THEN RAISE EXCEPTION 'rec'; END IF;
 SELECT jojo_workspace_dev.web_call(key1,'{"action":"work_create","module":"hr","kind":"contract","title":"QA","scope":"QA","due":"2027-01-01"}')::jsonb INTO v;
 IF v IS NULL THEN RAISE EXCEPTION 'work'; END IF;
 PERFORM jojo_workspace_dev.web_call(key1,'{"action":"logout"}');
 IF EXISTS(SELECT FROM jojo_workspace_dev.web_call(key1,'{"action":"session"}')) THEN RAISE EXCEPTION 'logout'; END IF;
 SELECT jojo_workspace_dev.web_call(key1,jsonb_build_object('action','login','email',mail,'proof',key2)::text)::jsonb INTO v;
 IF v IS NULL THEN RAISE EXCEPTION 'login'; END IF;
 RAISE EXCEPTION USING ERRCODE='J0001';
 EXCEPTION WHEN SQLSTATE 'J0001' THEN NULL;
 END;
 IF EXISTS (SELECT FROM jojo_workspace_dev.users WHERE email=mail) THEN RAISE EXCEPTION 'rollback'; END IF;
END $qa$;
