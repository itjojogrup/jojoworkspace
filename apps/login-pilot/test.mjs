import assert from "node:assert/strict";
import worker from "./worker.mjs";
const origin = "https://workspace.example",
  env = { WEB_PEPPER: crypto.randomUUID(), WEB_DATABASE_URL: "test" };
let session, proof;
const usedEmployeeCodes = new Set();
const email = "owner@example.invalid",
  password = crypto.randomUUID(),
  invite = crypto.randomUUID();
globalThis.fetch = async (url, init) => {
  const {
    params: [hash, json],
  } = JSON.parse(init.body);
  assert(!json.includes(password));
  assert(!json.includes(invite));
  const x = JSON.parse(json);
  const result = (value) =>
    Response.json({ rows: value ? [{ result: JSON.stringify(value) }] : [] });
  if (
    x.action === "activate" &&
    !proof &&
    x.email === email &&
    x.invite.length === 64
  ) {
    session = hash;
    proof = x.proof;
    return result({ ok: true });
  }
  if (x.action === "login" && proof && x.proof === proof) {
    session = hash;
    return result({ ok: true });
  }
  if (!session || session !== hash) return result();
  if (x.action === "logout") {
    session = null;
    return result({ ok: true });
  }
  if (x.action === "session")
    return result({
      organization: "Test <b>",
      role: "owner",
      revision: "1",
      active: ["hr"],
    });
  if (x.action === "create") {
    assert.match(x.code, /^JW-[A-F0-9]{32}$/);
    assert(!usedEmployeeCodes.has(x.code));
    usedEmployeeCodes.add(x.code);
    assert(!json.includes("0123456789012345"));
    assert.match(x.nik_hash, /^[a-f0-9]{64}$/);
    for (const k of ["nik", "bank_account", "npwp"]) {
      assert(!(k in x));
      assert.match(x[k + "_encrypted"], /^v1[.][0-9a-f]{24}[.][0-9a-f]+$/);
    }
    return result({ id: "1" });
  }
  if (x.action === "read") return result({ staff: [] });
  return result();
};
const get = (path, cookie = "") =>
  worker.fetch(new Request(origin + path, { headers: { cookie } }), env);
const post = (path, data, cookie = "", host = origin) => {
  const json = path === "/api/admin",
    body = json ? JSON.stringify(data) : new URLSearchParams(data).toString();
  return worker.fetch(
    new Request(origin + path, {
      method: "POST",
      body,
      headers: {
        origin: host,
        cookie,
        "content-type": json
          ? "application/json"
          : "application/x-www-form-urlencoded",
        "content-length": String(body.length),
      },
    }),
    env,
  );
};
assert.match(
  await (await get("/", "__Host-jojo=old")).text(),
  /Aktivasi akun pertama kali/,
);
assert.match(await (await get("/activate")).text(), /Kode aktivasi/);
assert.equal((await post("/login", { email, code: invite })).status, 400);
const form = {
  email,
  password,
  invite,
  confirm: password,
  view: "recruitment",
};
assert.equal((await post("/activate", form, "", "null")).status, 403);
assert.equal(
  (await post("/activate", { ...form, confirm: "wrong" })).status,
  400,
);
const activated = await post("/activate", form);
assert.equal(activated.status, 303);
assert.equal(activated.headers.get("location"), "/recruitment");
const cookie = activated.headers.get("set-cookie").split(";")[0];
assert.match(await (await get("/", cookie)).text(), /Test &lt;b&gt;/);
assert.equal((await post("/activate", form)).status, 401);
assert.equal((await post("/api/admin", { action: "read" })).status, 401);
assert.equal(
  (await post("/api/admin", { action: "login" }, cookie)).status,
  400,
);
assert.equal(
  (await post("/api/admin", { action: "read" }, cookie)).status,
  200,
);
env.EMPLOYEE_KEY_V1 = crypto.randomUUID();
const digits = "0123456789012345";
const emp = {
  action: "create",
  name: "QA",
  join: "2025-01-01",
  company: "1",
  position: "1",
  location: "1",
  nik: digits,
  npwp: digits,
  bank_account: digits,
};
assert.equal(
  (await post("/api/admin", { ...emp, nik: "123" }, cookie)).status,
  400,
);
assert.equal((await post("/api/admin", emp, cookie)).status, 200);
assert.equal((await post("/api/admin", {...emp, code: "MANUAL-OVERRIDE"}, cookie)).status, 200);
assert.equal((await post("/logout", {}, cookie)).status, 303);
assert.equal(
  (await post("/api/admin", { action: "read" }, cookie)).status,
  401,
);
assert.equal((await post("/login", { email, password })).status, 303);
console.log(
  "Workspace login, activation, legacy denial and session checks passed",
);

