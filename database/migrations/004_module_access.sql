BEGIN;
ALTER TABLE jojo_workspace_dev.organization ADD COLUMN module_revision bigint NOT NULL DEFAULT 0;
CREATE TABLE jojo_workspace_dev.module_session (
 token_hash bytea PRIMARY KEY CHECK (octet_length(token_hash)=32),
 organization_id uuid NOT NULL REFERENCES jojo_workspace_dev.organization,
 actor_id uuid NOT NULL,
 can_manage boolean NOT NULL DEFAULT false,
 expires_at timestamptz NOT NULL
);
CREATE TABLE jojo_workspace_dev.module_audit (
 organization_id uuid NOT NULL REFERENCES jojo_workspace_dev.organization,
 revision bigint NOT NULL,
 actor_id uuid NOT NULL,
 recorded_at timestamptz NOT NULL DEFAULT now(),
 active text[] NOT NULL,
 overtime_mode text NOT NULL,
 PRIMARY KEY(organization_id, revision)
);
COMMIT;
