import test from "node:test";
import assert from "node:assert/strict";
import { mediaStatus } from "../src/audio/mediaState.js";

test("media status distinguishes unavailable source, ready source and load failure", () => {
  assert.equal(mediaStatus({ source: null, failed: false }), "unavailable");
  assert.equal(mediaStatus({ source: "/media/track.ogg", failed: false }), "ready");
  assert.equal(mediaStatus({ source: "/media/track.ogg", failed: true }), "error");
});
