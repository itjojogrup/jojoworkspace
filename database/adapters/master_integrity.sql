-- Optional one-time upgrade for the full JOJO schema, after outlet backfill.
-- Run with ON_ERROR_STOP in an approved maintenance window, never on an empty starter.
BEGIN;
SET LOCAL lock_timeout='5s';
SET LOCAL search_path=pg_catalog,jojo_workspace_dev;
LOCK TABLE jojo_workspace_dev.brands,jojo_workspace_dev.companies,
 jojo_workspace_dev.locations,jojo_workspace_dev.outlet_companies,
 jojo_workspace_dev.employees IN SHARE ROW EXCLUSIVE MODE;

-- Refuse partial or inconsistent assignments. Never infer an employee's employer.
DO $check$
BEGIN
 IF EXISTS (
   SELECT FROM jojo_workspace_dev.locations l
   LEFT JOIN jojo_workspace_dev.outlet_companies m ON m.location_id=l.id
   LEFT JOIN jojo_workspace_dev.companies c ON c.id=m.company_id
   WHERE l.brand_id IS NULL OR c.id IS NULL OR c.brand_id IS DISTINCT FROM l.brand_id
 ) OR EXISTS (
   SELECT FROM jojo_workspace_dev.employees e
   LEFT JOIN jojo_workspace_dev.outlet_companies m ON m.location_id=e.location_id
   LEFT JOIN jojo_workspace_dev.companies c ON c.id=m.company_id
   WHERE c.id IS NULL OR e.company_id IS DISTINCT FROM c.id OR e.brand_id IS DISTINCT FROM c.brand_id
 ) THEN RAISE EXCEPTION 'Resolve incomplete or inconsistent master assignments before upgrade';
 END IF;
END $check$;

ALTER TABLE jojo_workspace_dev.companies ADD CONSTRAINT master_cv_brand UNIQUE(id,brand_id);
ALTER TABLE jojo_workspace_dev.locations ADD CONSTRAINT master_outlet_brand UNIQUE(id,brand_id);
ALTER TABLE jojo_workspace_dev.outlet_companies ADD COLUMN brand_id integer;
UPDATE jojo_workspace_dev.outlet_companies m SET brand_id=l.brand_id
 FROM jojo_workspace_dev.locations l WHERE l.id=m.location_id;
ALTER TABLE jojo_workspace_dev.outlet_companies
 ALTER COLUMN brand_id SET NOT NULL,
 ADD CONSTRAINT master_mapping_outlet FOREIGN KEY(location_id,brand_id)
 REFERENCES jojo_workspace_dev.locations(id,brand_id) ON DELETE RESTRICT,
 ADD CONSTRAINT master_mapping_company FOREIGN KEY(company_id,brand_id)
 REFERENCES jojo_workspace_dev.companies(id,brand_id) ON DELETE RESTRICT,
 ADD CONSTRAINT master_placement UNIQUE(location_id,company_id,brand_id);

-- Existing clients submit two IDs. Both composite FKs validate the derived value.
CREATE FUNCTION jojo_workspace_dev.master_fill_mapping_brand() RETURNS trigger
 LANGUAGE plpgsql SET search_path=pg_catalog AS $body$
BEGIN
 IF NEW.brand_id IS NULL THEN
   SELECT l.brand_id INTO NEW.brand_id FROM jojo_workspace_dev.locations l WHERE l.id=NEW.location_id;
 END IF;
 RETURN NEW;
END $body$;
CREATE TRIGGER master_fill_mapping_brand BEFORE INSERT ON jojo_workspace_dev.outlet_companies
 FOR EACH ROW EXECUTE FUNCTION jojo_workspace_dev.master_fill_mapping_brand();

ALTER TABLE jojo_workspace_dev.employees
 ADD CONSTRAINT master_employee_placement FOREIGN KEY(location_id,company_id,brand_id)
 REFERENCES jojo_workspace_dev.outlet_companies(location_id,company_id,brand_id)
 MATCH FULL ON DELETE RESTRICT;
COMMIT;
