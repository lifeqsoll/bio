import test from "node:test";
import assert from "node:assert/strict";
import { createMotionTokenRegistry, getWindowMotion, getWindowMotionDuration, rectToViewport } from "../src/windows/windowMotion.js";

const windowRect = { x: 240, y: 160, width: 640, height: 420 };
const dockRect = { x: 8, y: 320, width: 40, height: 40 };

test("opening maps a launch origin into the final window rectangle", () => {
  const { keyframes } = getWindowMotion({ kind: "open", fromRect: dockRect, toRect: windowRect });
  assert.match(keyframes[0].transform, /translate\(-232px, 160px\)/);
  assert.match(keyframes[0].transform, /scale\(0\.0625, 0\.0952/);
  assert.equal(keyframes.at(-1).transform, "translate(0px, 0px) scale(1, 1)");
});

test("minimizing moves and scales toward the left rail while narrowing its clip", () => {
  const { keyframes } = getWindowMotion({ kind: "minimize", fromRect: windowRect, toRect: dockRect });
  assert.match(keyframes.at(-1).transform, /translate\(-232px, 160px\)/);
  assert.match(keyframes.at(-1).clipPath, /polygon/);
  assert.notEqual(keyframes[0].clipPath, keyframes.at(-1).clipPath);
});

test("restore reverses the left-dock minimize geometry", () => {
  const minimized = getWindowMotion({ kind: "minimize", fromRect: windowRect, toRect: dockRect });
  const restored = getWindowMotion({ kind: "restore", fromRect: dockRect, toRect: windowRect });
  assert.equal(restored.keyframes[0].transform, minimized.keyframes.at(-1).transform);
  assert.equal(restored.keyframes.at(-1).transform, minimized.keyframes[0].transform);
  assert.equal(restored.keyframes[0].clipPath, minimized.keyframes.at(-1).clipPath);
  assert.equal(restored.keyframes.at(-1).clipPath, minimized.keyframes[0].clipPath);
});

test("maximize expands to the viewport endpoint", () => {
  const viewport = { x: 0, y: 58, width: 1280, height: 742 };
  const { keyframes } = getWindowMotion({ kind: "maximize", fromRect: windowRect, toRect: viewport });
  assert.match(keyframes[0].transform, /translate\(240px, 102px\)/);
  assert.match(keyframes[0].transform, /scale\(0\.5, 0\.566/);
  assert.equal(keyframes.at(-1).transform, "translate(0px, 0px) scale(1, 1)");
});

test("normal duration is technical and reduced motion has no spatial wait", () => {
  assert.ok(getWindowMotionDuration() >= 250);
  assert.ok(getWindowMotionDuration() <= 400);
  assert.equal(getWindowMotionDuration(true), 0);
  assert.equal(getWindowMotion({ kind: "open", fromRect: dockRect, toRect: windowRect, reducedMotion: true }).timing.duration, 0);
});

test("rectangles convert from viewport coordinates and invalid values stay finite", () => {
  assert.deepEqual(rectToViewport({ left: 30, top: 50, width: 90, height: 40 }, { left: 10, top: 20 }), { x: 20, y: 30, width: 90, height: 40 });
  const { keyframes } = getWindowMotion({ kind: "close", fromRect: { x: NaN, y: Infinity, width: -1, height: 0 } });
  assert.ok(keyframes.every((frame) => !/NaN|Infinity/.test(frame.transform)));
});

test("a newer window transition invalidates stale async completions", () => {
  const tokens = createMotionTokenRegistry();
  const first = tokens.begin("window-1");
  const second = tokens.begin("window-1");
  assert.equal(tokens.isCurrent("window-1", first), false);
  assert.equal(tokens.isCurrent("window-1", second), true);
  tokens.cancel("window-1");
  assert.equal(tokens.isCurrent("window-1", second), false);
});
