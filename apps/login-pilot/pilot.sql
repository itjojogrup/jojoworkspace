CREATE TABLE jojo_login_pilot.directory (
 code text PRIMARY KEY, name text NOT NULL, job text NOT NULL, location text NOT NULL
);
INSERT INTO jojo_login_pilot.directory VALUES
 ('UJI-001','Ayu Contoh','Supervisor','Outlet Uji A'),
 ('UJI-002','Bima Contoh','Kasir','Outlet Uji A'),
 ('UJI-003','Citra Contoh','Staf Outlet','Outlet Uji B');
GRANT SELECT ON jojo_login_pilot.directory TO jojo_pilot_reader;
