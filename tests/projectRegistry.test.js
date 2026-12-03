import test from "node:test";
import assert from "node:assert/strict";
import { getProject, PROJECTS } from "../src/data/projects.js";

const text = (items, locale = "en") => items.map((item) => typeof item === "string" ? item : item[locale]).join(" ");

test("project registry contains the four audited repositories and source revisions", () => {
  assert.deepEqual(Object.keys(PROJECTS).sort(), ["gavel", "pentagra", "rustcraft", "sysspectogram"]);
  assert.equal(PROJECTS.sysspectogram.repository, "https://github.com/lifeqsoll/SysSpectogram");
  assert.equal(PROJECTS.sysspectogram.revision, "9684c417d4d5c479ea0f8fda15e15232d9e6cb95");
  assert.equal(PROJECTS.pentagra.repository, "https://github.com/lifeqsoll/pentagra");
  assert.equal(PROJECTS.pentagra.revision, "8bc21a6ad818bee8d3b0a3d421e7cb2aea64ed7a");
  assert.equal(PROJECTS.gavel.repository, "https://github.com/lifeqsoll/gavel-ai");
  assert.equal(PROJECTS.gavel.revision, "3592f522fd9a7d4d5a834d2a270ad1e4e16c0bd");
  assert.equal(PROJECTS.rustcraft.repository, "https://github.com/lifeqsoll/rustcraft-psp");
  assert.equal(PROJECTS.rustcraft.revision, "887dec61ff30afabc86e1f92986b27c0382bdc88");
  assert.equal(getProject("gavel"), PROJECTS.gavel);
  assert.equal(getProject("unknown-project"), null);
});

test("SysSpectogram data preserves the Python, optional model, Rust agent, and guard-core boundaries", () => {
  const project = PROJECTS.sysspectogram;
  assert.match(project.purpose.en, /self-hosted Linux.*host guard/i);
  assert.match(text(project.implemented), /Python.*canonical.*CSV/i);
  assert.match(text(project.implemented), /0\.6.*CNN.*0\.4.*Isolation Forest/i);
  assert.match(text(project.limitations), /missing.*model.*metrics-only/i);
  assert.match(text(project.architecture), /Rust agent.*does not replace.*Python.*ML/i);
  assert.equal(project.demo.url, "https://lifeqsoll.github.io/SysSpectogram/demo/");
  assert.equal(project.demo.dataKind, "synthetic");
});

test("PENTAGRA describes authorized Go assessment while keeping its portfolio demo local", () => {
  const project = PROJECTS.pentagra;
  assert.match(project.currentWork.en, /Go-based framework.*authorized penetration testing/i);
  assert.match(project.currentWork.en, /knowledge graph/i);
  assert.match(text(project.implemented), /Cobra.*Bubble Tea.*SQLite.*Sigma\.js/i);
  assert.match(text(project.limitations), /portfolio workspace uses only prepared synthetic/i);
  assert.equal(project.demo.dataKind, "synthetic");
});

test("Gavel remains a prototype with layered signals and no definitive authenticity verdict", () => {
  const project = PROJECTS.gavel;
  assert.equal(project.license, "Apache-2.0");
  assert.match(project.currentWork.en, /prototype/i);
  assert.match(text(project.implemented), /frozen.*CLIP ViT-L\/14/i);
  assert.match(text(project.architecture), /anatomy.*artifact.*geometry.*lighting/i);
  assert.match(text(project.limitations), /do not prove image authenticity.*manual review/i);
  assert.equal(project.demo.dataKind, "prepared-results");
});

test("RustCraft keeps its PSP gameplay target separate from early implemented foundations", () => {
  const project = PROJECTS.rustcraft;
  assert.match(project.status.en, /not playable/i);
  assert.match(project.currentWork.en, /full-featured Rust port.*Minecraft 1\.5\.2.*Sony PSP/i);
  assert.match(project.currentWork.en, /target/i);
  assert.match(text(project.implemented), /no_std/i);
  assert.match(text(project.implemented), /generational chunk/i);
  assert.match(text(project.implemented), /desktop\/headless runner/i);
  assert.match(text(project.goals), /gameplay parity/i);
  assert.match(text(project.goals), /redstone/i);
  assert.match(text(project.goals), /virtually infinite.*procedural/i);
  assert.match(text(project.limitations), /no complete.*playable/i);
  assert.equal(project.demo.dataKind, "concept-illustration");
});
