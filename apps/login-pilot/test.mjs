import worker from "./worker.mjs";
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
const code = randomUUID(),
  email = "test@example.invalid";
const env = {
  LOGIN_DIGEST: createHash("sha256")
    .update(email + "|" + code)
    .digest("hex"),
  SESSION_KEY: randomUUID(),
  PILOT_DATABASE_URL: "fixture",
  API: { fetch: async () => Response.json(Array(8).fill({})) },
};
const origin = "https://localhost";
const login = (value, host = origin, user = email) =>
  worker.fetch(
    new Request(origin + "/login", {
      method: "POST",
      headers: { origin: host, "content-length": "100" },
      body: new URLSearchParams({ email: user, code: value }),
    }),
    env,
  );
const get = (cookie) =>
  worker.fetch(new Request(origin, { headers: { cookie } }), env);
globalThis.fetch = async () =>
  Response.json({
    rows: [{ name: "Test <b>", job: "QA", code: "UJI", location: "A" }],
  });
assert.match(await (await get("")).text(), /Masuk ke Workspace/);
// A no-referrer document can send Origin: null on a browser form POST.
assert.equal((await get("")).headers.get("referrer-policy"), "same-origin");
assert.equal((await login(code, "null")).status, 403);
assert.equal((await login("wrong")).status, 401);
assert.equal((await login(code, "https://another.invalid")).status, 403);
const personal = randomUUID();
const second = "personal@example.invalid";
env.PERSONAL_PILOT_DIGEST = createHash("sha256")
  .update(second + "|" + personal)
  .digest("hex");
assert.equal((await login(personal)).status, 401);
assert.equal((await login(code, origin, second)).status, 401);
const personalLogin = await login(personal, origin, second.toUpperCase());
assert.equal(personalLogin.status, 303);
assert.match(
  await (
    await get(personalLogin.headers.get("set-cookie").split(";")[0])
  ).text(),
  /id="preview"/,
);
const res = await login(code);
assert.equal(res.status, 303);
const cookie = res.headers.get("set-cookie").split(";")[0];
assert.match(await (await get(cookie)).text(), /Test &lt;b&gt;/);
assert.match(await (await get(cookie + "1")).text(), /Masuk ke Workspace/);
const exit = await worker.fetch(
  new Request(origin + "/logout", {
    method: "POST",
    headers: { origin, cookie },
  }),
  env,
);
assert.match(exit.headers.get("set-cookie"), /Max-Age=0/);
assert.match(await (await get(cookie)).text(), /id="preview"/);
const script = (cookie) =>
  worker.fetch(new Request(origin + "/app.js", { headers: { cookie } }), env);
assert.match((await script("")).headers.get("content-type"), /text\/html/);
assert.match(await (await script(cookie)).text(), /Recruitment/);
assert.match(
  await (await worker.fetch(new Request(origin + "/recruitment"), env)).text(),
  /name="view" value="recruitment"/,
);
console.log("Pilot tests passed");
