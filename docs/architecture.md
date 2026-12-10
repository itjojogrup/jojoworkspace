# Architecture contract

The module registry is shared by native and Cloudflare runtimes. A disabled module must deny writes and normal reads at the service boundary, not just hide navigation. Authorized archival read access is a separate explicit capability. Disabling must never delete historical data. Core identity and permissions remain mandatory. HR and finance are default modules; attendance is not a hard dependency of finance. Manual and import modes must not require a source module. Integrated/hybrid modes require an enabled source; changing a source module must transactionally reject conflicting changes or explicitly transition dependent settings to manual. No silent data loss or automatic overwrites.

Future implementation: authenticated actor context, organization/brand/outlet membership and permission checks; persisted module policy; transactional audit; import staging and validation; idempotent integration events; job guards; data provenance and manual correction reason. Use PostgreSQL constraints and transactional services. Do not rely on UI toggles or environment-only flags for authorization.

Use standard PostgreSQL and S3-compatible interfaces. Keep provider-specific bindings in adapters. Native runtime uses Axum; Worker uses workers-rs. Next.js native server is the baseline; Cloudflare frontend adapter must be selected and tested independently. Docker deployment is development-only until auth, secrets, TLS, backup and monitoring are configured.

No production rollout or existing MySQL conversion has been completed.
