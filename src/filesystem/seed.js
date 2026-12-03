import { PROJECTS } from "../data/projects.js";
import { getProjectDocuments } from "../data/projectDocuments.js";
import { getProfileDocuments } from "../data/profileDocuments.js";
import { PROFILE } from "../data/profile.js";
import { WIRED_STORY } from "../wired/story.js";

export const HOME_PATH = `/home/${PROFILE.identity.nickname}`;
export const VFS_STORAGE_KEY = "copland-vfs-v1";
export const VFS_SCHEMA_VERSION = 2;

const directory = (readOnly = false) => ({ type: "directory", readOnly });
const file = (content, mimeType = "text/markdown") => ({ type: "file", content, mimeType, readOnly: true });
const shortcut = (appId, description) => ({ type: "shortcut", appId, description, readOnly: true, mimeType: "application/x-copland-shortcut" });
const documentsAsNodes = (documents, prefix) => Object.fromEntries(documents.map((item) => [
  `${prefix}/${item.name}`,
  file(item.content, item.mimeType),
]));

const projectNodes = Object.values(PROJECTS).flatMap((project) => [
  [`${HOME_PATH}/Projects/${project.folderName}`, directory(true)],
  ...getProjectDocuments(project.id).map((item) => [
    `${HOME_PATH}/Projects/${project.folderName}/${item.name}`,
    file(item.content, item.mimeType),
  ]),
]);

export const BUILTIN_NODES = Object.freeze({
  "/": directory(true),
  "/bin": directory(true),
  "/bin/kitty": shortcut("terminal", "Open the virtual Kitty-inspired terminal."),
  "/bin/files": shortcut("files", "Open Copland File Navigator."),
  "/bin/monitor": shortcut("monitor", "Open Copland System Monitor."),
  "/bin/sysspectogram": shortcut("sysspectogram", "Open the local SysSpectogram demonstration."),
  "/bin/penta": shortcut("pentagra", "Open the local PENTAGRA demonstration."),
  "/bin/gavel": shortcut("gavel", "Open the local Gavel AI demonstration."),
  "/bin/rustcraft": shortcut("rustcraft", "Open the RustCraft-PSP concept viewer."),
  "/etc": directory(true),
  "/etc/hostname": file("wired\n", "text/plain"),
  "/etc/os-release": file("NAME=\"Copland OS Enterprise\"\nID=copland-browser\nVERSION=\"0.1.0\"\nPRETTY_NAME=\"Copland OS Enterprise (browser simulation)\"\nVIRTUAL=1\n", "text/plain"),
  "/etc/copland.conf": file(`computer = NAVI\nos = Copland OS Enterprise\nhostname = wired\nuser = ${PROFILE.identity.nickname}\nnetwork = fictional / simulated\nvfs = browser-local\nexternal_scanning = disabled\n`),
  "/proc": directory(true),
  "/proc/copland": file(JSON.stringify({ computer: "NAVI", os: "Copland OS Enterprise", runtime: "browser", hostCommands: false, externalNetworkSimulation: false }, null, 2), "application/json"),
  "/proc/uptime": file("0.0 0.0\n", "text/plain"),
  "/var": directory(true),
  "/var/log": directory(true),
  "/var/log/boot.log": file("Copland OS Enterprise virtual boot log. New boot records are appended during the browser session.\n", "text/plain"),
  "/var/log/system.log": file("Copland OS Enterprise local event log. Window, VFS and application events are recorded in this browser.\n", "text/plain"),
  "/var/log/wired.log": file("Wired is fictional in this interface. No external host discovery is performed.\n", "text/plain"),
  "/var/log/applications.log": file("Application lifecycle records are generated locally when apps open, focus, minimize, restore or close.\n", "text/plain"),
  "/home": directory(true),
  [HOME_PATH]: directory(false),
  [`${HOME_PATH}/Desktop`]: directory(false),
  [`${HOME_PATH}/Desktop/File-Navigator.desktop`]: shortcut("files", "Copland File Navigator"),
  [`${HOME_PATH}/Desktop/Terminal.desktop`]: shortcut("terminal", "Kitty-inspired virtual terminal"),
  [`${HOME_PATH}/Desktop/System-Monitor.desktop`]: shortcut("monitor", "Copland System Monitor"),
  [`${HOME_PATH}/Desktop/SysSpectogram.desktop`]: shortcut("sysspectogram", "Linux host telemetry project demonstration"),
  [`${HOME_PATH}/Desktop/PENTAGRA.desktop`]: shortcut("pentagra", "Local infrastructure audit workspace demonstration"),
  [`${HOME_PATH}/Desktop/Gavel-AI.desktop`]: shortcut("gavel", "Prepared image-analysis demonstration"),
  [`${HOME_PATH}/Desktop/RustCraft-PSP.desktop`]: shortcut("rustcraft", "Browser-only voxel concept illustration"),
  [`${HOME_PATH}/Documents`]: directory(false),
  ...documentsAsNodes(getProfileDocuments(), `${HOME_PATH}/Documents`),
  [`${HOME_PATH}/Projects`]: directory(true),
  ...Object.fromEntries(projectNodes),
  [`${HOME_PATH}/Media`]: directory(false),
  [`${HOME_PATH}/Media/README.md`]: file("# Local media\n\nNo audio source is configured in this build. The media player remains unavailable until a source is explicitly configured. No track is fetched automatically.\n"),
  [`${HOME_PATH}/Downloads`]: directory(false),
  [`${HOME_PATH}/.wired`]: directory(true),
  [`${HOME_PATH}/.wired/hints`]: directory(true),
  ...Object.fromEntries(WIRED_STORY.levels.map((item) => [item.hintPath, file(`EN\n${item.hint.en}\n\nRU\n${item.hint.ru}\n`)])),
  [`${HOME_PATH}/.wired/signal.hex`]: file("4e415649 2f20 5749524544 2f20 454d4f53454e534549", "text/plain"),
  [`${HOME_PATH}/.wired/readme.txt`]: file("If the signal has a shape, the empty interval is part of it.\n", "text/plain"),
});

export function getBuiltinNodes() {
  return BUILTIN_NODES;
}
