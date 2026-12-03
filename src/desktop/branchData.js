import { PROFILE } from "../data/profile.js";
import { PROJECTS } from "../data/projects.js";

const contact = Object.fromEntries(PROFILE.contacts.map((item) => [item.id, item]));

const BRANCHES = {
  menu: [
    { id: "profile", label: { en: `PROFILE / ${PROFILE.identity.nickname}`, ru: `ПРОФИЛЬ / ${PROFILE.identity.nickname}` }, target: "profile" },
    { id: "data", label: { en: "DATA / PROJECTS", ru: "ДАННЫЕ / ПРОЕКТЫ" }, target: "data" },
    { id: "mail", label: { en: "MAIL / CONTACTS", ru: "ПОЧТА / КОНТАКТЫ" }, target: "mail" },
    { id: "network", label: { en: "NETWORK GRAPH", ru: "СЕТЕВОЙ ГРАФ" }, target: "network" },
    { id: "terminal", label: { en: "TERMINAL / TTY-1", ru: "ТЕРМИНАЛ / TTY-1" }, target: "terminal" },
    { id: "wired", label: { en: "WIRED TERMINAL", ru: "WIRED TERMINAL" }, target: "wired" },
  ],
  data: [
    { id: "sysspectogram", label: { en: "SysSpectogram", ru: "SysSpectogram" }, target: "sysspectogram" },
    { id: "pentagra", label: { en: "PENTAGRA", ru: "PENTAGRA" }, target: "pentagra" },
    { id: "gavel", label: { en: "Gavel AI", ru: "Gavel AI" }, target: "gavel" },
    { id: "rustcraft", label: { en: "RustCraft-PSP", ru: "RustCraft-PSP" }, target: "rustcraft" },
    { id: "data-index", label: { en: "SKILLS / INDEX", ru: "НАВЫКИ / УКАЗАТЕЛЬ" }, target: "data" },
  ],
  mail: [
    ...["github", "telegram", "x", "email"].map((id) => {
      const item = contact[id];
      return { id, label: { en: `${item.label.en} / ${item.value}`, ru: `${item.label.ru} / ${item.value}` }, href: item.href };
    }),
  ],
  network: [
    { id: "local-graph", label: { en: "LOCAL RELATIONSHIP GRAPH", ru: "ЛОКАЛЬНЫЙ ГРАФ СВЯЗЕЙ" }, target: "network" },
    { id: "sysspectogram-demo", label: { en: `${PROJECTS.sysspectogram.name} LIVE DEMO ↗`, ru: `${PROJECTS.sysspectogram.name} LIVE DEMO ↗` }, href: PROJECTS.sysspectogram.demo.url },
  ],
  terminal: [
    { id: "tty-1", label: { en: "TTY-1 / COMMAND LINE", ru: "TTY-1 / КОМАНДНАЯ СТРОКА" }, target: "terminal" },
    { id: "wired", label: { en: "WIRED TERMINAL / STORY", ru: "WIRED TERMINAL / ИСТОРИЯ" }, target: "wired" },
  ],
};

export function getRadialBranches(rootId, lang = "en") {
  return (BRANCHES[rootId] ?? []).map((item) => ({ ...item, kind: item.href ? "link" : "app", label: item.label[lang] ?? item.label.en }));
}
