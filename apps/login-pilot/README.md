# HR login pilot

This isolated Cloudflare Worker offers a temporary read-only preview. It has
no native account privileges. It accepts a high-entropy access code until
21 December 2026 23:59 WIB. The signed HttpOnly cookie lasts 30 minutes.
Logout clears this browser cookie. Rotate SESSION_KEY to revoke all sessions.

The API service binding reads only the Rust catalog. The pilot displays
clearly labelled synthetic fixtures if the optional dedicated read-only
PILOT_DATABASE_URL is unavailable. Do not connect this pilot to real HR data.
The isolated pilot schema on the production branch jojo_login_pilot and restricted jojo_pilot_reader
role must exist before applying pilot.sql once.

Configure SESSION_KEY with 32 random bytes encoded as hex. LOGIN_DIGEST is
the SHA-256 hex digest of the lowercase pilot email, a vertical bar and a
random 144-bit or longer access code. Store both as Worker secrets. Do not
use human passwords, commit credentials or reuse production secrets.

Run node test.mjs for form, cookie, escaping and origin checks.
