import { PROJECTS } from "../data/projects.js";

const projectApp = (id, title, symbol, size) => {
  const project = PROJECTS[id];
  return {
    id,
    title,
    kind: "project",
    symbol,
    size,
    summary: project.purpose.en,
    summaryByLocale: { en: project.purpose.en, ru: project.purpose.ru },
    repo: project.repository,
    demo: project.demo.url,
  };
};

export const APP_REGISTRY = [
  { id: "menu", title: "MENU", kind: "system", symbol: "launcher", size: { width: 540, height: 390 }, summary: "Application launcher" },
  { id: "files", title: "COPLAND FILE NAVIGATOR", kind: "system", symbol: "files", size: { width: 860, height: 560 }, summary: "Shared browser-local virtual filesystem" },
  { id: "file-viewer", title: "DOCUMENT VIEWER", kind: "system", symbol: "document", size: { width: 700, height: 540 }, summary: "Text, Markdown, JSON and image viewer" },
  { id: "terminal", title: "KITTY / TTY-1", kind: "system", symbol: "terminal", size: { width: 700, height: 470 }, summary: "Safe browser-local command interface" },
  { id: "monitor", title: "SYSTEM MONITOR", kind: "system", symbol: "monitor", size: { width: 780, height: 540 }, summary: "Virtual processes, logs and browser measurements" },
  { id: "media", title: "MEDIA PLAYER", kind: "system", symbol: "media", size: { width: 520, height: 360 }, summary: "Configured local media playback" },
  { id: "profile", title: "USER RECORD", kind: "system", symbol: "emblem", size: { width: 560, height: 470 }, summary: "Public identity, interests and achievements" },
  { id: "data", title: "DATA / INDEX", kind: "system", symbol: "data", size: { width: 720, height: 510 }, summary: "Skills, projects and verified information" },
  { id: "mail", title: "MAIL / CONTACT", kind: "system", symbol: "mail", size: { width: 520, height: 420 }, summary: "Public contact links" },
  { id: "network", title: "NETWORK CONNECT", kind: "system", symbol: "network", size: { width: 720, height: 500 }, summary: "Local relationship graph" },
  { id: "settings", title: "SYSTEM SETTINGS", kind: "system", symbol: "settings", size: { width: 520, height: 480 }, summary: "Interface and local preferences" },
  projectApp("sysspectogram", "SYS.SPECTOGRAM", "sysspectogram", { width: 780, height: 540 }),
  projectApp("pentagra", "PENTAGRA", "pentagra", { width: 760, height: 540 }),
  projectApp("gavel", "GAVEL AI", "gavel", { width: 720, height: 520 }),
  projectApp("rustcraft", "RUSTCRAFT-PSP", "rustcraft", { width: 760, height: 540 }),
  { id: "wired", title: "WIRED TERMINAL", kind: "story", symbol: "wired", size: { width: 650, height: 470 }, summary: "A local narrative connection" },
];

export function getApp(appId) {
  return APP_REGISTRY.find((app) => app.id === appId) ?? null;
}
