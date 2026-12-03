import test from "node:test";
import assert from "node:assert/strict";
import { NAVI_CONFIG } from "../src/config/navi.js";
import { APP_REGISTRY } from "../src/windows/apps.js";

test("central identity config exposes editable user, host, prompt and media source", () => {
  assert.equal(NAVI_CONFIG.hostname, "wired");
  assert.equal(NAVI_CONFIG.username, "emosensei");
  assert.equal(NAVI_CONFIG.publicIdentity, "lifeqsoll");
  assert.equal(NAVI_CONFIG.prompt, "emosensei@wired:~$");
  assert.equal(NAVI_CONFIG.audioSource, null);
});

test("application registry contains every requested desktop application", () => {
  const ids = APP_REGISTRY.map((app) => app.id);
  for (const id of ["menu", "profile", "data", "mail", "network", "settings", "terminal", "sysspectogram", "pentagra", "gavel", "rustcraft", "wired"]) {
    assert.ok(ids.includes(id), `missing app ${id}`);
  }
  assert.equal(new Set(ids).size, ids.length);
});
