import test from "node:test";
import assert from "node:assert/strict";
import { getProjectDocuments } from "../src/data/projectDocuments.js";
import { PROJECTS } from "../src/data/projects.js";
import { BUILTIN_NODES } from "../src/filesystem/seed.js";
import { APP_REGISTRY } from "../src/windows/apps.js";

function document(documents, name) {
  const match = documents.find((item) => item.name === name);
  assert.ok(match, `missing generated ${name}`);
  return match.content;
}

test("project documents keep RustCraft current foundations, current work, and roadmap goals distinct", () => {
  const project = PROJECTS.rustcraft;
  const documents = getProjectDocuments("rustcraft");
  const readme = document(documents, "README.md");
  const roadmap = document(documents, "ROADMAP.md");

  assert.ok(readme.includes(project.currentWork.en));
  assert.ok(readme.includes(project.implemented[0].en));
  assert.ok(roadmap.includes(project.goals[0].en));
  assert.equal(readme.includes("redstone is implemented"), false);
  assert.deepEqual(new Set(documents.map((item) => item.name)), new Set(project.documents));
});

test("project records, launcher metadata, and the virtual README use the same source content", () => {
  for (const [id, project] of Object.entries(PROJECTS)) {
    const generated = document(getProjectDocuments(id), "README.md");
    const app = APP_REGISTRY.find((item) => item.id === id);
    const path = `/home/emosensei/Projects/${project.folderName}/README.md`;

    assert.equal(BUILTIN_NODES[path].content, generated, `${id} VFS README drifted`);
    assert.equal(app.repo, project.repository, `${id} repository link drifted`);
    assert.equal(app.summaryByLocale.en, project.purpose.en, `${id} launcher summary drifted`);
    assert.match(generated, new RegExp(project.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  }
});
