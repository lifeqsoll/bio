import test from "node:test";
import assert from "node:assert/strict";
import { APP_ICON_NAMES, getIconName } from "../src/components/icons/iconRegistry.js";

test("Copland icon registry covers system, project and window symbols", () => {
  for (const name of ["emblem", "launcher", "files", "folder", "document", "terminal", "monitor", "network", "sysspectogram", "pentagra", "gavel", "rustcraft", "mail", "data", "media", "settings", "wired", "minimize", "maximize", "close"]) {
    assert.ok(APP_ICON_NAMES.includes(name), `${name} icon is registered`);
  }
});

test("application IDs resolve to their matching Copland pictogram", () => {
  assert.equal(getIconName("sysspectogram"), "sysspectogram");
  assert.equal(getIconName("files"), "files");
  assert.equal(getIconName("file-viewer"), "document");
  assert.equal(getIconName("unlisted-app"), "application");
});
