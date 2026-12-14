import assert from "node:assert/strict";

const base = "http://127.0.0.1:8788";
const post = (page) => ({
  method: "POST",
  headers: {
    authorization: "Bearer " + "a".repeat(64),
    "content-type": "application/json",
  },
  body: JSON.stringify({ page, query: "" }),
});
for (const [path, status, options] of [
  ["health", 200, {}],
  ["catalog/defaults", 200, {}],
  ["employees/search", 401, { method: "POST" }],
  ["employees/search", 400, post(-1)],
  ["employees/search", 503, post(0)],
  ["hr/admin", 401, { method: "POST" }],
  ["hr/admin", 400, post(0)],
  ["hr/admin", 503, { ...post(0), body: JSON.stringify({ action: "read" }) }],
]) {
  const response = await fetch(base + "/" + path, options);
  assert.equal(response.status, status);
  if (path === "catalog/defaults")
    assert.equal((await response.json()).length, 8);
  console.log(path, status);
}
