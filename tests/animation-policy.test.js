import test from "node:test";
import assert from "node:assert/strict";
import { getAnimationPolicy } from "../src/boot/bootState.js";

test("pauses hidden tabs and uses a static frame for reduced motion", () => {
  assert.equal(getAnimationPolicy({ visible: false, reducedMotion: false }), "paused");
  assert.equal(getAnimationPolicy({ visible: true, reducedMotion: true }), "static");
  assert.equal(getAnimationPolicy({ visible: true, reducedMotion: false }), "continuous");
});
