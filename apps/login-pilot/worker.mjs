import { css, js } from "./assets.mjs";
const enc = new TextEncoder();
const hex = (buf) =>
  Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join(
    "",
  );
const digest = async (str) =>
  hex(await crypto.subtle.digest("SHA-256", enc.encode(str)));
async function sign(env, str) {
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(env.WEB_PEPPER),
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
    `<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>JOJO Workspace · Internal</title>
<style>${css} .notice{background:#fff1f2;color:#981720;padding:10px 14px;border-radius:9px;margin-bottom:24px}</style><body>${body}</body></html>`,
    {
      status,
      headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "private, no-store",
        "content-security-policy":
          "default-src 'none'; connect-src 'self'; img-src data:; style-src 'unsafe-inline'; script-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
        "referrer-policy": "same-origin",
        "x-content-type-options": "nosniff",
        ...headers,
      },
    },
  );
}
function login(
  error = "",
  recruitment = false,
  activate = false,
  status = 200,
) {
  return page(
    `<main class="signin"><div class="welcome"><div class="spark" aria-hidden="true"></div><div><h1>Halo,<br/>Tim JOJO! <span>👋</span></h1><p>Kelola karyawan, rekrutmen, dan operasional dalam satu ruang kerja.</p></div><small>© 2026 JOJO Group</small></div>
<div class="entry"><div class="wordmark">JOJO Workspace</div>

<div class="credentials"><h2>${activate ? "Aktivasi akun" : "Selamat datang!"}</h2><p>${activate ? "Gunakan kode sekali pakai dari email dan buat kata sandi baru." : "Masuk ke " + (recruitment ? "Recruitment" : "JOJO Workspace") + " dengan akun perusahaan."}</p>
${error ? '<div role="alert">' + esc(error) + "</div>" : ""}
<form id="login" action="${activate ? "/activate" : "/login"}" method="post">
<input type="hidden" name="view" value="${recruitment ? "recruitment" : "hr"}">
<input type="email" name="email" placeholder="Email kerja" aria-label="Email kerja" autocomplete="username" required maxlength="254">
${activate ? '<input name="invite" autocomplete="one-time-code" placeholder="Kode aktivasi" aria-label="Kode aktivasi" required maxlength="100">' : ""}
<input type="password" name="password" placeholder="${activate ? "Kata sandi baru · minimal 12 karakter" : "Kata sandi"}" aria-label="Kata sandi" autocomplete="${activate ? "new-password" : "current-password"}" required minlength="12" maxlength="128">
${activate ? '<input type="password" name="confirm" autocomplete="new-password" placeholder="Ulangi kata sandi" aria-label="Ulangi kata sandi" required minlength="12" maxlength="128">' : ""}
<button>${activate ? "Aktifkan dan masuk" : "Masuk"}</button></form>
<a href="${activate ? (recruitment ? "/recruitment" : "/") : "/activate" + (recruitment ? "?view=recruitment" : "")}">${activate ? "Kembali ke login" : "Aktivasi akun pertama kali"}</a>
</div></div></main>`,
    status,
  );
}
async function call(env, hash, input) {
  const response = await fetch(
    "https://api.c-5.ap-southeast-1.aws.neon.tech/sql",
    {
      method: "POST",
      redirect: "manual",
      headers: {
        "Neon-Connection-String": env.WEB_DATABASE_URL,
        "Content-Type": "application/json",
        "Neon-Array-Mode": "false",
        "Neon-Raw-Text-Output": "false",
      },
      body: JSON.stringify({
        query:
          "SELECT jojo_workspace_dev.web_call($1::text,$2::text) AS result",
        params: [hash, JSON.stringify(input)],
      }),
      signal: AbortSignal.timeout(12000),
    },
  );
  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(
      err.code === "23505"
        ? "duplicate"
        : /^(22|23)/.test(err.code)
          ? "invalid"
          : "offline",
    );
  }
  const rows = (await response.json()).rows;
  if (!Array.isArray(rows)) throw Error("offline");
  return rows.length ? JSON.parse(rows[0].result) : null;
}
const api = (value, status = 200) =>
  Response.json(value, {
    status,
    headers: { "cache-control": "private, no-store" },
  });
