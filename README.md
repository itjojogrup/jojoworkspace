# JOJO Workspace — portable starter

Generic modular ERP foundation. No company records or production configuration included.

## Local development
Install Node.js 22+, Rust stable and Docker Compose. Copy .env.example to .env and set a strong local-only password. Run docker compose up --build. The web preview is on localhost:3000; native API health is on localhost:8080/health. PostgreSQL is private to the compose network.

For Rust tests: cargo test -p workspace-core.
For frontend: cd apps/workspace && npm install && npm run build.
For Worker: cd backend/api-cloudflare && npx wrangler dev (install Wrangler and worker-build first). Deploy only after security review.

The settings UI starts in local preview. The native API also supports scoped module sessions for local development. The Cloudflare adapter remains catalog-only. No employee or financial endpoints are exposed.

See docs/architecture.md.

## Module registry upgrades

Compose runs all numbered SQL migrations in order on a fresh database only.
For existing volumes, back up first. Check for workspace_core.module_setting,
the guard_source_setting and guard_module_disable triggers, and the
initialize_modules trigger. Apply only missing migrations in numeric order
using psql with ON_ERROR_STOP=1 as the schema owner. Stop for inspection
if a migration is partially installed. Do not recreate the volume.

Migration 003 initializes new organizations with HR and Finance enabled.
The inserting role needs SELECT on module_catalog and INSERT on module_setting.
Existing organizations retain explicit settings and missing modules remain
disabled. This does not synchronize the browser preview with PostgreSQL.

Run isolated PostgreSQL tests with Node 22+ in database/tests using
`npm ci && npm test`. PGlite runs the migrations in memory without credentials.

## Local module integration

Apply migration 004 after 003. Use an isolated development database only.
Compose uses a privileged development account and a private network without
TLS. Do not connect this setup to Neon or expose it publicly. Production
still requires identity login, session lifecycle, TLS, least-privilege
database roles, connection pooling and request limits.

For a disposable test organization run this once in a private psql terminal
connected to the local workspace database. It prints a 15-minute edit token.
Use false instead of true for read-only access. Never share or log the token.

```sql
WITH org AS (
 INSERT INTO workspace_core.organization(name) VALUES ('Local demo') RETURNING id
), secret AS MATERIALIZED (
 SELECT replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '') AS token
), issued AS (
 INSERT INTO workspace_core.module_session
 SELECT sha256(convert_to(token,'UTF8')), id, gen_random_uuid(), true,
        now()+interval '15 minutes' FROM org CROSS JOIN secret RETURNING actor_id
)
SELECT token FROM secret CROSS JOIN issued;
```

Enter the token at localhost:3000. The browser keeps it in memory until
reload or exit. Exit clears the local session only. For early revocation
delete the corresponding module_session row. GET and PUT /api/modules proxy
to native /modules. Writes use the revision returned by GET. All writers must
use this API for conflict detection and audit. If Finance is inactive,
reactivate it before disconnecting its existing attendance integration.

For the HTTP integration test use disposable local PostgreSQL with migrations
001–004 applied, workspace user/database, port 55433 (or TEST_PORT), and
POSTGRES_PASSWORD. Start the native API with MODULE_DB_HOST=127.0.0.1,
MODULE_DB_PORT matching TEST_PORT and MODULE_DB_PASSWORD matching the DB
password. Start Next on port 3000. In database/tests run npm ci and
node integration.mjs. The test creates fixture organizations and audit rows.
