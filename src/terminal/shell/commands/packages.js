import { PROJECTS } from "../../../data/projects.js";
import { APP_REGISTRY } from "../../../windows/apps.js";
import { defineCommand, fail, localeOf } from "./shared.js";

function packageIndex() {
  const entries = [{ name: "copland-os", version: "browser-local", title: "Copland OS Enterprise", kind: "virtual system", summary: "Browser-local desktop simulation; no host packages are managed." }];
  for (const app of APP_REGISTRY) {
    if (app.id === "menu") continue;
    const project = PROJECTS[app.id];
    const name = project?.id === "sysspectogram" ? "sys.spectogram" : `copland-${app.id}`;
    entries.push({
      name,
      version: project ? (project.release.version ?? "development") : "browser-local",
      title: project?.name ?? app.title,
      kind: project ? "project application" : "system application",
      summary: app.summary,
      project,
    });
  }
  return entries;
}

function packageInfo(entry, locale) {
  const fields = locale === "ru"
    ? [["Имя", entry.name], ["Версия", entry.version], ["Тип", entry.kind], ["Описание", entry.project?.purpose?.ru ?? entry.summary], ["Статус", entry.project?.status?.ru ?? "Установлено в виртуальной среде Copland"], ["Репозиторий", entry.project?.repository ?? "—"]]
    : [["Name", entry.name], ["Version", entry.version], ["Type", entry.kind], ["Description", entry.project?.purpose?.en ?? entry.summary], ["Status", entry.project?.status?.en ?? "Present in the Copland virtual environment"], ["Repository", entry.project?.repository ?? "—"]];
  return `${fields.map(([key, value]) => `${key}: ${value}`).join("\n")}\n`;
}

function query(entries, needle) {
  const value = needle.toLowerCase();
  return entries.filter((entry) => `${entry.name} ${entry.title} ${entry.summary}`.toLowerCase().includes(value));
}

export function createPackageCommands() {
  const runPacman = ({ args, session, services }) => {
    const locale = localeOf(session, services);
    const entries = packageIndex();
    if (args.length === 1 && args[0] === "-Q") return { stdout: `${entries.map((entry) => `${entry.name} ${entry.version}`).join("\n")}\n` };
    if (args.length === 2 && ["-Qi", "-Qii"].includes(args[0])) {
      const entry = entries.find((item) => item.name === args[1]);
      return entry ? { stdout: packageInfo(entry, locale) } : fail(`pacman: package '${args[1]}' was not found in the virtual registry`, 1);
    }
    if (args[0] === "-Qs" || args[0] === "-Qsq") {
      const found = query(entries, args.slice(1).join(" "));
      return { stdout: found.map((entry) => `${entry.name} ${entry.version} — ${entry.title}`).join("\n") + (found.length ? "\n" : ""), exitCode: found.length ? 0 : 1 };
    }
    return fail(locale === "ru"
      ? "pacman: доступны только -Q, -Qi ИМЯ и -Qs ЗАПРОС; установка пакетов отключена."
      : "pacman: supported forms are -Q, -Qi NAME, and -Qs QUERY; package installation is disabled.", 2);
  };
  const runCoplandPkg = ({ args, session, services }) => {
    const locale = localeOf(session, services);
    const entries = packageIndex();
    const [action, ...rest] = args;
    if (action === "list" || !action) return { stdout: `${entries.map((entry) => `${entry.name.padEnd(24)} ${entry.version}`).join("\n")}\n` };
    if (action === "info") {
      const entry = entries.find((item) => item.name === rest[0]);
      return entry ? { stdout: packageInfo(entry, locale) } : fail(`copland-pkg: package '${rest[0] ?? ""}' was not found`, 1);
    }
    if (action === "search") {
      const found = query(entries, rest.join(" "));
      return { stdout: found.map((entry) => `${entry.name} — ${entry.title}`).join("\n") + (found.length ? "\n" : ""), exitCode: found.length ? 0 : 1 };
    }
    if (["install", "remove", "upgrade"].includes(action)) return fail(locale === "ru"
      ? "copland-pkg: установка и изменение пакетов не поддерживаются; это только справочник виртуальных приложений."
      : "copland-pkg: package changes are not supported; this is a read-only virtual application registry.", 2);
    return fail(locale === "ru" ? "Использование: copland-pkg [list|info NAME|search QUERY]" : "Usage: copland-pkg [list|info NAME|search QUERY]", 2);
  };
  return [
    defineCommand("pacman", "packages", { en: "pacman -Q | -Qi NAME | -Qs QUERY · Query the virtual application registry", ru: "pacman -Q | -Qi ИМЯ | -Qs ЗАПРОС · Справка по виртуальному реестру приложений" }, runPacman, { flags: ["-Q", "-Qi", "-Qs"] }),
    defineCommand("copland-pkg", "packages", { en: "copland-pkg [list|info NAME|search QUERY] · Query installed virtual applications", ru: "copland-pkg [list|info ИМЯ|search ЗАПРОС] · Справка по установленным виртуальным приложениям" }, runCoplandPkg, { flags: ["list", "info", "search"] }),
  ];
}