function redirect(token = "", rec = false) {
  return new Response(null, {
    status: 303,
    headers: {
      location: rec ? "/recruitment" : "/",
      "cache-control": "no-store",
      "set-cookie":
        "__Host-work=" +
        token +
        "; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=" +
        (token ? 1800 : 0),
    },
  });
}

const requirements = {
  hire_candidates: "",
  employee_profile: "id revision",
  read: "",
  recruitment_read: "",
  brand: "code name",
  company: "name brand",
  location: "name zone brand company",
  master_archived: "entity",
  master_impact: "entity id",
  master_status: "entity id revision to reason",
  master_detail: "entity id",
  master_update: "entity id revision name reason",
  master_rename: "entity id original name reason",
  division: "name",
  position: "name division",
  reason: "name",
  create: "name code join company location position",
  edit: "name id reason revision company location position",
  exit: "id revision exitDate exitReason",
  job: "name location position employment description count",
  stage: "id from to reason",
  work_list: "module",
  work_create: "module kind title scope due",
  work_edit: "module kind title scope due id revision",
  work_move: "module id revision to",
};
function valid(x) {
  if (!x || typeof x !== "object" || Array.isArray(x)) return false;
  if (x.action === "toggle")
    return (
      typeof x.enabled === "boolean" &&
      typeof x.module === "string" &&
      /^\d+$/.test(x.revision)
    );
  if (
    typeof x.action !== "string" ||
    !Object.hasOwn(requirements, x.action) ||
    !Object.values(x).every(
      (v) => typeof v === "string" && v.length <= 4096 && !v.includes("\0"),
    )
  )
    return false;
  if (
    ["page", "appPage"].some(
      (k) => k in x && (!/^\d+$/.test(x[k]) || +x[k] > 100000),
    )
  )
    return false;
  return requirements[x.action].split(" ").every((k) => !k || x[k]?.trim());
}
export default {
  async fetch(req, env) {
    const url = new URL(req.url),
      path = url.pathname,
      rec =
        path === "/recruitment" ||
        url.searchParams.get("view") === "recruitment";
    if (url.protocol !== "https:") return new Response(null, { status: 400 });
    try {
      if (!env.WEB_DATABASE_URL || !env.WEB_PEPPER) throw Error("offline");
      const token = req.headers
        .get("cookie")
        ?.match(/(?:^|; *)__Host-work=([a-f0-9]{64})(?:;|$)/)?.[1];
      const hash = token ? await digest(token) : "";
      if (req.method === "POST") {
        if (req.headers.get("origin") !== url.origin) return api(null, 403);
        if (path === "/logout-all") {
          if (!hash) return api(null, 401);
          const result = await call(env, hash, { action: "logout_all" });
          if (!result?.ok) return api(null, 401);
          return redirect();
        }
        if (path === "/logout") {
          if (hash) await call(env, hash, { action: "logout" });
          return redirect();
        }
        if (
          path === "/api/admin" &&
          req.headers.get("content-type")?.startsWith("multipart/form-data")
        ) {
          if (Number(req.headers.get("content-length") || 99999999) > 10551296)
            return api(null, 413);
          return await documents(req, env, hash);
        }
        if (Number(req.headers.get("content-length") || 99999) > 16384)
          return api(null, 413);
        const type = req.headers.get("content-type") || "";
        if (path === "/api/admin") {
          if (!hash) return api(null, 401);
          if (!type.startsWith("application/json")) return api(null, 415);
          const body = await req.json().catch(() => null);
          if (!valid(body) || !cleanPaths(body) || !links(body))
            return api(null, 400);
          if (
            ["edit", "create"].includes(body.action) &&
            !(await protectEmployee(body, env))
          )
            return api(null, 400);
          const result = await call(env, hash, body);
          if (result) return api(result);
          return api(
            null,
            (await call(env, hash, { action: "session" })) ? 403 : 401,
          );
        }
        const activate = path === "/activate";
        if (
          (!activate && path !== "/login") ||
          !type.startsWith("application/x-www-form-urlencoded")
        )
          return api(null, 400);
        const form = new URLSearchParams(await req.text()),
          email = (form.get("email") || "").trim().toLowerCase(),
          password = form.get("password") || "",
          invite = (form.get("invite") || "").trim(),
          recruit = form.get("view") === "recruitment";
        if (
          !email ||
          email.length > 254 ||
          password.length < 12 ||
          password.length > 128 ||
          (activate &&
            (!invite ||
              invite === password ||
              password !== form.get("confirm")))
        )
          return login(
            "Periksa email dan kata sandi. Gunakan minimal 12 karakter.",
            recruit,
            activate,
            400,
          );
        const fresh = hex(crypto.getRandomValues(new Uint8Array(32)));
        const result = await call(env, await digest(fresh), {
          action: activate ? "activate" : "login",
          email,
          proof: await sign(env, JSON.stringify([email, password])),
          invite: activate ? await digest(invite) : "",
        });
        if (!result)
          return login(
            activate
              ? "Kode tidak berlaku atau akun sudah aktif."
              : "Periksa akun dan kata sandi. Setelah lima kesalahan, tunggu 15 menit.",
            recruit,
            activate,
            401,
          );
        return redirect(fresh, recruit);
      }
      if (req.method !== "GET") return api(null, 405);
      if (path === "/document" && hash) {
        const id = url.searchParams.get("id"),
          kind = url.searchParams.get("kind");
        if (!/^\d+$/.test(id) || !["ktp", "cv", "logo"].includes(kind))
          return api(null, 400);
        const doc = await call(env, hash, { action: "document", id, kind });
        if (!doc?.path) return api(null, 404);
        const link = kind !== "logo" && externalLink(doc.path);
        if (link) {
          return new Response(null, {
            status: 302,
            headers: {
              location: link,
              "cache-control": "private, no-store",
              "referrer-policy": "no-referrer",
            },
          });
        }
        if (!doc.path.startsWith("workspace/v2/" + kind + "/"))
          return api(null, 404);
        const result = await storage(env, "GET", doc.path);
        const bytes = await cryptDoc(
          env,
          doc.path,
          await result.arrayBuffer(),
          "decrypt",
        );
        return new Response(bytes, {
          headers: {
            "cache-control": "private, no-store",
            "content-type": "application/octet-stream",
            "content-disposition":
              "attachment; filename=" +
              kind +
              "-" +
              id +
              "." +
              doc.path.split(".").pop(),
            "x-content-type-options": "nosniff",
          },
        });
      }
      if (path === "/health")
        return api(await call(env, "", { action: "health" }));
      if (path === "/app.js")
        return new Response(js, {
          headers: {
            "content-type": "application/javascript; charset=utf-8",
            "cache-control": "private, no-store",
            "x-content-type-options": "nosniff",
          },
        });
      if (!["/", "/recruitment", "/activate"].includes(path))
        return api(null, 404);
      const profile = hash
        ? await call(env, hash, { action: "session" })
        : null;
      if (!profile) return login("", rec, path === "/activate");
      return page(
        `<div id="preview" data-profile="${esc(JSON.stringify({ ...profile, documents: !!env.DOC_SECRET && !!writeKey(env) }))}"></div><script src="/app.js"></script>`,
      );
    } catch (e) {
      if (path === "/api/admin" || path === "/health")
        return api(
          null,
          e.message === "duplicate" ? 409 : e.message === "invalid" ? 400 : 503,
        );
      return page(
        '<main>Layanan akun belum tersedia. <a href="/">Coba lagi</a></main>',
        503,
      );
    }
  },
};
async function protectEmployee(body, env) {
  for (const k of [
    "nik_encrypted",
    "npwp_encrypted",
    "bank_account_encrypted",
    "nik_hash",
  ])
    if (Object.hasOwn(body, k)) return false;
  if (body.email && !/^[^\s@]+@[^\s@]+$/.test(body.email.trim())) return false;
  if (
    body.birth_date &&
    (!/^\d{4}-\d{2}-\d{2}$/.test(body.birth_date) ||
      body.birth_date >
        new Date(Date.now() + 25200000).toISOString().slice(0, 10) ||
      (body.join && body.birth_date > body.join))
  )
    return false;
  if (body.children_count && !/^\d{1,3}$/.test(body.children_count))
    return false;
  for (const [field, pattern] of [
    ["nik", /^\d{16}$/],
    ["npwp", /^\d{15,16}$/],
    ["bank_account", /^\d{1,40}$/],
  ]) {
    const value = body[field]?.trim();
    delete body[field];
    if (!value) continue;
    if (!pattern.test(value)) return false;
    if (!env.EMPLOYEE_KEY_V1) throw Error("offline");
    const secret = { WEB_PEPPER: env.EMPLOYEE_KEY_V1 };
    const raw = await sign(secret, "employee/aes/v1");
    const key = await crypto.subtle.importKey(
      "raw",
      Uint8Array.from(raw.match(/../g), (x) => parseInt(x, 16)),
      "AES-GCM",
      false,
      ["encrypt"],
    );
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const cipher = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv, additionalData: enc.encode(field) },
      key,
      enc.encode(value),
    );
    body[field + "_encrypted"] = "v1." + hex(iv) + "." + hex(cipher);
    if (field === "nik")
      body.nik_hash = await sign(secret, "employee/nik/v1/" + value);
  }
  return true;
}

