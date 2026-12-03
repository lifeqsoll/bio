export const LIFECYCLE_STATES = Object.freeze([
  "OFF",
  "STARTUP",
  "INITIALIZING",
  "DESKTOP",
  "SCREENSAVER",
  "LOCKED",
  "SHUTDOWN",
]);

export function createLifecycleState(current = "DESKTOP") {
  if (!LIFECYCLE_STATES.includes(current)) throw new Error(`Unknown lifecycle state: ${current}`);
  return Object.freeze({ current, previous: null, changedAt: Date.now() });
}

export function transitionLifecycle(state, next, now = Date.now()) {
  if (!LIFECYCLE_STATES.includes(next)) throw new Error(`Unknown lifecycle state: ${next}`);
  if (state.current === next) return state;
  return Object.freeze({ current: next, previous: state.current, changedAt: now });
}

export function readScreensaverMinutes(storage) {
  try {
    const stored = storage?.getItem("copland-screensaver-minutes-v1");
    if (stored === null || stored === undefined || stored === "") return 5;
    const value = Number(stored);
    return [0, 1, 3, 5, 10].includes(value) ? value : 5;
  } catch {
    return 5;
  }
}

export function readLockShortcut(storage) {
  try {
    const value = storage?.getItem("copland-lock-shortcut-v1");
    return ["Alt+Shift+L", "Ctrl+Alt+L", "disabled"].includes(value) ? value : "Alt+Shift+L";
  } catch {
    return "Alt+Shift+L";
  }
}
