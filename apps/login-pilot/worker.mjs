const enc = new TextEncoder();
const hex = (buf) =>
  Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join(
    "",
  );
const digest = async (str) =>
  hex(await crypto.subtle.digest("SHA-256", enc.encode(str)));
const equal = (a, b) => {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
};
async function sign(env, str) {
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(env.SESSION_KEY),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return hex(await crypto.subtle.sign("HMAC", key, enc.encode(str)));
}
const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
function page(body, status = 200, headers = {}) {
  return new Response(
    `<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>JOJO Workspace · Uji HR</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f4f6fa;color:#15253b;font:16px/1.5 system-ui,sans-serif}main{max-width:970px;margin:auto;padding:5vh 5vw}header,.row{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}header{margin-bottom:6vh}strong{font-size:21px;letter-spacing:-1px}strong b{color:#d52439;font-weight:950}small{font-size:12px;color:#56687b;font-weight:600}article{background:white;border:1px solid #dfe5ef;border-radius:20px;padding:clamp(20px,4vw,36px);box-shadow:0 12px 34px #162e5408;margin:18px auto}.login{max-width:440px}h1,h2{line-height:1.15;letter-spacing:-.04em;margin:8px 0 16px}p{color:#526176;margin:8px 0 20px}label{display:block;font-size:14px;font-weight:650;margin:16px 0 6px}button,input{width:100%;border-radius:10px;padding:13px 15px;font:inherit;border:1px solid #cbd4df}button{cursor:pointer;color:white;background:#c91e35;font-weight:650;border:0;margin:22px 0 12px}.row button{margin:0;padding:10px 16px;background:#193451}input:focus{outline:3px solid #bfd6ff}section{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px}section div{background:#eff3f8;border-radius:12px;padding:14px}section b{display:block;font-size:23px}.person{padding:14px 0;border-top:1px solid #e3e9ef}.person small{display:block}em{color:#07734f;background:#e6f8ed;padding:6px 12px;font:600 13px system-ui;border-radius:20px}footer{text-align:center;margin-top:26px;color:#607085;font-size:13px}[role=alert]{color:#b91c32}
</style><main><header><strong><b>JOJO</b> Workspace</strong><small>LINGKUNGAN UJI • HR</small></header>${body}<footer>Data simulasi · Akses hanya baca · Sesi 30 menit</footer></main></html>`,
    {
      status,
      headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "private, no-store",
        "content-security-policy":
          "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
        "referrer-policy": "same-origin",
        "x-content-type-options": "nosniff",
        ...headers,
      },
    },
  );
}
function login(error = "") {
  return page(
    `<article class="login"><small>AKUN UJI</small><h1>Masuk ke Workspace</h1><p>Gunakan email dan kode akses uji untuk membuka direktori HR.</p>${error ? '<p role="alert">' + error + "</p>" : ""}<form action="/login" method="post"><label for="email">Email</label><input id="email" type="email" name="email" autocomplete="username" required><label for="code">Kode akses uji</label><input id="code" type="password" name="code" autocomplete="current-password" required maxlength="80"><button>Masuk</button></form><small>Gunakan kode uji yang diberikan. Jangan masukkan kata sandi kantor.</small></article>`,
    error ? 401 : 200,
  );
}
async function dashboard(env) {
  const [employees, modules] = await Promise.allSettled([
    (async () => {
      if (!env.PILOT_DATABASE_URL || /redacted/i.test(env.PILOT_DATABASE_URL))
        throw Error();
      const res = await fetch(
        "https://api.c-5.ap-southeast-1.aws.neon.tech/sql",
        {
          method: "POST",
          redirect: "manual",
          headers: {
            "Neon-Connection-String": env.PILOT_DATABASE_URL,
            "Content-Type": "application/json",
            "Neon-Array-Mode": "false",
          },
          body: JSON.stringify({
            query:
              "SELECT code,name,job,location FROM jojo_login_pilot.directory ORDER BY code LIMIT 20",
            params: [],
          }),
          signal: AbortSignal.timeout(7000),
        },
      );
      if (!res.ok) throw Error();
      const { rows } = await res.json();
      if (!Array.isArray(rows)) throw Error();
      return rows;
    })(),
    env.API.fetch("https://private/catalog/defaults").then((r) => r.json()),
  ]);
  const rows = employees.value ?? [
    {
      code: "UJI-001",
      name: "Ayu Contoh",
      job: "Supervisor",
      location: "Outlet Uji A",
    },
    {
      code: "UJI-002",
      name: "Bima Contoh",
      job: "Kasir",
      location: "Outlet Uji A",
    },
    {
      code: "UJI-003",
      name: "Citra Contoh",
      job: "Staf Outlet",
      location: "Outlet Uji B",
    },
  ];
  return page(
    `<div class="row"><h1>Ringkasan HR</h1><form action="/logout" method="post"><button>Keluar</button></form></div><p>Kamu masuk sebagai HR Uji. Semua data di sini fiktif.</p><section><div><small>Sesi</small><b>Aktif</b></div><div><small>Modul terdaftar</small><b>${modules.value?.length ?? "—"}</b></div><div><small>Karyawan uji</small><b>${rows?.length ?? "—"}</b></div></section><article><div class="row"><h2>Direktori karyawan</h2>${employees.value ? "<em>Neon production · Data uji</em>" : "<small>Simulasi lokal • Neon belum terhubung</small>"}</div>${rows.map((e) => `<div class="person row"><div><b>${esc(e.name)}</b><small>${esc(e.code)} · ${esc(e.job)}</small></div><span>${esc(e.location)}</span></div>`).join("")}</article>`,
  );
}
function redirect(value, age) {
  return new Response(null, {
    status: 303,
    headers: {
      location: "/",
      "cache-control": "no-store",
      "set-cookie":
        "__Host-jojo=" +
        value +
        "; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=" +
        age,
    },
  });
}
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.protocol !== "https:")
      return Response.redirect("https://" + url.host + "/", 301);
    if (!env.LOGIN_DIGEST || !env.SESSION_KEY)
      return page("Konfigurasi belum lengkap.", 503);
    if (Date.now() >= Date.parse("2026-12-21T17:00:00Z"))
      return page("Masa uji berakhir.", 410);
    if (req.method === "POST") {
      if (req.headers.get("origin") !== url.origin)
        return page('Permintaan ditolak. <a href="/">Buka ulang halaman login</a> dan coba lagi.', 403);
      if (url.pathname === "/logout") return redirect("", 0);
      if (
        url.pathname !== "/login" ||
        !req.headers
          .get("content-type")
          ?.startsWith("application/x-www-form-urlencoded") ||
        Number(req.headers.get("content-length") || 9999) > 1024
      )
        return page("Permintaan tidak valid.", 400);
      const form = new URLSearchParams(await req.text());
      const d = await digest(
        (form.get("email") || "").trim().toLowerCase() +
          "|" +
          (form.get("code") || "").trim(),
      );
      if (!equal(d, env.LOGIN_DIGEST))
        return login("Email atau kode akses tidak sesuai.");
      const session = Date.now() + 1800000 + "." + crypto.randomUUID();
      return redirect(session + "." + (await sign(env, session)), 1800);
    }
    if (req.method !== "GET" || url.pathname !== "/")
      return page("Halaman tidak ditemukan.", 404);
    const m = req.headers
      .get("cookie")
      ?.match(
        /(?:^|; *)__Host-jojo=(\d{13}\.[a-f0-9-]{36})\.([0-9a-f]{64})(?:;|$)/,
      );
    if (
      !m ||
      Number(m[1].slice(0, 13)) <= Date.now() ||
      !equal(await sign(env, m[1]), m[2])
    )
      return login();
    return dashboard(env);
  },
};
