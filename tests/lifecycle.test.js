import test from "node:test";
import assert from "node:assert/strict";
import { createLifecycleState, readLockShortcut, readScreensaverMinutes, transitionLifecycle } from "../src/system/lifecycle.js";
import { getSystemSoundSettings, playSystemSound, setSystemSoundSettings } from "../src/system/systemAudio.js";

test("lifecycle supports desktop, saver, lock, shutdown, power-on and reboot paths", () => {
  let state = createLifecycleState("DESKTOP");
  state = transitionLifecycle(state, "SCREENSAVER");
  assert.equal(state.current, "SCREENSAVER");
  assert.equal(state.previous, "DESKTOP");
  state = transitionLifecycle(state, "DESKTOP");
  state = transitionLifecycle(state, "LOCKED");
  assert.equal(state.current, "LOCKED");
  state = transitionLifecycle(state, "SHUTDOWN");
  state = transitionLifecycle(state, "OFF");
  state = transitionLifecycle(state, "STARTUP");
  state = transitionLifecycle(state, "INITIALIZING");
  state = transitionLifecycle(state, "DESKTOP");
  assert.deepEqual([state.current, state.previous], ["DESKTOP", "INITIALIZING"]);
});

test("lifecycle rejects unknown states without changing session state", () => {
  const state = createLifecycleState("DESKTOP");
  assert.throws(() => transitionLifecycle(state, "BROKEN"), /Unknown lifecycle state/);
});

test("idle timeout defaults to five minutes and accepts only supported choices", () => {
  const values = new Map();
  const storage = { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
  assert.equal(readScreensaverMinutes(storage), 5);
  storage.setItem("copland-screensaver-minutes-v1", "3");
  assert.equal(readScreensaverMinutes(storage), 3);
  storage.setItem("copland-screensaver-minutes-v1", "2");
  assert.equal(readScreensaverMinutes(storage), 5);
  assert.equal(readLockShortcut(storage), "Alt+Shift+L");
  storage.setItem("copland-lock-shortcut-v1", "Ctrl+Alt+L");
  assert.equal(readLockShortcut(storage), "Ctrl+Alt+L");
});

test("system sound settings clamp volume and playback stays silent without an audio context", () => {
  assert.deepEqual(getSystemSoundSettings(), { enabled: true, volume: 0.42, volumeCustom: false });
  assert.deepEqual(setSystemSoundSettings({ enabled: false, volume: 1.4 }), { enabled: false, volume: 1, volumeCustom: true });
  assert.equal(playSystemSound("ready"), false);
});
