# JOJO Workspace — portable starter

Generic modular ERP foundation. No company records or production configuration included.

## Local development
Install Node.js 22+, Rust stable and Docker Compose. Copy .env.example to .env and set a strong local-only password. Run docker compose up --build. The web preview is on localhost:3000; native API health is on localhost:8080/health. PostgreSQL is private to the compose network.

For Rust tests: cargo test -p workspace-core.
For frontend: cd apps/workspace && npm install && npm run build.
For Worker: cd backend/api-cloudflare && npx wrangler dev (install Wrangler and worker-build first). Deploy only after security review.

The settings UI is explicitly a local preview, not an authenticated administration console. SQL schema is a starting migration, not a conversion of an existing database. API adapters expose only public health/catalog data; no employee or financial endpoints. Production requires authenticated authorization, scoped persistence, audit, integration adapters and migration verification.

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
