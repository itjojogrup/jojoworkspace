BEGIN;
CREATE TABLE workspace_core.work_item (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 organization_id uuid NOT NULL,
 module_code text NOT NULL,
 kind text NOT NULL,
 title text NOT NULL CHECK(length(trim(title)) BETWEEN 1 AND 120),
 scope text NOT NULL CHECK(length(trim(scope)) BETWEEN 1 AND 100),
 due date NOT NULL,
 note text NOT NULL DEFAULT '' CHECK(length(note)<=500),
 target numeric(16,2) CHECK(target>0),
 actual numeric(16,2) CHECK(actual>=0),
 author uuid NOT NULL REFERENCES workspace_core.account,
 state text NOT NULL DEFAULT 'draft' CHECK(state IN ('draft','review','approved','done')),
 revision integer NOT NULL DEFAULT 1,
 updated_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(organization_id,module_code) REFERENCES workspace_core.module_setting,
 CHECK ((module_code,kind) IN (
 ('operations','plan'),('operations','report'),('operations','correction'),
 ('performance','evaluation'),('performance','followup'),
 ('training','course'),('training','assessment'),
 ('attendance','shift'),('attendance','adjustment'),
 ('finance','period'),('finance','verification'),
 ('self_service','leave'),('self_service','letter'),('hr','contract'),('hr','document'))),
 CHECK (kind NOT IN ('report','evaluation') OR (target IS NOT NULL AND actual IS NOT NULL))
);
CREATE INDEX work_module_recent ON workspace_core.work_item(organization_id,module_code,updated_at DESC,id);
CREATE TABLE workspace_core.work_event (
 item_id uuid NOT NULL REFERENCES workspace_core.work_item,
 revision integer NOT NULL,
 actor uuid NOT NULL REFERENCES workspace_core.account,
 state text NOT NULL,
 recorded_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(item_id,revision)
);
REVOKE ALL ON workspace_core.work_item,workspace_core.work_event FROM PUBLIC;
COMMIT;
