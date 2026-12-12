BEGIN;
-- Serialize backfill with creation of organizations during upgrades.
LOCK TABLE workspace_core.organization IN SHARE ROW EXCLUSIVE MODE;

CREATE FUNCTION workspace_core.initialize_modules() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog AS $$
BEGIN
 INSERT INTO workspace_core.module_setting (organization_id, module_code, enabled)
 SELECT NEW.id, code, code IN ('hr', 'finance')
 FROM workspace_core.module_catalog
 ON CONFLICT (organization_id, module_code) DO NOTHING;
 RETURN NEW;
END $$;

CREATE TRIGGER initialize_modules AFTER INSERT ON workspace_core.organization
FOR EACH ROW EXECUTE FUNCTION workspace_core.initialize_modules();

-- Existing organizations may intentionally omit a module. Preserve their
-- effective policy (missing means disabled) and all explicit choices.
INSERT INTO workspace_core.module_setting (organization_id, module_code, enabled)
SELECT o.id, c.code, false
FROM workspace_core.organization o CROSS JOIN workspace_core.module_catalog c
ON CONFLICT (organization_id, module_code) DO NOTHING;
COMMIT;
