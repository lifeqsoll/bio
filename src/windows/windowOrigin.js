function finite(value) {
  return Number.isFinite(Number(value)) ? Number(value) : null;
}

export function getRailOrigin(appId, anchors) {
  const anchor = anchors instanceof Map ? anchors.get(appId) : anchors?.[appId];
  if (!anchor) return null;
  const rect = typeof anchor.getBoundingClientRect === "function" ? anchor.getBoundingClientRect() : anchor;
  const x = finite(rect.x ?? rect.left);
  const y = finite(rect.y ?? rect.top);
  const width = finite(rect.width);
  const height = finite(rect.height);
  if (x === null || y === null || width === null || height === null || width <= 0 || height <= 0) return null;
  return { x, y, width, height };
}
