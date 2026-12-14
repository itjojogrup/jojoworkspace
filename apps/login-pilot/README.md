# HR login pilot

This isolated Cloudflare Worker offers a temporary interactive preview with read-only database access. It has
no native account privileges. It accepts a high-entropy access code until
21 December 2026 23:59 WIB. The signed HttpOnly cookie lasts 30 minutes.
Logout clears this browser cookie. Rotate SESSION_KEY to revoke all sessions.

The pilot displays
clearly labelled synthetic fixtures if the optional dedicated read-only
PILOT_DATABASE_URL is unavailable. Do not connect this pilot to real HR data.
The isolated pilot schema on the production branch jojo_login_pilot and restricted jojo_pilot_reader
role must exist before applying pilot.sql once.

Configure SESSION_KEY with 32 random bytes encoded as hex. LOGIN_DIGEST is
the SHA-256 hex digest of the lowercase pilot email, a vertical bar and a
random 144-bit or longer access code. Store both as Worker secrets. Do not
use human passwords, commit credentials or reuse production secrets.

Run npm ci and npm test for form, cookie, escaping and origin checks.

Run npm run build before uploading worker.mjs and assets.mjs together.
The build packages the shared Admin component and workspace stylesheet.
The root path opens HR and /recruitment opens the candidate board.
All business edits use in-memory simulation and reset on reload. Never enter real
employee or applicant information in this preview.

Administration toggles the eight modules. Only this non-sensitive selection
persists in localStorage across reloads. The role switch simulates a second
reviewer inside the work boards and never issues a native account session.

An optional PERSONAL_PILOT_DIGEST holds a separate email/code digest using
the same encoding as LOGIN_DIGEST. Both grant only simulation access and
share the pilot expiry date. Do not reuse any internal password here.
