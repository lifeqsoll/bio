import test from "node:test";
import assert from "node:assert/strict";
import { getGraphLayout } from "../src/windows/graphLayout.js";

test("the owner node branches to the four portfolio applications", () => {
  const graph = getGraphLayout("lifeqsoll");
  assert.deepEqual(graph.nodes.filter((node) => node.kind === "project").map((node) => node.id), ["sysspectogram", "pentagra", "gavel", "rustcraft"]);
  assert.ok(graph.edges.some(([from, to]) => from === "lifeqsoll" && to === "sysspectogram"));
});

test("expanding a project node grows verified subsystem labels from that node", () => {
  const graph = getGraphLayout("sysspectogram");
  assert.ok(graph.nodes.some((node) => node.id === "sysspectogram" && node.kind === "project"));
  assert.deepEqual(graph.nodes.filter((node) => node.kind === "detail").map((node) => node.label), ["Python host + ML", "Rust agent", "guard-core", "Control Center", "Fleet"]);
  assert.ok(graph.edges.every(([from, to]) => from !== "lifeqsoll" || to === "sysspectogram"));
  assert.ok(graph.edges.some(([from, to]) => from === "sysspectogram" && to === graph.nodes.find((node) => node.kind === "detail").id));
});
