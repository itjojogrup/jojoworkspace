# JOJO Workspace — portable starter

Generic modular ERP foundation. No company records or production configuration included.

## Local development
Install Node.js 22+, Rust stable and Docker Compose. Copy .env.example to .env and set a strong local-only password. Run docker compose up --build. The web preview is on localhost:3000; native API health is on localhost:8080/health. PostgreSQL is private to the compose network.

For Rust tests: cargo test -p workspace-core.
For frontend: cd apps/workspace && npm install && npm run build.
For Worker: cd backend/api-cloudflare && npx wrangler dev (install Wrangler and worker-build first). Deploy only after security review.

The settings UI is explicitly a local preview, not an authenticated administration console. SQL schema is a starting migration, not a conversion of an existing database. API adapters expose only public health/catalog data; no employee or financial endpoints. Production requires authenticated authorization, scoped persistence, audit, integration adapters and migration verification.

See docs/architecture.md.
