const FULL_CLIP = "polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)";
const LEFT_RAIL_CLIP = "polygon(0% 47%, 4% 49%, 4% 51%, 0% 53%)";
const DEFAULT_EASING = "cubic-bezier(0.22, 1, 0.36, 1)";
const MIN_SCALE = 0.001;

function finite(value, fallback = 0) {
  return Number.isFinite(Number(value)) ? Number(value) : fallback;
}

function normalizedRect(rect = {}) {
  const x = finite(rect.x ?? rect.left);
  const y = finite(rect.y ?? rect.top);
  const width = Math.max(1, Math.abs(finite(rect.width, 1)));
  const height = Math.max(1, Math.abs(finite(rect.height, 1)));
  return { x, y, width, height };
}

function format(value) {
  const safe = finite(value);
  const rounded = Math.round(safe * 10000) / 10000;
  return Object.is(rounded, -0) ? "0" : String(rounded);
}

function transformFromSmallToLarge(small, large) {
  return `translate(${format(small.x - large.x)}px, ${format(small.y - large.y)}px) scale(${format(Math.max(MIN_SCALE, small.width / large.width))}, ${format(Math.max(MIN_SCALE, small.height / large.height))})`;
}

function transformFromLargeToSmall(large, small) {
  return `translate(${format(small.x - large.x)}px, ${format(small.y - large.y)}px) scale(${format(Math.max(MIN_SCALE, small.width / large.width))}, ${format(Math.max(MIN_SCALE, small.height / large.height))})`;
}

function identityTransform() {
  return "translate(0px, 0px) scale(1, 1)";
}

function collapseTarget(rect) {
  return { x: rect.x, y: rect.y + rect.height / 2, width: 1, height: 1 };
}

/** Convert a DOM rectangle to coordinates local to the supplied viewport origin. */
export function rectToViewport(rect, viewportRect = {}) {
  const value = normalizedRect(rect);
  return {
    x: value.x - finite(viewportRect.x ?? viewportRect.left),
    y: value.y - finite(viewportRect.y ?? viewportRect.top),
    width: value.width,
    height: value.height,
  };
}

export function getWindowMotionDuration(reducedMotion = false) {
  return reducedMotion ? 0 : 320;
}

export function createMotionTokenRegistry() {
  let sequence = 0;
  const active = new Map();
  return {
    begin(id) {
      const token = ++sequence;
      active.set(id, token);
      return token;
    },
    isCurrent(id, token) {
      return active.get(id) === token;
    },
    cancel(id) {
      active.delete(id);
    },
  };
}

/** Return deterministic Web Animations API keyframes for a Copland window transition. */
export function getWindowMotion({ kind, fromRect, toRect, reducedMotion = false } = {}) {
  const from = normalizedRect(fromRect);
  const to = toRect ? normalizedRect(toRect) : collapseTarget(from);
  const duration = getWindowMotionDuration(reducedMotion);
  const timing = { duration, easing: DEFAULT_EASING, fill: "both" };
  const base = { transformOrigin: "top left", opacity: 1 };

  if (reducedMotion || !["open", "minimize", "restore", "close", "maximize"].includes(kind)) {
    return { keyframes: [{ ...base, transform: identityTransform(), clipPath: FULL_CLIP }], timing };
  }

  if (kind === "minimize" || kind === "close") {
    const target = kind === "close" && !toRect ? collapseTarget(from) : to;
    return {
      keyframes: [
        { ...base, transform: identityTransform(), clipPath: FULL_CLIP },
        { ...base, transform: transformFromLargeToSmall(from, target), clipPath: LEFT_RAIL_CLIP, opacity: 0.86 },
      ],
      timing,
    };
  }

  if (kind === "restore") {
    return {
      keyframes: [
        { ...base, transform: transformFromSmallToLarge(from, to), clipPath: LEFT_RAIL_CLIP, opacity: 0.86 },
        { ...base, transform: identityTransform(), clipPath: FULL_CLIP },
      ],
      timing,
    };
  }

  // Open and maximize start at their source rectangle and settle at identity.
  return {
    keyframes: [
      { ...base, transform: transformFromSmallToLarge(from, to), clipPath: FULL_CLIP, opacity: 0.86 },
      { ...base, transform: identityTransform(), clipPath: FULL_CLIP },
    ],
    timing,
  };
}
