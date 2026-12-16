-- Apply after administration-schema.sql on the full Workspace database.
INSERT INTO jojo_workspace_dev.roles(code,name,is_system)
VALUES ('finance','Finance',1),
('payroll','Payroll',1),
('recruiter','Recruiter',1),
('training','Training',1),
('auditor','Auditor',1),
('it_admin','IT Administrator',1),
('staff','Staff/Karyawan',1)
ON CONFLICT (code) DO NOTHING;
ALTER TABLE jojo_workspace_dev.workspace_role_blocks
 DROP CONSTRAINT IF EXISTS workspace_role_blocks_role_code_check,
 ADD CONSTRAINT workspace_role_blocks_role_code_check CHECK(role_code IN ('hr','operations_manager','area_manager','outlet_supervisor','finance','payroll','recruiter','training','auditor','it_admin','staff'));
