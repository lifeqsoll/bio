import test from "node:test";
import assert from "node:assert/strict";
import { shouldMountSpectrogram } from "../src/routing.js";

test("only the SysSpectogram application mounts the original signal renderer", () => {
  assert.equal(shouldMountSpectrogram({ page: "project", project: "sysspectogram" }), true);
  assert.equal(shouldMountSpectrogram({ page: "project", project: "gavel" }), false);
  assert.equal(shouldMountSpectrogram({ page: "desktop" }), false);
  assert.equal(shouldMountSpectrogram({ page: "boot" }), false);
});
