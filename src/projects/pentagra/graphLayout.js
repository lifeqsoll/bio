import { assets, findings, getRelationships, services } from "./demoData.js";

const fixedNodes = [
  { id: "workspace-root", type: "workspace", label: "PENTAGRA", x: 48, y: 180 },
  ...assets.map((item, index) => ({ id: item.id, type: item.type, label: ["edge", "vault", "ops"][index], x: 172, y: [70, 180, 290][index] })),
  ...services.map((item, index) => ({ id: item.id, type: item.type, label: ["portal", "inventory", "review"][index], x: 330, y: [65, 180, 295][index] })),
  ...findings.map((item, index) => ({ id: item.id, type: item.type, label: ["session policy", "boundary note", "retention"][index], x: 506, y: [70, 180, 290][index] })),
];

const fixtureEdges = [
  ...assets.map(({ id }) => ["workspace-root", id]),
  ...assets.flatMap(({ id }) => getRelationships(id)),
  ...services.flatMap(({ id }) => getRelationships(id)),
];
const key = (edge) => edge.slice().sort().join("|");
const fixedEdges = [...new Map(fixtureEdges.map((edge) => [key(edge), edge])).values()];

export function getGraphLayout() {
  return { nodes: fixedNodes.map((node) => ({ ...node })), edges: fixedEdges.map((edge) => [...edge]) };
}
