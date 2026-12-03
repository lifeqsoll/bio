function clamp(value, minimum, maximum) {
  return Math.min(Math.max(value, minimum), Math.max(minimum, maximum));
}

export function rectCenter(rect) {
  return { x: (rect.left + rect.right) / 2, y: (rect.top + rect.bottom) / 2 };
}

function pointOnRectangle(rect, toward) {
  const center = rectCenter(rect);
  const dx = toward.x - center.x;
  const dy = toward.y - center.y;
  if (dx === 0 && dy === 0) return center;
  const halfWidth = Math.max(0.5, (rect.right - rect.left) / 2);
  const halfHeight = Math.max(0.5, (rect.bottom - rect.top) / 2);
  const scale = Math.min(dx === 0 ? Infinity : halfWidth / Math.abs(dx), dy === 0 ? Infinity : halfHeight / Math.abs(dy));
  return { x: center.x + dx * scale, y: center.y + dy * scale };
}

function pointOnEyeEllipse(rect, toward) {
  const center = rectCenter(rect);
  const dx = toward.x - center.x;
  const dy = toward.y - center.y;
  const rx = Math.max(0.5, (rect.right - rect.left) * 0.48);
  const ry = Math.max(0.5, (rect.bottom - rect.top) * 0.48);
  const denominator = Math.sqrt((dx * dx) / (rx * rx) + (dy * dy) / (ry * ry));
  if (!denominator) return center;
  return { x: center.x + dx / denominator, y: center.y + dy / denominator };
}

export function connectionBetweenEyeAndLabel(eyeRect, labelRect) {
  const eyeCenter = rectCenter(eyeRect);
  const labelCenter = rectCenter(labelRect);
  return {
    start: pointOnEyeEllipse(eyeRect, labelCenter),
    end: pointOnRectangle(labelRect, eyeCenter),
  };
}

export function layoutBranches(rootRect, viewport, count, eyeRect = null, avoidRects = []) {
  const width = Math.max(320, viewport.width ?? 1280);
  const height = Math.max(320, viewport.height ?? 800);
  const mobile = width < 600;
  const eye = eyeRect ?? { left: width * 0.43, right: width * 0.57, top: height * 0.36, bottom: height * 0.64 };
  const eyeCenter = rectCenter(eye);
  const rootCenter = rectCenter(rootRect);
  const side = rootCenter.x < eyeCenter.x ? "left" : "right";
  const directionX = side === "left" ? -1 : 1;
  const baseNodeWidth = Math.min(mobile ? 164 : 200, width - (mobile ? 60 : 32));
  const nodeHeight = mobile ? 24 : 30;
  const gap = mobile ? 8 : 9;
  const groupHeight = count * nodeHeight + Math.max(0, count - 1) * gap;
  const marginX = side === "left" ? (mobile ? 46 : 62) : (mobile ? 12 : 16);
  const marginY = mobile ? 70 : 54;
  const horizontalAvailable = side === "left" ? rootRect.left - marginX : width - marginX - rootRect.right;
  const axis = horizontalAvailable >= 130 ? "x" : "y";
  let directionY = rootCenter.y < eyeCenter.y ? -1 : 1;
  let nodeWidth = baseNodeWidth;
  let origin;
  let x;
  let y;

  if (axis === "x") {
    nodeWidth = Math.min(baseNodeWidth, horizontalAvailable - 18);
    origin = { x: directionX < 0 ? rootRect.left : rootRect.right, y: rootCenter.y };
    x = directionX < 0 ? rootRect.left - 18 - nodeWidth : rootRect.right + 18;
    x = clamp(x, marginX, width - nodeWidth - marginX);
    y = clamp(rootCenter.y - groupHeight / 2, marginY, height - groupHeight - marginY);
  } else {
    const upperSpace = eye.top - marginY;
    const lowerSpace = height - eye.bottom - marginY;
    if (directionY < 0 && upperSpace < groupHeight + gap * 2 && lowerSpace > upperSpace) directionY = 1;
    if (directionY > 0 && lowerSpace < groupHeight + gap * 2 && upperSpace > lowerSpace) directionY = -1;
    const maxOnSide = side === "left" ? eyeCenter.x - marginX - 16 : width - eyeCenter.x - marginX - gap - 16;
    nodeWidth = Math.max(Math.min(112, baseNodeWidth), Math.min(baseNodeWidth, maxOnSide));
    origin = { x: rootCenter.x, y: directionY < 0 ? rootRect.top : rootRect.bottom };
    x = side === "left" ? marginX : width - marginX - gap - nodeWidth;
    const eyeClearTop = eye.top - groupHeight - gap * 2;
    const eyeClearBottom = eye.bottom + gap * 2;
    const centeredY = rootCenter.y - groupHeight / 2;
    if (directionY < 0) {
      y = Math.min(centeredY, eyeClearTop, rootRect.top - groupHeight - gap);
    } else {
      y = Math.max(centeredY, eyeClearBottom, rootRect.bottom + gap);
    }
    const overlapsObstacle = (candidateY, obstacle) => x < obstacle.right && x + nodeWidth > obstacle.left && candidateY < obstacle.bottom + gap && candidateY + groupHeight > obstacle.top - gap;
    const obstacles = [...avoidRects].sort((a, b) => directionY < 0 ? a.top - b.top : b.bottom - a.bottom);
    for (let pass = 0; pass < obstacles.length + 1; pass += 1) {
      let shifted = false;
      for (const obstacle of obstacles) {
        if (!overlapsObstacle(y, obstacle)) continue;
        y = directionY < 0 ? obstacle.top - groupHeight - gap : obstacle.bottom + gap;
        shifted = true;
      }
      if (!shifted) break;
    }
    y = clamp(y, marginY, height - groupHeight - marginY);
  }

  const items = Array.from({ length: count }, (_, index) => {
    const itemY = y + index * (nodeHeight + gap);
    return {
      x,
      y: itemY,
      centerX: x + nodeWidth / 2,
      centerY: itemY + nodeHeight / 2,
      endX: axis === "x" ? (directionX < 0 ? x + nodeWidth : x) : directionX < 0 ? x : x + nodeWidth,
      endY: itemY + nodeHeight / 2,
    };
  });
  const dockEdge = width < 720 ? 38 : 48;
  const routeX = axis === "y" ? (side === "left" ? Math.max(dockEdge + 6, x - gap) : Math.min(width, x + nodeWidth + gap)) : null;
  return { side, axis, directionX, directionY, origin, items, nodeWidth, nodeHeight, groupHeight, gap, eyeCenter, routeX };
}
