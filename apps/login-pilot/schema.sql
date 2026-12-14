CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA workspace_core;
ALTER TABLE workspace_core.account ADD COLUMN IF NOT EXISTS web_hash text, ADD COLUMN IF NOT EXISTS invite_digest text, ADD COLUMN IF NOT EXISTS invite_until timestamptz;
