CREATE TABLE IF NOT EXISTS jojo_workspace_dev.workspace_role_blocks (
 organization_id uuid NOT NULL REFERENCES jojo_workspace_dev.organization(id),
 role_code text NOT NULL CHECK (role_code IN ('hr','operations_manager','area_manager','outlet_supervisor','finance','payroll','recruiter','training','auditor','it_admin','staff')),
 permission text NOT NULL CHECK (permission IN ('submit','review','employees','master','recruit')),
 PRIMARY KEY(organization_id,role_code,permission)
);
REVOKE ALL ON jojo_workspace_dev.workspace_role_blocks FROM PUBLIC;
