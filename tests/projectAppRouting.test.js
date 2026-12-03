import test from "node:test";
import assert from "node:assert/strict";
import { PROJECT_APP_LOADERS, getProjectAppLoader } from "../src/projects/projectAppRouting.js";
import { PROJECTS } from "../src/data/projects.js";

test("each project ID lazily loads its own application module", () => {
  assert.deepEqual(Object.keys(PROJECT_APP_LOADERS), Object.keys(PROJECTS));
  const loaders = Object.values(PROJECT_APP_LOADERS);
  assert.equal(new Set(loaders).size, loaders.length);
  for (const id of Object.keys(PROJECTS)) {
    const loader = getProjectAppLoader(id);
    assert.equal(typeof loader, "function");
    assert.match(loader.toString(), new RegExp(`\\./${id}/`));
  }
});

test("unknown app IDs do not fall back to a generic project summary", () => {
  assert.equal(getProjectAppLoader("unknown"), null);
});
