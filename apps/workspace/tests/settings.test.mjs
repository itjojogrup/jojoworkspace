import test from "node:test";
import assert from "node:assert/strict";
import { catalog, defaults, parseSettings, toggle } from "../app/settings.ts";

test("all modules can be disabled, restored and reloaded", () => {
  for (const [id] of catalog) {
    const next = toggle(defaults, id);
    assert.deepEqual(parseSettings(JSON.stringify(next)), next);
    assert.deepEqual(
      new Set(toggle(next, id).active),
      new Set(defaults.active),
    );
  }
});

for (const mode of ["manual", "import", "integrated", "hybrid"]) {
  test("attendance dependency for " + mode, () => {
    const initial = { ...toggle(defaults, "attendance"), mode };
    const next = toggle(initial, "attendance");
    if (mode === "manual" || mode === "import") {
      assert.deepEqual(next, { ...defaults, mode });
    } else {
      assert.equal(next, null);
      assert.equal(toggle(toggle(initial, "finance"), "attendance"), null);
      assert.deepEqual(toggle(initial, "attendance", true), defaults);
      assert.equal(initial.mode, mode);
    }
  });
}

test("reject invalid stored settings", () => {
  for (const data of [
    null,
    {},
    { active: ["hr", "hr"], mode: "manual" },
    { active: ["unknown"], mode: "manual" },
    { ...defaults, mode: "other" },
    { ...defaults, mode: "hybrid" },
  ]) {
    assert.throws(() => parseSettings(JSON.stringify(data)));
  }
});
