CREATE TABLE IF NOT EXISTS jojo_workspace_dev.hr_area (
 area_id integer PRIMARY KEY REFERENCES jojo_workspace_dev.areas(id),
 organization_id uuid NOT NULL REFERENCES jojo_workspace_dev.organization(id)
);
REVOKE ALL ON jojo_workspace_dev.hr_area FROM PUBLIC;
