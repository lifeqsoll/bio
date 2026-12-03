import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const [baseCss, appsCss, mainJsx, packageText] = await Promise.all([
  readFile(new URL("../src/styles/base.css", import.meta.url), "utf8"),
  readFile(new URL("../src/styles/apps.css", import.meta.url), "utf8"),
  readFile(new URL("../src/main.jsx", import.meta.url), "utf8"),
  readFile(new URL("../package.json", import.meta.url), "utf8"),
]);
const packageJson = JSON.parse(packageText);

function mediaBlock(css, query) {
  const start = css.indexOf(`@media ${query}`);
  if (start < 0) return "";
  const open = css.indexOf("{", start);
  let depth = 0;
  for (let index = open; index < css.length; index += 1) {
    if (css[index] === "{") depth += 1;
    if (css[index] === "}" && --depth === 0) return css.slice(open + 1, index);
  }
  return "";
}

function tokenValue(css, token) {
  const match = css.match(new RegExp(`${token}:\\s*(\\d+(?:\\.\\d+)?px)`));
  return match ? Number.parseFloat(match[1]) : null;
}

test("desktop typography tokens match the readable Copland target ranges", () => {
  const targets = {
    "--type-nav-label": [16, 20],
    "--type-graph-node": [13, 16],
    "--type-app-title": [14, 16],
    "--type-body": [14, 16],
    "--type-profile": [14, 16],
    "--type-meta": [11, 13],
    "--type-terminal": [14, 16],
    "--type-clock": [18, 22],
  };
  for (const [token, [min, max]] of Object.entries(targets)) {
    const value = tokenValue(baseCss.slice(0, baseCss.indexOf("* {")), token);
    assert.ok(value >= min && value <= max, `${token} should be ${min}–${max}px, got ${value}`);
  }
});

test("desktop selectors consume the tokens while mobile retains its current compact scale", () => {
  for (const token of ["--type-nav-label", "--type-graph-node", "--type-app-title", "--type-body", "--type-profile", "--type-meta", "--type-terminal", "--type-clock"]) {
    assert.match(`${baseCss}\n${appsCss}`, new RegExp(`var\\(${token}\\)`), `${token} is declared but not used`);
  }
  const mobile = mediaBlock(baseCss, "(max-width: 720px)");
  assert.ok(mobile, "expected an existing 720px breakpoint");
  assert.ok(tokenValue(mobile, "--type-nav-label") <= 7, "radial labels should retain their current 7px mobile scale");
  assert.ok(tokenValue(mobile, "--type-graph-node") <= 7, "branch nodes should retain their current 7px mobile scale");
  assert.ok(tokenValue(mobile, "--type-clock") <= 11, "clock should retain its current 11px mobile scale");
  assert.match(mobile, /\.mechanical-eye\s*\{[^}]*\}/s);
  assert.doesNotMatch(mobile, /\.mechanical-eye\s*\{[^}]*--type-/s, "mobile eye geometry must not be changed by typography tokens");
});

test("only the selected Fontsource weights are imported for the added families", () => {
  assert.ok(packageJson.dependencies["@fontsource/rajdhani"]);
  assert.ok(packageJson.dependencies["@fontsource/fira-code"]);
  assert.match(mainJsx, /@fontsource\/rajdhani\/latin-500\.css/);
  assert.match(mainJsx, /@fontsource\/rajdhani\/latin-600\.css/);
  assert.match(mainJsx, /@fontsource\/fira-code\/latin-400\.css/);
  assert.match(mainJsx, /@fontsource\/fira-code\/cyrillic-400\.css/);
  assert.match(mainJsx, /@fontsource\/fira-code\/latin-500\.css/);
  assert.match(mainJsx, /@fontsource\/fira-code\/cyrillic-500\.css/);
  assert.doesNotMatch(mainJsx, /@fontsource\/(?:rajdhani|fira-code)\/(?:devanagari|greek|symbols)/);
  assert.doesNotMatch(mainJsx, /@fontsource\/(?:rajdhani|fira-code)\/(?:latin|cyrillic)-(?:300|700)\.css/);
});
