import { css, js } from "./assets.mjs";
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
<style>${css} .notice{background:#fff1f2;color:#981720;padding:10px 14px;border-radius:9px;margin-bottom:24px}</style><body>${body}</body></html>`,
    {
      status,
      headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "private, no-store",
        "content-security-policy":
          "default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
        "referrer-policy": "same-origin",
        "x-content-type-options": "nosniff",
        ...headers,
      },
    },
  );
}
function login(error = "", recruitment = false) {
  return page(
    `<main class="signin"><div class="welcome"><div class="spark" aria-hidden="true"></div><div><h1>Halo,<br/>Tim JOJO! <span>👋</span></h1><p>Kelola karyawan, rekrutmen, dan operasional dalam satu ruang kerja.</p></div><small>© 2026 JOJO Group</small></div>
<div class="entry"><div class="wordmark">JOJO Workspace</div>
<div class="credentials"><h2>Selamat datang!</h2><p>Masuk ke Workspace untuk mencoba ${recruitment ? "Recruitment" : "Human Resources"}. Gunakan kode uji, bukan kata sandi kantor.</p>
${error ? '<div role="alert">' + esc(error) + "</div>" : ""}
<form id="login" action="/login" method="post"><input type="hidden" name="view" value="${recruitment ? "recruitment" : "hr"}">
<input type="email" name="email" placeholder="Email uji" aria-label="Email uji" autocomplete="username" required>
<input type="password" placeholder="Kode akses uji" aria-label="Kode akses uji" name="code" autocomplete="current-password" required maxlength="80">
<button>Masuk</button></form>
<a href="${recruitment ? "/" : "/recruitment"}">Buka ${recruitment ? "Human Resources" : "Recruitment"}</a>
<details><summary>Butuh kode akses?</summary>Hubungi administrator JOJO untuk mendapatkan email dan kode uji. Sesi berlaku 30 menit.</details></div></div></main>`,
    error ? 401 : 200,
  );
}
async function dashboard(env) {
  const [employees] = await Promise.allSettled([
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
    `<div id="preview" data-rows="${esc(JSON.stringify(rows))}" data-source="${employees.value ? "Direktori uji Neon" : "Direktori contoh lokal"}"></div><noscript>Aktifkan JavaScript untuk membuka simulasi.</noscript><script src="/app.js"></script>`,
  );
}
function redirect(value, age, recruitment = false) {
  return new Response(null, {
    status: 303,
    headers: {
      location: recruitment ? "/recruitment" : "/",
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
    if ((!env.LOGIN_DIGEST && !env.PERSONAL_PILOT_DIGEST) || !env.SESSION_KEY)
      return page("Konfigurasi belum lengkap.", 503);
    if (Date.now() >= Date.parse("2026-12-21T17:00:00Z"))
      return page("Masa uji berakhir.", 410);
    if (req.method === "POST") {
      if (req.headers.get("origin") !== url.origin)
        return page(
          'Permintaan ditolak. <a href="/">Buka ulang halaman login</a> dan coba lagi.',
          403,
        );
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
      const recruitment = form.get("view") === "recruitment";
      const d = await digest(
        (form.get("email") || "").trim().toLowerCase() +
          "|" +
          (form.get("code") || "").trim(),
      );
      const shared = equal(d, env.LOGIN_DIGEST || "");
      const personal = equal(d, env.PERSONAL_PILOT_DIGEST || "");
      if (!shared && !personal)
        return login("Email atau kode akses tidak sesuai.", recruitment);
      const session = Date.now() + 1800000 + "." + crypto.randomUUID();
      return redirect(
        session + "." + (await sign(env, session)),
        1800,
        recruitment,
      );
    }
    if (
      req.method !== "GET" ||
      !["/", "/recruitment", "/app.js"].includes(url.pathname)
    )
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
      return login("", url.pathname === "/recruitment");
    if (url.pathname === "/app.js")
      return new Response(js, {
        headers: {
          "content-type": "application/javascript; charset=utf-8",
          "cache-control": "private, no-store",
          "x-content-type-options": "nosniff",
        },
      });
    return dashboard(env);
  },
};