async function storage(env, method, path, bytes) {
  if (
    !env.DOC_SECRET ||
    !/^workspace\/v2\/(ktp|cv|logo)\/(?:k2-)?[a-f0-9-]{36}\.(pdf|png|jpg)$/.test(path)
  )
    throw Error("offline");
  const ts = String(Date.now()),
    sum = bytes ? hex(await crypto.subtle.digest("SHA-256", bytes)) : "";
  const signature = await sign(
    { WEB_PEPPER: env.DOC_SECRET },
    [method, "/" + path, ts, sum].join("\n"),
  );
  const response = await fetch(
    "https://jojo-r2-private.rizkywhaqiqi.workers.dev/" + path,
    {
      method,
      body: bytes,
      redirect: "manual",
      headers: { "x-time": ts, "x-signature": signature, "x-content": sum },
    },
  );
  if (!response.ok) throw Error("offline");
  return response;
}
async function documents(req, env, hash) {
  if (!hash) return api(null, 401);
  const session = await call(env, hash, { action: "session" });
  if (session?.role !== "owner" || !session.active.includes("hr"))
    return api(null, 403);
  const data = await req.formData(),
    body = await Promise.resolve()
      .then(() => JSON.parse(data.get("payload")))
      .catch(() => null);
  if (
    !valid(body) ||
    !["create", "edit", "company"].includes(body.action) ||
    !cleanPaths(body) ||
    !links(body)
  )
    return api(null, 400);
  if (body.action !== "company" && !(await protectEmployee(body, env)))
    return api(null, 400);
  const uploads = [];
  for (const [key, field] of body.action === "company"
    ? [["logo", "letterhead_logo_path"]]
    : [
        ["ktp", "ktp_photo_path"],
        ["cv", "cv_file_path"],
      ]) {
    const file = data.get(key);
    if (!file) continue;
    if (body[field] || !file.size || file.size > 5242880) return api(null, 400);
    const bytes = await file.arrayBuffer(),
      magic = hex(bytes.slice(0, 8));
    const ext = magic.startsWith("ffd8ff")
      ? "jpg"
      : magic === "89504e470d0a1a0a"
        ? "png"
        : magic.startsWith("255044462d")
          ? "pdf"
          : null;
    if (!ext || (key === "cv" ? ext !== "pdf" : ext === "pdf"))
      return api(null, 400);
    if (!writeKey(env)) throw Error("offline");
    const prefix = env.DOC_WRITE_VERSION === "2" ? "k2-" : "";
    body[field] = "workspace/v2/" + key + "/" + prefix + crypto.randomUUID() + "." + ext;
    uploads.push([
      body[field],
      await cryptDoc(env, body[field], bytes, "encrypt"),
    ]);
  }
  if (!uploads.length) return api(null, 400);
  const created = [];
  let sent = false;
  try {
    for (const [key, bytes] of uploads) {
      await storage(env, "PUT", key, bytes);
      created.push(key);
    }
    sent = true;
    const result = await call(env, hash, body);
    if (result) return api(result);
    sent = false;
    return api(null, 403);
  } catch (e) {
    if (["invalid", "duplicate"].includes(e.message)) sent = false;
    throw e;
  } finally {
    if (!sent)
      await Promise.allSettled(created.map((k) => storage(env, "DELETE", k)));
  }
}
function cleanPaths(body) {
  return !["ktp_photo_path", "cv_file_path", "letterhead_logo_path"].some((k) =>
    Object.hasOwn(body, k),
  );
}

