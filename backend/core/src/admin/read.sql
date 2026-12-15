SELECT jsonb_build_object(
 'brands',coalesce((SELECT jsonb_agg(b ORDER BY name) FROM brands b),'[]'),
 'companies',coalesce((SELECT jsonb_agg(c ORDER BY name) FROM companies c),'[]'),
 'locations',coalesce((SELECT jsonb_agg(l ORDER BY name) FROM locations l),'[]'),
 'divisions',coalesce((SELECT jsonb_agg(dv ORDER BY name) FROM divisions dv),'[]'),
 'positions',coalesce((SELECT jsonb_agg(p ORDER BY name) FROM positions p),'[]'),
 'zones',coalesce((SELECT jsonb_agg(timezone_name ORDER BY timezone_name) FROM jojo_workspace_dev.workspace_timezones WHERE is_active=1),'[]'),
 'reasons',coalesce((SELECT jsonb_agg(jsonb_build_object('id',id,'name',name) ORDER BY name) FROM reasons),'[]'),
 'closedCount',(SELECT count(*) FROM staff WHERE active AND 'Outlet nonaktif'=ANY(gaps)),
 'dateCount',(SELECT count(*) FROM staff WHERE active AND 'Cek tanggal lahir'=ANY(gaps)),
 'activeCount',(SELECT count(*) FROM staff WHERE active),
 'inactiveCount',(SELECT count(*) FROM staff WHERE NOT active),
 'stages',coalesce((SELECT jsonb_object_agg(stage,n) FROM (
   SELECT a.stage,count(*) n FROM jobs j JOIN jojo_recruitment_dev.applications a ON a.job_id=j.id::bigint
   GROUP BY a.stage) totals),'{}'),
 'staff',coalesce((SELECT jsonb_agg(v ORDER BY v.name,v.id) FROM (
   SELECT * FROM staff WHERE strpos(lower(concat_ws(' ',name,code)),lower(coalesce(d->>'query','')))>0
   AND (coalesce(d->>'brandFilter','')='' OR brand_id::text=d->>'brandFilter')
   AND (coalesce(d->>'locationFilter','')='' OR location_id::text=d->>'locationFilter')
   AND (coalesce(d->>'state','')='' OR active::text=d->>'state')
   AND (coalesce(d->>'gap','')='' OR d->>'gap'=ANY(gaps)
        OR (d->>'gap'='urgent' AND gaps && ARRAY['Outlet nonaktif','Cek tanggal lahir'])
        OR (d->>'gap'='any' AND cardinality(gaps)>0))
   ORDER BY name,id LIMIT 51 OFFSET coalesce((d->>'page')::int,0)*50) v),'[]'),
 'recruitment',EXISTS(SELECT FROM recruiting),
 'canRecruit',EXISTS(SELECT FROM recruiter),
 'jobs',coalesce((SELECT jsonb_agg(j ORDER BY title) FROM jobs j),'[]'),
 'applications',coalesce((SELECT jsonb_agg(v) FROM (
   SELECT a.id::text id,a.full_name name,j.title,a.stage,h.link_state,h.offer_status
   FROM jobs j JOIN jojo_recruitment_dev.applications a ON a.job_id=j.id::bigint
   JOIN jojo_workspace_dev.v_recruitment_handoff h ON h.external_application_id=a.id
   ORDER BY a.id DESC LIMIT 51 OFFSET coalesce((d->>'appPage')::int,0)*50) v),'[]')
)::text AS payload FROM auth CROSS JOIN input
