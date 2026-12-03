import test from "node:test";
import assert from "node:assert/strict";
import { getRadialBranches } from "../src/desktop/branchData.js";
import { connectionBetweenEyeAndLabel, layoutBranches } from "../src/desktop/branchLayout.js";

test("eye navigation labels expose the real apps and projects as branch leaves", () => {
  assert.deepEqual(getRadialBranches("data", "en").filter((item) => item.kind === "app").map((item) => item.target), ["sysspectogram", "pentagra", "gavel", "rustcraft", "data"]);
  assert.ok(getRadialBranches("mail", "ru").some((item) => item.label.startsWith("Telegram") && item.href === "https://t.me/emosensei"));
  assert.ok(getRadialBranches("terminal", "en").some((item) => item.target === "terminal"));
});

test("a category left of the eye grows outward and node connectors meet exact label edges", () => {
  const eye = { left: 500, right: 760, top: 240, bottom: 500 };
  const category = { left: 200, right: 310, top: 175, bottom: 205 };
  const layout = layoutBranches(category, { width: 1280, height: 720 }, 4, eye);
  assert.equal(layout.side, "left");
  assert.equal(layout.axis, "x");
  assert.equal(layout.origin.x, category.left);
  assert.ok(layout.items.every((item) => item.x + layout.nodeWidth <= layout.origin.x));
  assert.ok(layout.items.every((item) => item.endX === item.x + layout.nodeWidth));
  assert.ok(layout.items.every((item) => item.y >= 70 && item.y + layout.nodeHeight <= 650));
});

test("a narrow mobile viewport adapts to an outward vertical branch that stays outside the eye", () => {
  const eye = { left: 104, right: 330, top: 305, bottom: 521 };
  const category = { left: 45, right: 125, top: 344, bottom: 370 };
  const layout = layoutBranches(category, { width: 390, height: 844 }, 4, eye);
  assert.equal(layout.side, "left");
  assert.equal(layout.axis, "y");
  assert.equal(layout.directionY, -1);
  assert.ok(layout.items.every((item) => item.x + layout.nodeWidth <= layout.eyeCenter.x));
  assert.ok(layout.items.every((item) => item.y + layout.nodeHeight <= eye.top));
  assert.ok(layout.items.at(-1).y + layout.nodeHeight <= category.top);
  assert.ok(layout.items.every((item) => item.endY === item.centerY));
  assert.ok(layout.items.every((item) => item.x >= 46 && item.y >= 70 && item.y + layout.nodeHeight <= 774));
});

test("vertical branches avoid other navigation labels and UI panels", () => {
  const eye = { left: 104, right: 330, top: 305, bottom: 521 };
  const category = { left: 45, right: 112, top: 354, bottom: 380 };
  const menu = { left: 122, right: 210, top: 245, bottom: 271 };
  const identity = { left: 50, right: 250, top: 13, bottom: 95 };
  const layout = layoutBranches(category, { width: 390, height: 844 }, 4, eye, [menu, identity]);
  for (const item of layout.items) {
    for (const obstacle of [menu, identity]) {
      const overlaps = item.x < obstacle.right && item.x + layout.nodeWidth > obstacle.left && item.y < obstacle.bottom && item.y + layout.nodeHeight > obstacle.top;
      assert.equal(overlaps, false);
    }
  }
  assert.ok(layout.items.at(-1).y + layout.nodeHeight <= menu.top - layout.gap);
});

test("vertical branch wires attach to the outward edge of each child", () => {
  const eye = { left: 104, right: 330, top: 305, bottom: 521 };
  const category = { left: 45, right: 112, top: 354, bottom: 380 };
  const layout = layoutBranches(category, { width: 390, height: 844 }, 4, eye);
  assert.equal(layout.axis, "y");
  assert.ok(layout.routeX > 38 && layout.routeX < layout.items[0].x);
  assert.ok(layout.items.every((item) => item.endX === item.x));
  assert.ok(layout.items.every((item) => item.endY === item.centerY));
});

test("right-side vertical branches leave room for their wire trunk at the viewport edge", () => {
  const eye = { left: 104, right: 330, top: 305, bottom: 521 };
  const category = { left: 234, right: 310, top: 565, bottom: 591 };
  const width = 390;
  const layout = layoutBranches(category, { width, height: 844 }, 5, eye);
  assert.equal(layout.side, "right");
  assert.equal(layout.axis, "y");
  assert.ok(layout.items.every((item) => item.x > layout.eyeCenter.x));
  assert.ok(layout.items.every((item) => item.x + layout.nodeWidth < layout.routeX));
  assert.ok(layout.routeX <= width - 12);
});

test("lower categories place the full child group below its label and the eye", () => {
  const eye = { left: 104, right: 330, top: 305, bottom: 521 };
  const category = { left: 250, right: 330, top: 570, bottom: 596 };
  const layout = layoutBranches(category, { width: 390, height: 844 }, 5, eye);
  assert.equal(layout.directionY, 1);
  assert.ok(layout.items[0].y >= category.bottom);
  assert.ok(layout.items[0].y >= eye.bottom);
  assert.ok(layout.items.at(-1).y + layout.nodeHeight <= 774);
});

test("eye-to-category connector endpoints touch the eye ellipse and label rectangle", () => {
  const eye = { left: 100, right: 300, top: 100, bottom: 300 };
  const label = { left: 350, right: 450, top: 160, bottom: 190 };
  const line = connectionBetweenEyeAndLabel(eye, label);
  assert.ok(Math.abs(((line.start.x - 200) / 96) ** 2 + ((line.start.y - 200) / 96) ** 2 - 1) < 1e-8);
  assert.equal(line.end.x, label.left);
  assert.ok(line.end.y > label.top && line.end.y < label.bottom);
});
