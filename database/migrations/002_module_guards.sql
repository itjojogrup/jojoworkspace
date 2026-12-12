BEGIN;
CREATE FUNCTION workspace_core.guard_source_setting() RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog,workspace_core AS $$
DECLARE target_enabled boolean; source_enabled boolean;
BEGIN
 PERFORM 1 FROM workspace_core.organization WHERE id=NEW.organization_id FOR UPDATE;
 SELECT enabled INTO target_enabled FROM workspace_core.module_setting WHERE organization_id=NEW.organization_id AND module_code=NEW.target_module;
 IF target_enabled IS DISTINCT FROM true THEN RAISE EXCEPTION 'Target module disabled or missing' USING ERRCODE='23514'; END IF;
 IF NEW.mode IN ('integrated','hybrid') THEN
 SELECT enabled INTO source_enabled FROM workspace_core.module_setting WHERE organization_id=NEW.organization_id AND module_code=NEW.source_module;
 IF source_enabled IS DISTINCT FROM true THEN RAISE EXCEPTION 'Source module disabled or missing' USING ERRCODE='23514'; END IF;
 END IF;
 RETURN NEW;
END $$;

CREATE TRIGGER guard_source_setting BEFORE INSERT OR UPDATE ON workspace_core.source_setting FOR EACH ROW EXECUTE FUNCTION workspace_core.guard_source_setting();

CREATE FUNCTION workspace_core.guard_module_disable() RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog,workspace_core AS $$
BEGIN
 IF NEW.organization_id IS DISTINCT FROM OLD.organization_id OR NEW.module_code IS DISTINCT FROM OLD.module_code THEN RAISE EXCEPTION 'Module identity is immutable' USING ERRCODE='23514'; END IF;
 PERFORM 1 FROM workspace_core.organization WHERE id=NEW.organization_id FOR UPDATE;
 IF OLD.enabled AND NOT NEW.enabled AND EXISTS (SELECT 1 FROM workspace_core.source_setting WHERE organization_id=NEW.organization_id AND source_module=NEW.module_code AND mode IN ('integrated','hybrid')) THEN
 RAISE EXCEPTION 'Switch dependent integrations to manual or import before disabling source' USING ERRCODE='23514';
 END IF;
 NEW.updated_at=now();
 RETURN NEW;
END $$;

CREATE TRIGGER guard_module_disable BEFORE UPDATE ON workspace_core.module_setting FOR EACH ROW EXECUTE FUNCTION workspace_core.guard_module_disable();
COMMIT;
