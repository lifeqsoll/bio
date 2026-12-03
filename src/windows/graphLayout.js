import { PROFILE } from "../data/profile.js";
import { PROJECTS as PROJECT_DATA } from "../data/projects.js";
import { HOME_PATH } from "../filesystem/seed.js";

const OWNER_ID = PROFILE.identity.username;

const PROJECTS = [
  { id: "sysspectogram", label: "SysSpectogram", kind: "project", x: 100, y: 350 },
  { id: "pentagra", label: "PENTAGRA", kind: "project", x: 270, y: 350 },
  { id: "gavel", label: "Gavel AI", kind: "project", x: 440, y: 350 },
  { id: "rustcraft", label: "RustCraft-PSP", kind: "project", x: 610, y: 350 },
];

const DETAILS = {
  sysspectogram: ["Python host + ML", "Rust agent", "guard-core", "Control Center", "Fleet"],
  pentagra: ["Go CLI", "Bubble Tea TUI", "SQLite history", "Embedded dashboard"],
  gavel: ["OpenCLIP signal", "Anatomy signals", "Artifact signals", "Geometry signals", "Fusion A / EvidenceProtocol"],
  rustcraft: ["PSP platform", "Rust workspace", "Partial scene/player", "Roadmap goals"],
};

const DETAIL_X = [80, 220, 360, 500, 640];

export function getGraphLayout(expandedId = OWNER_ID) {
  const navi = { id: "navi", label: "NAVI", kind: "system", x: 180, y: 155 };
  const owner = { id: OWNER_ID, label: PROFILE.identity.username, kind: "identity", x: 420, y: 155 };
  if (!DETAILS[expandedId]) {
    return {
      nodes: [navi, owner, ...PROJECTS],
      edges: [["navi", OWNER_ID], ...PROJECTS.map((project) => [OWNER_ID, project.id])],
    };
  }

  const focusedProject = { ...PROJECTS.find((project) => project.id === expandedId), x: 360, y: 250 };
  const focusedNavi = { ...navi, x: 180, y: 80 };
  const focusedOwner = { ...owner, x: 420, y: 80 };
  const detailNodes = DETAILS[expandedId].map((label, index, list) => ({
    id: `${expandedId}::${index}`,
    parentId: expandedId,
    label,
    kind: "detail",
    x: list.length === 1 ? 360 : DETAIL_X[Math.round(index * (DETAIL_X.length - 1) / (list.length - 1))],
    y: 385,
  }));
  return {
    nodes: [focusedNavi, focusedOwner, focusedProject, ...detailNodes],
    edges: [["navi", OWNER_ID], [OWNER_ID, expandedId], ...detailNodes.map((node) => [expandedId, node.id])],
  };
}

export function getProjectFolder(id) {
  return `${HOME_PATH}/Projects/${PROJECT_DATA[id]?.folderName ?? ""}`;
}
