export const APP_ICON_NAMES = Object.freeze([
  "emblem", "launcher", "files", "folder", "document", "terminal", "monitor", "network",
  "sysspectogram", "pentagra", "gavel", "rustcraft", "mail", "data", "media", "settings",
  "wired", "minimize", "maximize", "close", "application",
]);

const APPLICATION_ICONS = Object.freeze({
  menu: "launcher",
  files: "files",
  "file-viewer": "document",
  terminal: "terminal",
  monitor: "monitor",
  network: "network",
  sysspectogram: "sysspectogram",
  pentagra: "pentagra",
  gavel: "gavel",
  rustcraft: "rustcraft",
  mail: "mail",
  data: "data",
  media: "media",
  settings: "settings",
  wired: "wired",
});

export function getIconName(id) {
  return APPLICATION_ICONS[id] ?? (APP_ICON_NAMES.includes(id) ? id : "application");
}
