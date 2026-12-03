import test from "node:test";
import assert from "node:assert/strict";
import { getRailOrigin } from "../src/windows/windowOrigin.js";
import { createWindowState, windowReducer } from "../src/windows/windowState.js";

test("rail origin is read from the registered app anchor", () => {
  const anchor = { getBoundingClientRect: () => ({ left: 12, top: 180, width: 42, height: 42 }) };
  assert.deepEqual(getRailOrigin("monitor", new Map([["monitor", anchor]])), { x: 12, y: 180, width: 42, height: 42 });
});

test("missing rail origin cleanly falls back to a centered window", () => {
  assert.equal(getRailOrigin("gavel", new Map()), null);
  const state = windowReducer(createWindowState(), {
    type: "OPEN", appId: "gavel", viewport: { width: 1000, height: 700 }, launchOrigin: null,
  });
  assert.equal(state.windows[0].launchOrigin, null);
  assert.equal(state.windows[0].x, 190);
  assert.equal(state.windows[0].y, 140);
});
