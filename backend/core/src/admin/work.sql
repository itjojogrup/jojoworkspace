WITH input AS (SELECT $2::text::jsonb AS d),
allowed AS (
 SELECT a.id actor,a.organization_id org,a.role_code role,m.module_code code,d
 FROM input JOIN jojo_workspace_dev.account_session s ON s.token_hash=decode($1,'hex')
 JOIN jojo_workspace_dev.session_principal a ON a.id=s.account_id
 JOIN jojo_workspace_dev.module_setting m ON m.organization_id=a.organization_id AND m.module_code=d->>'module'
 WHERE s.expires_at>clock_timestamp() AND a.enabled AND m.enabled
 AND (a.role_code IN ('owner','hr') OR m.module_code='self_service'
 OR (a.role_code IN ('finance','payroll') AND m.module_code='finance')
 OR (a.role_code='training' AND m.module_code='training')
 OR (a.role_code IN ('operations_manager','area_manager','outlet_supervisor') AND m.module_code IN ('operations','performance','attendance')))
 FOR SHARE OF s,a,m
), added AS (
 INSERT INTO jojo_workspace_dev.work_item(organization_id,module_code,author,kind,title,scope,due,note,target,actual)
 SELECT org,code,actor,d->>'kind',trim(d->>'title'),trim(d->>'scope'),(d->>'due')::date,
 coalesce(trim(d->>'note'),''),nullif(d->>'target','')::numeric,nullif(d->>'actual','')::numeric
 FROM allowed WHERE d->>'action'='work_create'
 RETURNING id,revision,state
), edited AS (
 UPDATE jojo_workspace_dev.work_item w SET title=trim(d->>'title'),scope=trim(d->>'scope'),
 due=(d->>'due')::date,note=coalesce(trim(d->>'note'),''),
 target=nullif(d->>'target','')::numeric,actual=nullif(d->>'actual','')::numeric,
 revision=w.revision+1,updated_at=now()
 FROM allowed WHERE d->>'action'='work_edit' AND w.id=(d->>'id')::uuid
 AND w.organization_id=org AND w.module_code=code AND w.revision=(d->>'revision')::integer
 AND w.author=actor AND w.state='draft' AND w.kind=d->>'kind' AND NOT EXISTS(SELECT FROM jojo_workspace_dev.work_event ev WHERE ev.item_id=w.id AND ev.revision=w.revision AND ev.state='archived')
 RETURNING w.id,w.revision,w.state
), changed AS (
 UPDATE jojo_workspace_dev.work_item w SET state=CASE WHEN d->>'to' IN ('archived','restore') THEN 'draft' ELSE d->>'to' END,revision=w.revision+1,updated_at=now()
 FROM allowed WHERE d->>'action'='work_move' AND w.id=(d->>'id')::uuid
 AND w.organization_id=org AND w.module_code=code AND w.revision=(d->>'revision')::integer
 AND ((w.state='draft' AND d->>'to' IN ('archived','restore','review') AND w.author=actor
 AND (d->>'to'='restore')=EXISTS(SELECT FROM jojo_workspace_dev.work_event ev WHERE ev.item_id=w.id AND ev.revision=w.revision AND ev.state='archived'))
 OR (w.state='review' AND d->>'to' IN ('approved','draft') AND w.author<>actor
     AND (role='owner' OR (role='hr' AND code<>'finance')))
 OR (w.state='approved' AND d->>'to'='done' AND role IN ('hr','owner')))
 RETURNING w.id,w.revision,w.state
), logged AS (
 INSERT INTO jojo_workspace_dev.work_event(item_id,revision,actor,state)
 SELECT id,revision,actor,CASE WHEN d->>'action'='work_move' AND d->>'to'='archived' THEN 'archived' ELSE state END FROM (SELECT * FROM added UNION ALL SELECT * FROM edited UNION ALL SELECT * FROM changed) changes CROSS JOIN allowed
 RETURNING item_id
)
SELECT CASE WHEN d->>'action'='work_list' THEN jsonb_build_object('items',coalesce((
 SELECT jsonb_agg(x ORDER BY x.updated_at DESC,x.id) FROM (
 SELECT id,title,scope,kind,due,note,target::text,actual::text,state,revision,updated_at,author=actor AS mine
 FROM jojo_workspace_dev.work_item w WHERE organization_id=org AND module_code=code
 AND coalesce(d->>'archive'='yes',false)=EXISTS(SELECT FROM jojo_workspace_dev.work_event ev WHERE ev.item_id=w.id AND ev.revision=w.revision AND ev.state='archived')
 AND (coalesce(d->>'archive','')<>'yes' OR author=actor)
 AND (role IN ('owner','hr') OR author=actor)
 ORDER BY updated_at DESC,id LIMIT 51 OFFSET coalesce((d->>'page')::integer,0)*50
 ) x),'[]'::jsonb)) ELSE (SELECT jsonb_build_object('id',item_id) FROM logged) END::text
FROM allowed WHERE d->>'action'='work_list' OR EXISTS(SELECT FROM logged)
