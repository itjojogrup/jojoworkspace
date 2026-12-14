-- Disposable database only. Existing fixture tables cause an error.
CREATE SCHEMA IF NOT EXISTS jojo_workspace_dev;
CREATE TABLE jojo_workspace_dev.companies(id integer PRIMARY KEY, brand_id integer, name text);
CREATE TABLE jojo_workspace_dev.brands(id integer PRIMARY KEY, name text);
CREATE TABLE jojo_workspace_dev.positions(id integer PRIMARY KEY, name text);
CREATE TABLE jojo_workspace_dev.locations(id integer PRIMARY KEY, brand_id integer, name text);
CREATE TABLE jojo_workspace_dev.employees(id integer PRIMARY KEY,employee_code text,full_name text,company_id integer,brand_id integer,position_id integer,location_id integer,is_active smallint,nik_encrypted text);
INSERT INTO jojo_workspace_dev.companies VALUES (1,1,'Test A'),(2,1,'Test B');
INSERT INTO jojo_workspace_dev.brands VALUES (1,'Test brand');
INSERT INTO jojo_workspace_dev.positions VALUES (1,'Kasir');
INSERT INTO jojo_workspace_dev.locations VALUES (1,1,'Meranti');
INSERT INTO jojo_workspace_dev.employees SELECT i,'K'||i,'Staff '||i,CASE WHEN i=23 THEN 2 ELSE 1 END,1,1,1,(i<>22)::int,'private' FROM generate_series(1,23) i;
