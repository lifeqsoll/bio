import test from "node:test";
import assert from "node:assert/strict";
import { assets, services, findings, evidence, auditHistory, reports, getRelationships, workspacePolicy } from "../src/projects/pentagra/demoData.js";
import { getGraphLayout } from "../src/projects/pentagra/graphLayout.js";

test("PENTAGRA workspace records have stable fixture IDs and relationships", () => {
  const first = getRelationships("asset-edge-node");
  assert.deepEqual(first, getRelationships("asset-edge-node"));
  assert.ok(first.length >= 2);
  assert.ok(first.every(([left, right]) => left === "asset-edge-node" || right === "asset-edge-node"));
  assert.equal(new Set([...assets, ...services, ...findings].map((item) => item.id)).size, assets.length + services.length + findings.length);
  assert.deepEqual(getRelationships("missing-node"), []);
});

test("evidence provenance, audits and reports remain explicitly synthetic", () => {
  assert.ok(evidence.length > 0);
  assert.ok(evidence.every((item) => item.synthetic === true && item.provenance === "prepared-demo-fixture"));
  assert.ok(auditHistory.every((item) => item.synthetic === true));
  assert.ok(reports.every((item) => item.synthetic === true));
  assert.ok(assets.every((item) => item.synthetic === true));
});

test("workspace policy cannot run scans, external tools, or target connections", () => {
  assert.deepEqual(workspacePolicy, { mode: "prepared-local-only", scanning: false, externalTools: false, targetConnections: false });
  assert.equal(Object.hasOwn(workspacePolicy, "execute"), false);
  assert.equal(Object.hasOwn(workspacePolicy, "scan"), false);
});

test("graph positions stay stable and bounded for each prepared node", () => {
  const first = getGraphLayout();
  assert.deepEqual(getGraphLayout(), first);
  assert.ok(first.nodes.every(({ x, y }) => x >= 0 && x <= 720 && y >= 0 && y <= 380));
  assert.ok(first.edges.every(([a, b]) => first.nodes.some(({ id }) => id === a) && first.nodes.some(({ id }) => id === b)));
});
