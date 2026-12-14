BEGIN;
SET LOCAL lock_timeout='3s';
CREATE TABLE jojo_workspace_dev.hr_brand (
 brand_id integer PRIMARY KEY REFERENCES jojo_workspace_dev.brands,
 organization_id uuid NOT NULL REFERENCES jojo_workspace_dev.organization
);
CREATE TABLE jojo_workspace_dev.hr_division (
 division_id integer PRIMARY KEY REFERENCES jojo_workspace_dev.divisions,
 organization_id uuid NOT NULL REFERENCES jojo_workspace_dev.organization
);
CREATE TABLE jojo_workspace_dev.hr_recruiter (
 account_id uuid PRIMARY KEY REFERENCES jojo_workspace_dev.users(account_uuid),
 organization_id uuid NOT NULL REFERENCES jojo_workspace_dev.organization,
 recruiter_id bigint UNIQUE NOT NULL REFERENCES jojo_recruitment_dev.recruiters
);
CREATE TABLE jojo_workspace_dev.hr_event (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 organization_id uuid NOT NULL REFERENCES jojo_workspace_dev.organization,
 actor_id uuid NOT NULL REFERENCES jojo_workspace_dev.users(account_uuid),
 action text NOT NULL,
 entity_id bigint NOT NULL,
 reason text,
 previous_placement jsonb,
 new_placement jsonb,
 recorded_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX hr_event_history ON jojo_workspace_dev.hr_event(organization_id,entity_id,id);
COMMIT;