function externalLink(value) {
  if (typeof value !== "string" || value.length > 255 || /[\s\\]/.test(value))
    return null;
  try {
    const url = new URL(value);
    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.port ||
      url.href.length > 255
    )
      return null;
    if (url.hostname === "drive.google.com") {
      if (
        !/^\/(open|file\/d\/[\w-]+(?:\/view|\/preview)?\/?)$/.test(url.pathname)
      )
        return null;
      if (
        url.pathname === "/open" &&
        !/^[\w-]{10,}$/.test(url.searchParams.get("id") || "")
      )
        return null;
      for (const key of url.searchParams.keys())
        if (!["id", "usp", "resourcekey", "authuser", "sharing"].includes(key))
          return null;
    } else if (
      ![
        "1drv.ms",
        "onedrive.live.com",
        "www.dropbox.com",
        "dropbox.com",
      ].includes(url.hostname) &&
      !url.hostname.endsWith(".sharepoint.com")
    )
      return null;
    return url.href;
  } catch {
    return null;
  }
}
function links(body) {
  for (const [kind, field] of [
    ["ktp", "ktp_photo_path"],
    ["cv", "cv_file_path"],
  ]) {
    const raw = body[kind + "_url"]?.trim();
    delete body[kind + "_url"];
    if (!raw) continue;
    if (!["create", "edit"].includes(body.action)) return false;
    const link = externalLink(raw);
    if (!link) return false;
    body[field] = link;
  }
  return true;
}
function writeKey(env) {
  const version = env.DOC_WRITE_VERSION ?? "1";
  if (!["1", "2"].includes(version)) return null;
  const secret = env["DOC_KEY_V" + version];
  return /^[0-9a-f]{64}$/.test(secret || "") ? secret : null;
}
async function cryptDoc(env, path, bytes, mode) {
  const secret = path.split("/").pop().startsWith("k2-") ? env.DOC_KEY_V2 : env.DOC_KEY_V1;
  if (!/^[0-9a-f]{64}$/.test(secret || "")) throw Error("offline");
  const key = await crypto.subtle.importKey(
    "raw",
    Uint8Array.from(secret.match(/../g), (h) => parseInt(h, 16)),
    "AES-GCM",
    false,
    [mode],
  );
  const iv =
    mode === "encrypt"
      ? crypto.getRandomValues(new Uint8Array(12))
      : new Uint8Array(bytes, 0, 12);
  const params = { name: "AES-GCM", iv, additionalData: enc.encode(path) };
  if (mode === "decrypt")
    return crypto.subtle.decrypt(params, key, bytes.slice(12));
  const cipher = await crypto.subtle.encrypt(params, key, bytes);
  const packet = new Uint8Array(12 + cipher.byteLength);
  packet.set(iv);
  packet.set(new Uint8Array(cipher), 12);
  return packet.buffer;
}
