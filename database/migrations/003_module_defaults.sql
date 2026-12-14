BEGIN;
-- Serialize backfill with creation of organizations during upgrades.
LOCK TABLE jojo_workspace_dev.organization IN SHARE ROW EXCLUSIVE MODE;

CREATE FUNCTION jojo_workspace_dev.initialize_modules() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog AS $$
BEGIN
 INSERT INTO jojo_workspace_dev.module_setting (organization_id, module_code, enabled)
 SELECT NEW.id, code, code IN ('hr', 'finance')
 FROM jojo_workspace_dev.module_catalog
 ON CONFLICT (organization_id, module_code) DO NOTHING;
 RETURN NEW;
END $$;

CREATE TRIGGER initialize_modules AFTER INSERT ON jojo_workspace_dev.organization
FOR EACH ROW EXECUTE FUNCTION jojo_workspace_dev.initialize_modules();

-- Existing organizations may intentionally omit a module. Preserve their
-- effective policy (missing means disabled) and all explicit choices.
INSERT INTO jojo_workspace_dev.module_setting (organization_id, module_code, enabled)
SELECT o.id, c.code, false
FROM jojo_workspace_dev.organization o CROSS JOIN jojo_workspace_dev.module_catalog c
ON CONFLICT (organization_id, module_code) DO NOTHING;
COMMIT;
