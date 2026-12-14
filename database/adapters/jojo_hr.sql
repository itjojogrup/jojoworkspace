CREATE TABLE jojo_workspace_dev.hr_company (
 company_id integer PRIMARY KEY REFERENCES jojo_workspace_dev.companies(id),
 organization_id uuid NOT NULL REFERENCES jojo_workspace_dev.organization(id)
);
CREATE INDEX hr_company_org ON jojo_workspace_dev.hr_company(organization_id);
CREATE VIEW jojo_workspace_dev.hr_directory AS
 SELECT m.organization_id,e.id,e.employee_code::text AS code,e.full_name::text AS name,
 c.name::text AS company,b.name::text AS brand,p.name::text AS position_name,
 l.name::text AS location, e.is_active=1 AS active
 FROM jojo_workspace_dev.hr_company m
 JOIN jojo_workspace_dev.companies c ON c.id=m.company_id
 JOIN jojo_workspace_dev.employees e ON e.company_id=c.id AND e.brand_id=c.brand_id
 JOIN jojo_workspace_dev.brands b ON b.id=e.brand_id
 LEFT JOIN jojo_workspace_dev.positions p ON p.id=e.position_id
 LEFT JOIN jojo_workspace_dev.locations l ON l.id=e.location_id AND l.brand_id=e.brand_id;
