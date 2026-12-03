export const BOOT_STORAGE_KEY = "wired-os-boot-complete-v1";

export function getBrowserStorage(windowLike = globalThis.window) {
  try {
    return windowLike?.localStorage ?? null;
  } catch {
    return null;
  }
}

export function shouldShowBoot(storage, _reducedMotion, force = false) {
  if (force) return true;
  try {
    return storage?.getItem(BOOT_STORAGE_KEY) !== "1";
  } catch {
    return true;
  }
}

export function markBootComplete(storage) {
  try {
    storage?.setItem(BOOT_STORAGE_KEY, "1");
  } catch {
    // The current visit can still continue when browser storage is unavailable.
  }
}

export function getAnimationPolicy({ visible, reducedMotion }) {
  if (!visible) return "paused";
  if (reducedMotion) return "static";
  return "continuous";
}
