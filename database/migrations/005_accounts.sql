BEGIN;
CREATE TABLE workspace_core.account (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 organization_id uuid NOT NULL REFERENCES workspace_core.organization,
 email text NOT NULL UNIQUE CHECK (email=lower(trim(email)) AND length(email) BETWEEN 3 AND 254),
 password_hash text NOT NULL CHECK(password_hash LIKE '$argon2id$%'),
 role_code text NOT NULL CHECK(role_code IN ('owner','hr','operations_manager','area_manager','outlet_supervisor')),
 enabled boolean NOT NULL DEFAULT true,
 failed integer NOT NULL DEFAULT 0,
 locked_until timestamptz
);
CREATE TABLE workspace_core.account_session (
 token_hash bytea PRIMARY KEY CHECK(octet_length(token_hash)=32),
 account_id uuid NOT NULL REFERENCES workspace_core.account ON DELETE CASCADE,
 expires_at timestamptz NOT NULL
);
CREATE INDEX account_session_actor ON workspace_core.account_session(account_id);
CREATE FUNCTION workspace_core.invalidate_sessions() RETURNS trigger
LANGUAGE plpgsql SET search_path=pg_catalog AS $$
BEGIN
 DELETE FROM workspace_core.account_session WHERE account_id=OLD.id;
 RETURN NEW;
END $$;
CREATE TRIGGER revoke_account_sessions AFTER UPDATE OF organization_id, password_hash, enabled, role_code, email
 ON workspace_core.account FOR EACH ROW EXECUTE FUNCTION workspace_core.invalidate_sessions();
COMMIT;
