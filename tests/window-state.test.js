import test from "node:test";
import assert from "node:assert/strict";
import { createWindowState, windowReducer } from "../src/windows/windowState.js";

const viewport = { width: 1200, height: 800 };
const open = (state, appId = "profile") => windowReducer(state, { type: "OPEN", appId, viewport });

test("opening an existing app focuses it instead of duplicating it", () => {
  let state = open(createWindowState());
  const firstId = state.windows[0].id;
  state = open(state, "profile");
  assert.equal(state.windows.length, 1);
  assert.equal(state.windows[0].id, firstId);
  assert.equal(state.windows[0].minimized, false);
});

test("opening a window can use an application-specific launch position", () => {
  const state = windowReducer(createWindowState(), {
    type: "OPEN",
    appId: "terminal",
    size: { width: 700, height: 470 },
    position: { x: 76, y: 180 },
    viewport,
  });
  assert.equal(state.windows[0].x, 76);
  assert.equal(state.windows[0].y, 180);
});

test("new windows retain their session start time for the process monitor", () => {
  const state = windowReducer(createWindowState(), {
    type: "OPEN",
    appId: "terminal",
    openedAt: 12345,
    viewport,
  });
  assert.equal(state.windows[0].openedAt, 12345);
});

test("minimize and restore preserve the app window and its state", () => {
  let state = windowReducer(createWindowState(), { type: "OPEN", appId: "profile", payload: { section: "awards" }, viewport, size: { width: 700, height: 500 }, position: { x: 120, y: 90 } });
  const original = state.windows[0];
  state = windowReducer(state, { type: "MINIMIZE", id: original.id });
  assert.equal(state.windows[0].minimized, true);
  state = windowReducer(state, { type: "RESTORE", id: original.id });
  assert.equal(state.windows.length, 1);
  assert.equal(state.windows[0].minimized, false);
  assert.deepEqual(
    { x: state.windows[0].x, y: state.windows[0].y, width: state.windows[0].width, height: state.windows[0].height, payload: state.windows[0].payload },
    { x: original.x, y: original.y, width: original.width, height: original.height, payload: original.payload },
  );
});

test("maximize toggles back to the previous rectangle", () => {
  let state = open(createWindowState());
  const original = state.windows[0];
  state = windowReducer(state, { type: "TOGGLE_MAXIMIZE", id: original.id, viewport });
  assert.equal(state.windows[0].maximized, true);
  state = windowReducer(state, { type: "TOGGLE_MAXIMIZE", id: original.id, viewport });
  assert.equal(state.windows[0].maximized, false);
  assert.deepEqual(
    { x: state.windows[0].x, y: state.windows[0].y, width: state.windows[0].width, height: state.windows[0].height },
    { x: original.x, y: original.y, width: original.width, height: original.height },
  );
});

test("drag and resize remain within the viewport and minimum size", () => {
  let state = open(createWindowState());
  const id = state.windows[0].id;
  state = windowReducer(state, { type: "MOVE", id, x: 5000, y: 5000, viewport });
  assert.ok(state.windows[0].x + state.windows[0].width <= viewport.width);
  assert.ok(state.windows[0].y + state.windows[0].height <= viewport.height);
  state = windowReducer(state, { type: "RESIZE", id, width: 1, height: 1, viewport });
  assert.ok(state.windows[0].width >= 300);
  assert.ok(state.windows[0].height >= 180);
});

test("viewport changes clamp normal and saved restore rectangles into view", () => {
  let state = windowReducer(createWindowState(), {
    type: "OPEN", appId: "profile", viewport, position: { x: 900, y: 700 }, size: { width: 280, height: 220 },
  });
  const id = state.windows[0].id;
  state = windowReducer(state, { type: "TOGGLE_MAXIMIZE", id, viewport });
  state = windowReducer(state, { type: "VIEWPORT_RESIZE", viewport: { width: 640, height: 480 } });
  const item = state.windows[0];
  assert.ok(item.restoreRect.x + item.restoreRect.width <= 640);
  assert.ok(item.restoreRect.y + item.restoreRect.height <= 480);
  state = windowReducer(state, { type: "TOGGLE_MAXIMIZE", id, viewport: { width: 640, height: 480 } });
  assert.ok(state.windows[0].x + state.windows[0].width <= 640);
  assert.ok(state.windows[0].y + state.windows[0].height <= 480);
});

test("close removes one app and reset closes all windows", () => {
  let state = open(createWindowState(), "profile");
  state = open(state, "mail");
  const firstId = state.windows[0].id;
  state = windowReducer(state, { type: "CLOSE", id: firstId });
  assert.equal(state.windows.length, 1);
  state = windowReducer(state, { type: "RESET" });
  assert.equal(state.windows.length, 0);
});
