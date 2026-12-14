# JOJO Workspace development Worker

Use the IT JOJO account for workspace-api-dev. Keep workers.dev and previews
disabled. This Worker has no R2 binding. The native runtime still handles
login, logout and module settings. The directory accepts native session
tokens and uses a single parameterized query against Neon development.

## Build and smoke tests

From this directory, install the wasm32-unknown-unknown Rust target and
wasm-bindgen-cli 0.2.130 matching Cargo.lock. Run `sh build.sh`.
With workerd installed run `workerd serve smoke.capnp`, then in a second
terminal run `node smoke.mjs`. These checks deliberately omit secrets.
The local server listens only on loopback. Never use real tokens for smoke tests.

## Development database

Only provision WORKSPACE_DATABASE_URL as an encrypted Worker secret. Use
a dedicated read-only PostgreSQL login on the development branch with
schema usage and minimum column grants for src/directory.sql. Never use
the database owner. Use the direct host matching NEON_DEV_HOST, database
neondb, TLS and a URL-encoded password. Do not put secrets in wrangler.toml,
Git, shell arguments or frontend variables. The Worker uses Neon SQL over
HTTPS and refuses redirects. Keep this deployment private until tested.

After binding, use a private service binding and a valid test session to
verify successful searches, organization isolation, module-off denial and
revocation. A 503 means unavailable, not a successful database connection.
