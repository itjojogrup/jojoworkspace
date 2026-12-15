# JOJO Workspace on Cloudflare

The existing hostname now serves the internal application. The old pilot
cookie, access codes and in-memory fixtures are not accepted. Activation
and sign-in use jojo_workspace_dev.users and account_session. The Worker web
password verifier uses bcrypt over a server-side HMAC in password_hash.
The native Argon2 verifier remains independent. Web activation does not set
a native password. Disable the account to revoke access across both runtimes.

Use a dedicated LOGIN role jojo_web with no table grants. Apply schema.sql
in a database with the core migrations and JOJO adapters. pgcrypto must
be installed in jojo_workspace_dev. In the same transaction as the generated
function, revoke public execution and grant only schema usage and execution
of jojo_workspace_dev.web_call(text,text) to jojo_web. Run node gateway.mjs
to generate this function from the Rust SQL fragments. Rebuild it after
any changes to those fragments. Keep WEB_DATABASE_URL and WEB_PEPPER in
Worker secrets. Rotating WEB_PEPPER requires resetting web credentials.

For enrollment, provision a user with is_active=0, password_hash set to !pending, a mapped role and organization. Store the SHA-256 hex digest
of a random one-time code with at least 192 bits of entropy in invite_digest
and set invite_until. Deliver the code only to the verified account email.
Activation consumes the invitation and issues a 30-minute server session.
No public sign-up is available.

Run npm ci and npm test. Deploy worker.mjs and generated assets.mjs together.
GET /health checks the database function. Use /activate for enrollment,
then / or /recruitment. Administration writes organization-wide settings.

The Cloudflare employee editor uses EMPLOYEE_KEY_V1 (32 random bytes encoded
as hex, stored as a Worker secret). Keep this key stable. Replacing it without
migrating existing values breaks encrypted records and duplicate NIK checks.
NIK, NPWP and bank numbers are write-only in the UI. The profile request
requires an active HR session and a matching employee revision. Only owners
can submit sealed values, family details and bank names. Run database/tests/web.sql
as the schema owner to exercise the gateway with rolled-back fixtures.

The employee source selector lists up to 100 eligible recruitment transfers.
A transfer requires a scoped recruiter, an accepted offer, clean CV, Hired
stage, verified pending transfer and no blocking approval. The employee,
link and transfer state change commit together. Do not write an external ID
to employees.application_id. That foreign key belongs to local applications.

Document controls remain hidden until DOC_SECRET is configured. The optional
storage.mjs Worker requires a private DOCS R2 binding and a shared random
DOC_SECRET. Set the application secret last. Use a 5 MiB limit per document.
The gateway accepts only signed requests within 60 seconds under workspace/v1.
The application validates file signatures and downloads as attachments.
There is no malware scanner. Replaced objects are retained pending a retention
policy. Reconcile unreferenced objects after uncertain network outcomes.

Owner-only Drive references from HR are independent of R2 uploads. The document
route checks session, organization, HR and Owner access before redirecting to
the exact supported Google Drive URL. No Drive permissions are changed.
Preserve EMPLOYEE_KEY_V2 for bank numbers imported from HR. The v2 format
uses hex IV and ciphertext with the AES-GCM tag appended, separated by dots.
The 32-byte AES key is HMAC-SHA256 of employee/aes/v2 keyed with the UTF-8
secret, with bank_account as additional authenticated data. Existing v1
values and legacy ciphertext are unchanged.
