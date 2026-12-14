# JOJO Workspace — portable starter

Generic modular ERP foundation. No company records or production configuration included.

## Local development
Install Node.js 22+, Rust stable and Docker Compose. Copy .env.example to .env and set a strong local-only password. Run docker compose up --build. The web preview is on localhost:3000; native API health is on localhost:8080/health. PostgreSQL is private to the compose network.

For Rust tests: cargo test -p workspace-core.
For frontend: cd apps/workspace && npm install && npm run build.
For Worker development see backend/api-cloudflare/README.md.

The settings UI starts in local preview. The native API also supports scoped module sessions for local development. The Cloudflare adapter supports health, catalog and directory search with an existing session. The native employee directory requires the optional HR adapter. Financial endpoints remain unavailable.

See docs/architecture.md.

## Module registry upgrades

Compose runs all numbered SQL migrations in order on a fresh database only.
For existing volumes, back up first. Check for jojo_workspace_dev.module_setting,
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

## Account access and development databases

Apply 004 and 005 in order after 003. The native API ignores legacy
module_session tokens. Use an isolated development DB. Compose uses a
privileged local database account on a private network. Keep ports on loopback.

For Neon set WORKSPACE_DATABASE_URL in the server secret environment to the
development PostgreSQL URL with sslmode=require. The Rust connector requires
TLS and validates the certificate and hostname. Use a dedicated runtime
role with limited grants. Never place this URL in frontend variables.
Without this URL the API uses MODULE_DB_HOST (db), MODULE_DB_PORT (5432),
MODULE_DB_PASSWORD and the workspace user and database for local testing.

Create accounts from a trusted terminal with the same database configuration
and a provisioning role. Select the organization UUID from jojo_workspace_dev.organization.
For an empty local database create a test organization first.

```sql
INSERT INTO jojo_workspace_dev.organization(name) VALUES ('Local demo') RETURNING id;
```

In Bash, set ORG_ID and EMAIL first. Use a unique email per account.
The CLI only inserts new accounts. Existing accounts are never promoted.

```bash
read -rs -p 'New password (12–512 bytes) ' account_password
printf '%s\n' "$account_password" | cargo run -q -p workspace-api-native --bin create-account -- "$ORG_ID" "$EMAIL" owner
unset account_password
```

Only owner can edit module settings. The hr, operations_manager, area_manager
and outlet_supervisor roles can read them. These edit rights cover module settings
only. Log in at localhost:3000. Preview changes never upload automatically.
Five failed sign-ins lock the account for 15 minutes. Sessions last 30 minutes.
Use Keluar to revoke the session. Refresh drops the browser token only.
Role, password, email, organization or enabled changes revoke existing sessions.

To test, use a disposable local PostgreSQL database on port 55433 (or TEST_PORT)
with migrations 001–005, workspace user/database and POSTGRES_PASSWORD.
Build with cargo build -p workspace-api-native. Run workspace-api-native with
matching local configuration and Next on 3000. From repo root run
npm ci --prefix database/tests and node database/tests/integration.mjs.
The test creates fixture accounts, organizations and audit records.

Production rollout still requires access policy review, HTTPS, operational
rate limits, backup and recovery, and dedicated database credentials.

## Employee directory

After migrations 001–005 and the existing jojo_workspace_dev schema, install
database/adapters/jojo_hr.sql once in a transaction. This optional adapter
creates jojo_workspace_dev.hr_company and hr_directory. Grant the API role
SELECT on these two objects. Map each verified company ID to its organization
UUID in hr_company using a trusted provisioning role. A company may belong
to only one organization. Unmapped companies and mismatched brands are excluded.

With HR enabled, owner and hr accounts can open Lihat karyawan. POST
/api/employees forwards searches to /employees/search. The request accepts
query, active (true, false or null), and zero-based page. Results contain
up to 20 rows of work information. The endpoint is read-only.

For the integration suite use a fresh disposable local database with only
the core migrations. Run TEST_HR=1 node database/tests/integration.mjs
from the repo root with both services running. This creates a synthetic
HR schema and refuses to overwrite an existing one.

## Recruitment to HR reconciliation

In a database with both JOJO schemas, apply database/adapters/jojo_recruitment.sql
once after the imported tables and their original constraints. Do not run it
on a core-only installation. The migration validates all external application
IDs and fails atomically if any are missing. Existing time zone entries are preserved.

Use jojo_workspace_dev.recruitment_employee_links.external_application_id
for jojo_recruitment_dev.applications. The employees.application_id column
belongs exclusively to jojo_workspace_dev.applications. IDs from the two
application tables are independent.

The internal view jojo_workspace_dev.v_recruitment_handoff reports linkage
and placement separately from approval. LINKED does not authorize hiring.
Keep the view private and enforce role, module, organization and outlet scope
in the application before exposing results. The view contains no CV, contact,
salary or bank fields. Run database/tests/recruitment-handoff.sql with an
authorized test role to exercise synthetic records in a rolled-back block.

## Private HR administration

Apply database/adapters/hr_admin.sql once after core migrations and both
JOJO adapters. The internal Worker uses the restricted web_call function.
Enable hr for the organization and sign in as owner or hr. Open Human Resources or Recruitment in the sidebar.
An owner can create master records including exit reasons. For imported
records map the intended brands, companies and divisions to the organization
in jojo_workspace_dev.hr_brand, hr_company and hr_division before use.
Only exit reasons created through this workflow appear in the form.

Employee transfers require a reason. Reload before retrying a stale edit.
Deactivation keeps the employee record. Each successful write adds an
hr_event in the same SQL statement. For recruitment, enable recruitment
and map the account to an active recruiter in hr_recruiter. This screen
creates draft vacancies and tracks application stages through Offering
or rejection. Publishing, contract approval and hiring remain separate.

Run node database/tests/admin.mjs from the repository root after building
the native API and create-account in debug mode and installing test dependencies.
Use a fresh disposable local PostgreSQL database named workspace with role
workspace on 127.0.0.1 port 55433, both imported schemas and the migrations
and adapters above. Start the native API on 8080 against that same database
and Next on 3000. Set POSTGRES_PASSWORD to the local database password.
The test leaves synthetic organizations, accounts and business records behind.

## Integrated workspace

Apply migration 006 after 005 for the work boards. See
[the module map](docs/modules.md) for current boundaries and acceptance checks.
The Worker shares accounts, module settings and business data with the authenticated workspace. See [web activation](apps/login-pilot/README.md).
