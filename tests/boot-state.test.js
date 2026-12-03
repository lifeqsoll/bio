import test from "node:test";
import assert from "node:assert/strict";
import { getBrowserStorage, markBootComplete, shouldShowBoot } from "../src/boot/bootState.js";

function memoryStorage(initial = null) {
  let value = initial;
  return {
    getItem: () => value,
    setItem: (_key, next) => { value = next; },
    read: () => value,
  };
}

test("shows boot on first visit and remembers completion", () => {
  const storage = memoryStorage();
  assert.equal(shouldShowBoot(storage, false), true);
  markBootComplete(storage);
  assert.equal(shouldShowBoot(storage, false), false);
  assert.equal(shouldShowBoot(storage, false, true), true);
});

test("storage failures do not prevent boot or session completion", () => {
  const brokenStorage = {
    getItem() { throw new Error("storage blocked"); },
    setItem() { throw new Error("storage blocked"); },
  };
  assert.equal(shouldShowBoot(brokenStorage, false), true);
  assert.doesNotThrow(() => markBootComplete(brokenStorage));
});

test("a blocked localStorage property is treated as unavailable", () => {
  const windowLike = Object.defineProperty({}, "localStorage", {
    get() { throw new Error("storage blocked"); },
  });
  assert.equal(shouldShowBoot(getBrowserStorage(windowLike), false), true);
});
