import test from "node:test";
import assert from "node:assert/strict";
import { color, COPLAND_COMPACT_LOGO, COPLAND_LOGO, layoutWithCoplandLogo, terminalCellWidth } from "../src/terminal/rendering.js";

test("terminal cell width ignores ANSI and combining marks, and counts wide glyphs", () => {
  assert.equal(terminalCellWidth(color("é◉猫", "name")), 4);
  assert.equal(terminalCellWidth("Русский"), 7);
});

test("fetch layout places the eye beside profile data on wide TTYs", () => {
  const layout = layoutWithCoplandLogo(["USER@WIRED", "SYSTEM: COPLAND"], 120);
  const rows = layout.split("\n");
  assert.equal(rows.length, COPLAND_LOGO.length);
  assert.ok(rows[0].includes("USER@WIRED"));
  assert.ok(terminalCellWidth(rows[0].slice(0, rows[0].indexOf("USER@WIRED"))) >= Math.max(...COPLAND_LOGO.map(terminalCellWidth)));
});

test("fetch layout stacks its compact eye above profile data on narrow TTYs", () => {
  const layout = layoutWithCoplandLogo(["USER@WIRED", "ПРОФИЛЬ"], 40).split("\n");
  assert.deepEqual(layout.slice(0, COPLAND_COMPACT_LOGO.length).map((line) => line.replace(/\u001b\[[0-?]*[ -/]*[@-~]/g, "")), [...COPLAND_COMPACT_LOGO]);
  assert.equal(layout[COPLAND_COMPACT_LOGO.length + 1], "USER@WIRED");
  assert.ok(layout.includes("ПРОФИЛЬ"));
});
