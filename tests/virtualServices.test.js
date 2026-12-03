import test from "node:test";
import assert from "node:assert/strict";
import { createServiceRegistry } from "../src/system/serviceState.js";

test("service registry exposes only declared virtual units and broadcasts state changes", () => {
  const events = [];
  const registry = createServiceRegistry({ windows: [], now: () => 1234 });
  const unsubscribe = registry.subscribe((event) => events.push(event));
  assert.ok(registry.listUnits().every((unit) => unit.virtual));
  assert.equal(registry.status("vfs.service").activeState, "active");
  assert.equal(registry.stop("vfs").ok, false);
  assert.equal(registry.stop("wired-local").unit.activeState, "inactive");
  assert.equal(registry.start("wired-local.service").unit.activeState, "active");
  assert.equal(registry.status("ssh"), null);
  assert.equal(events.length, 2);
  unsubscribe();
});