const { default: storage } = await import("./storage.mjs");
const objects = new Map();
env.DOC_KEY_V1 = "ab".repeat(32);
env.DOC_SECRET = crypto.randomUUID();
const bridge = {
  DOC_SECRET: env.DOC_SECRET,
  DOCS: {
    async put(k, v, options) {
      assert.equal(options.onlyIf.get("If-None-Match"), "*");
      if (objects.has(k)) return null;
      objects.set(k, v);
      return { key: k };
    },
    async get(k) {
      return objects.has(k) ? { body: objects.get(k) } : null;
    },
    async delete(k) {
      objects.delete(k);
    },
  },
};
const sample = "%PDF-1.7 mock";
let docPath;
globalThis.fetch = async (url, init) => {
  if (url.includes("jojo-r2-private."))
    return storage.fetch(new Request(url, init), bridge);
  const x = JSON.parse(JSON.parse(init.body).params[1]);
  const result = (v) =>
    Response.json({ rows: [{ result: JSON.stringify(v) }] });
  if (x.action === "session") return result({ role: "owner", active: ["hr"] });
  if (x.action === "create") {
    docPath = x.cv_file_path;
    return result({ id: "1" });
  }
  if (x.action === "document") return result({ path: docPath });
  throw Error("unexpected");
};
const upload = async (content, includePhoto = false) => {
  const data = new FormData();
  data.set("payload", JSON.stringify(emp));
  data.set("cv", new Blob([content]), "cv.pdf");
  if (includePhoto) data.set("ktp", new Blob([Uint8Array.of(255,216,255,224)]), "photo.jpg");
  const req = new Request(origin + "/api/admin", {
    method: "POST",
    headers: { origin, cookie },
    body: data,
  });
  req.headers.set(
    "content-length",
    String((await req.clone().arrayBuffer()).byteLength),
  );
  return worker.fetch(req, env);
};
assert.equal((await upload("invalid")).status, 400);
assert.equal((await upload(sample)).status, 200);
assert.equal(objects.size, 1);
assert.match(docPath, /^workspace\/v2\/cv\//);
const packet = objects.get(docPath);
assert.equal(packet.byteLength, sample.length + 28);
assert(!Buffer.from(packet).includes(sample));
const broken = packet.slice(0);
new Uint8Array(broken)[17] ^= 1;
objects.set(docPath, broken);
assert.notEqual((await get("/document?kind=cv&id=1", cookie)).status, 200);
objects.set(docPath, packet);
assert.equal(
  await (await get("/document?kind=cv&id=1", cookie)).text(),
  sample,
);
assert.equal(
  (await storage.fetch(new Request(origin + "/" + docPath), bridge)).status,
  403,
);
assert.equal((await get("/document?kind=cv&id=1")).status, 404);
console.log("Private document upload, retrieval and rejection checks passed");
docPath = "https://drive.google.com/open?id=" + "x".repeat(33);
const drive = await get("/document?kind=ktp&id=1", cookie);
assert.equal(drive.status, 302);
assert.equal(drive.headers.get("location"), docPath);
assert.equal(drive.headers.get("referrer-policy"), "no-referrer");
docPath += "&next=https://example.invalid";
assert.notEqual((await get("/document?kind=ktp&id=1", cookie)).status, 302);

const external =
  "https://drive.google.com/file/d/abcdefghijk0123456789/view?usp=sharing";
assert.equal(
  (await post("/api/admin", { ...emp, cv_url: external }, cookie)).status,
  200,
);
assert.equal(docPath, external);
assert.equal(
  (await get("/document?kind=cv&id=1", cookie)).headers.get("location"),
  external,
);
for (const bad of [
  "javascript:alert(1)",
  "https://drive.google.com.invalid/open",
  "http://1drv.ms/x",
  "https://a@drive.google.com/open?id=123456789012",
])
  assert.equal(
    (await post("/api/admin", { ...emp, cv_url: bad }, cookie)).status,
    400,
  );
console.log("Encrypted file, tamper detection and external link checks passed");


// Rehearse rotation and rollback using only synthetic keys and private objects.
const readDoc = () => get("/document?kind=cv&id=1", cookie);
const legacy = [...objects.keys()][0];
docPath = legacy;
const previous = env.DOC_SECRET;
bridge.DOC_SECRET_PREVIOUS = previous;
bridge.DOC_SECRET = crypto.randomUUID();
assert.equal(await (await readDoc()).text(), sample);
env.DOC_SECRET = bridge.DOC_SECRET;
env.DOC_WRITE_VERSION = "2";
assert.equal((await upload(sample)).status, 503);
assert.equal(docPath, legacy);
env.DOC_KEY_V2 = "cd".repeat(32);
assert.equal((await upload(sample + " new")).status, 200);
const current = docPath;
assert.match(current, /^workspace\/v2\/cv\/k2-/);
assert.equal(await (await readDoc()).text(), sample + " new");
const saved = objects.get(current);
const originalUUID = crypto.randomUUID;
try {
  // Simulate an existing CV key after a successful photo upload.
  crypto.randomUUID = () => current.split("/").pop().slice(3,-4);
  assert.equal((await upload(sample + " conflict", true)).status, 503);
  assert.equal(objects.size, 2);
  assert.equal(objects.get(current), saved);
  assert.equal(docPath, current);
} finally {
  crypto.randomUUID = originalUUID;
}
const backup = structuredClone(objects);
objects.clear();
assert.equal((await readDoc()).status, 503);
for (const [key, value] of backup) objects.set(key, value);
env.DOC_WRITE_VERSION = "1";
env.DOC_SECRET = previous;
assert.equal(await (await readDoc()).text(), sample + " new");
docPath = legacy;
assert.equal(await (await readDoc()).text(), sample);
assert.equal((await upload(sample + " rollback")).status, 200);
assert.ok(!docPath.includes("/k2-"));
delete bridge.DOC_SECRET_PREVIOUS;
assert.equal((await readDoc()).status, 503);
env.DOC_SECRET = bridge.DOC_SECRET;
assert.equal(await (await readDoc()).text(), sample + " rollback");
console.log("Conditional writes, restore, key rotation and rollback passed");
