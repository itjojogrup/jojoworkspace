BEGIN;
CREATE SCHEMA IF NOT EXISTS jojo_workspace_dev;
CREATE TABLE jojo_workspace_dev.organization (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 name text NOT NULL CHECK (length(trim(name)) > 0)
);
CREATE TABLE jojo_workspace_dev.module_catalog (
 code text PRIMARY KEY,
 label text NOT NULL
);
INSERT INTO jojo_workspace_dev.module_catalog VALUES
 ('hr','HR'),('finance','Finance'),('attendance','Attendance'),('operations','Operations'),
 ('performance','Performance'),('training','Training'),('recruitment','Recruitment'),('self_service','Self-Service');
CREATE TABLE jojo_workspace_dev.module_setting (
 organization_id uuid NOT NULL REFERENCES jojo_workspace_dev.organization(id),
 module_code text NOT NULL REFERENCES jojo_workspace_dev.module_catalog(code),
 enabled boolean NOT NULL DEFAULT false,
 updated_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY (organization_id,module_code)
);
CREATE TABLE jojo_workspace_dev.source_setting (
 organization_id uuid NOT NULL,
 target_module text NOT NULL,
 data_key text NOT NULL CHECK (length(trim(data_key)) > 0),
 mode text NOT NULL CHECK (mode IN ('manual','import','integrated','hybrid')),
 source_module text,
 PRIMARY KEY (organization_id,target_module,data_key),
 FOREIGN KEY (organization_id,target_module) REFERENCES jojo_workspace_dev.module_setting,
 FOREIGN KEY (organization_id,source_module) REFERENCES jojo_workspace_dev.module_setting,
 CHECK ((mode IN ('manual','import') AND source_module IS NULL) OR
 (mode IN ('integrated','hybrid') AND source_module IS NOT NULL AND source_module <> target_module))
);
REVOKE ALL ON SCHEMA jojo_workspace_dev FROM PUBLIC;
COMMIT;
