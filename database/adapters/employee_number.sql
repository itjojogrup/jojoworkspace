-- Sequential employee numbers for the web create flow.
-- Apply once as the schema owner, after testing on an isolated Neon branch.
-- Current deployed Worker sends an internal JW- + 32 hex marker; the trigger
-- replaces that marker on INSERT only. Existing codes and ordinary imports
-- are not rewritten. No Worker deployment is required after this migration.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';
LOCK TABLE jojo_workspace_dev.employees IN SHARE ROW EXCLUSIVE MODE;

-- Require the existing global unique constraint on employee_code.
DO $check$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_catalog.pg_constraint
    WHERE conrelid = 'jojo_workspace_dev.employees'::regclass
      AND contype = 'u'
      AND pg_catalog.pg_get_constraintdef(oid) = 'UNIQUE (employee_code)') THEN
    RAISE EXCEPTION 'employees.employee_code unique constraint is required';
  END IF;
END;
$check$;

CREATE SEQUENCE jojo_workspace_dev.employee_number_seq AS bigint
  MINVALUE 1 START WITH 1 NO CYCLE;

-- Continue from the highest existing EMP number, not the number of records.
-- With no prior EMP number the first allocation is EMP-000001.
SELECT pg_catalog.setval(
  'jojo_workspace_dev.employee_number_seq'::regclass,
  COALESCE((
    SELECT max(substring(employee_code::text FROM 5)::bigint)
    FROM jojo_workspace_dev.employees
    WHERE employee_code::text ~ '^EMP-[0-9]+$'
  ), 0) + 1,
  false
);

CREATE FUNCTION jojo_workspace_dev.assign_employee_number()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $body$
DECLARE
  n bigint;
  candidate text;
BEGIN
  LOOP
    n := pg_catalog.nextval('jojo_workspace_dev.employee_number_seq'::regclass);
    candidate := 'EMP-' || pg_catalog.lpad(n::text,
      greatest(6, pg_catalog.length(n::text)), '0');
    EXIT WHEN NOT EXISTS (
      SELECT 1 FROM jojo_workspace_dev.employees e
      WHERE e.employee_code = candidate
    );
  END LOOP;
  NEW.employee_code := candidate;
  RETURN NEW;
END;
$body$;
REVOKE ALL ON FUNCTION jojo_workspace_dev.assign_employee_number() FROM PUBLIC;
REVOKE ALL ON SEQUENCE jojo_workspace_dev.employee_number_seq FROM PUBLIC;

CREATE TRIGGER assign_auto_employee_number
BEFORE INSERT ON jojo_workspace_dev.employees
FOR EACH ROW
WHEN (NEW.employee_code::text ~ '^JW-[0-9A-F]{32}$')
EXECUTE FUNCTION jojo_workspace_dev.assign_employee_number();

COMMIT;

-- Verify on a Neon test branch using the existing authenticated web create
-- flow, including concurrent inserts and multipart document uploads.
-- Sequence values may have gaps on rollback; do not reset or reuse numbers.
-- Rollback (after assessing any dependencies): remove the trigger first;
-- keep the sequence and existing unique constraint to preserve allocated EMP identities.
