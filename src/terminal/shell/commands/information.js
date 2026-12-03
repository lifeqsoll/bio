import { PROFILE, getProfilePresentation } from "../../../data/profile.js";
import { PROJECTS } from "../../../data/projects.js";
import { APP_REGISTRY } from "../../../windows/apps.js";
import { defineCommand, localeOf } from "./shared.js";

import { COPLAND_LOGO, color, formatDuration, layoutWithCoplandLogo, paletteLine, terminalField, terminalHeading, terminalRule, terminalSection } from "../../rendering.js";
import { NAVI_CONFIG } from "../../../config/navi.js";

export const COPLAND_TERMINAL_EMBLEM = COPLAND_LOGO;

const valueOf = (value, locale) => (typeof value === "object" && value ? value[locale] ?? value.en : value);
const localizedValue = (locale, en, ru) => locale === "ru" ? ru : en;

function profileLines(locale) {
  const view = getProfilePresentation(locale);
  const section = (id) => view.sections.find((item) => item.id === id);
  const identity = section("identity");
  const environment = section("environment");
  const achievements = section("achievements");
  const focus = section("focusAreas");
  const research = section("research");
  const spoken = section("spokenLanguages");
  const work = section("currentWork");
  const contacts = section("contacts");
  const projects = work.projectIds.map((id) => PROJECTS[id]).filter(Boolean);
  const lines = [
    terminalHeading(PROFILE.identity.nickname),
    terminalRule(),
    terminalSection(localizedValue(locale, "PROFILE", "ПРОФИЛЬ")),
    ...identity.fields.map(({ label, value }) => terminalField(label, value)),
    terminalField(localizedValue(locale, "Languages spoken", "Языки общения"), spoken.items.join(", ")),
    "",
    terminalSection(research.title),
    `  ${color(research.body, "value")}`,
    ...focus.items.map((item) => `  ${color(`· ${item}`, "value")}`),
    "",
    terminalSection(environment.title),
    ...environment.fields.map(({ label, value }) => terminalField(label, value)),
    terminalField(localizedValue(locale, "Desktop", "Рабочий стол"), `${PROFILE.developmentEnvironment.compositor} + ${PROFILE.developmentEnvironment.desktopShell}`),
    "",
    terminalSection(achievements.title),
    ...achievements.items.flatMap((item) => [terminalField(item.title, item.detail), ""]),
    terminalSection(work.title),
    ...projects.flatMap((project) => [terminalField(project.name, valueOf(project.currentWork, locale)), ""]),
    terminalSection(contacts.title),
    ...contacts.items.map((item) => terminalField(item.label, item.value)),
  ];
  return lines;
}

function renderWhoami(locale, columns) {
  return `${layoutWithCoplandLogo(profileLines(locale), columns)}\n`;
}

function renderFetch(locale, session, services) {
  const text = locale === "ru" ? {
    copland: "COPLAND OS", owner: "СРЕДА РАЗРАБОТКИ", ownerShort: "МОЯ СРЕДА", system: "Система", desktop: "Рабочий стол", shell: "Оболочка", terminal: "Терминал", tty: "Сеанс", uptime: "Время работы", windows: "Окна", applications: "Приложения", memory: "Память JS", memoryShort: "Память", dimensions: "Размер TTY", theme: "Тема", language: "Язык интерфейса", os: "ОС", editor: "Редактор", languages: "Языки", work: "В разработке", memoryUnavailable: "не предоставляется в этой сессии", active: "активно", toolsShort: "Инструменты", codeShort: "Код", workShort: "Работа",
  } : {
    copland: "COPLAND OS", owner: "OWNER DEVELOPMENT ENVIRONMENT", ownerShort: "OWNER ENV", system: "System", desktop: "Desktop", shell: "Shell", terminal: "Terminal", tty: "Session", uptime: "Uptime", windows: "Windows", applications: "Applications", memory: "JS memory", memoryShort: "Memory", dimensions: "TTY size", theme: "Theme", language: "Interface", os: "OS", editor: "Editor", languages: "Languages", work: "Currently working on", memoryUnavailable: "not exposed in this session", active: "active", toolsShort: "Tools", codeShort: "Code", workShort: "Work",
  };
  const env = PROFILE.developmentEnvironment;
  const processes = (() => { try { return services.getProcesses?.() ?? []; } catch { return []; } })();
  const running = processes.filter((process) => process.status === "running").length;
  const now = services.now?.() ?? new Date();
  const nowMs = now instanceof Date ? now.getTime() : Number(now);
  const elapsed = formatDuration(nowMs - (session.startedAt ?? nowMs));
  const measured = (() => {
    try {
      const memory = services.getBrowserPerformance?.()?.memory;
      if (Number.isFinite(memory?.usedBytes)) return `${(memory.usedBytes / 1048576).toFixed(1)} MiB used`;
      const heap = services.performance?.memory?.usedJSHeapSize;
      if (Number.isFinite(heap)) return `${(heap / 1048576).toFixed(1)} MiB JS heap`;
    } catch { /* memory details are optional */ }
    return text.memoryUnavailable;
  })();
  const activeWork = PROFILE.currentWorkProjectIds.map((id) => PROJECTS[id]?.name).filter(Boolean).join(", ");
  const columns = session.terminalSize?.columns ?? 80;
  if (columns < 76) {
    const compactLines = [
      terminalHeading(PROFILE.identity.nickname),
      terminalRule(Math.min(32, columns)),
      terminalSection(text.copland, columns),
      terminalField(text.system, "Copland OS Enterprise", 7),
      terminalField(text.desktop, "NAVI · Copland Shell", 7),
      terminalField(text.terminal, "Kitty-inspired / xterm.js", 7),
      terminalField(text.tty, `${session.id.toUpperCase()} · ${elapsed}`, 7),
      terminalField(text.windows, `${processes.length} open · ${running} ${text.active}`, 7),
      terminalField(text.memoryShort, measured, 7),
      terminalField("TTY", `${session.terminalSize.columns}×${session.terminalSize.rows} · ${NAVI_CONFIG.theme} · ${locale === "ru" ? "RU" : "EN"}`, 7),
      terminalSection(text.owner, columns),
      terminalField("Owner", `${env.operatingSystem} · ${env.compositor} + ${env.desktopShell}`, 7),
      terminalField(text.toolsShort, `${env.editor} · ${env.terminal}`, 7),
      terminalField(text.codeShort, env.mainLanguages.join(", "), 7),
      terminalField(text.workShort, activeWork, 7),
      paletteLine(),
    ];
    return `${layoutWithCoplandLogo(compactLines, columns)}\n`;
  }
  const virtualLines = [
    terminalHeading(PROFILE.identity.nickname),
    terminalRule(),
    terminalSection(text.copland),
    terminalField(text.system, "Copland OS Enterprise"),
    terminalField(text.desktop, "NAVI"),
    terminalField(text.shell, "Copland Shell"),
    terminalField(text.terminal, "Kitty-inspired / xterm.js"),
    terminalField(text.tty, session.id.toUpperCase()),
    terminalField(text.uptime, elapsed),
    terminalField(text.windows, `${processes.length} open / ${running} ${text.active}`),
    terminalField(text.applications, `${running} ${text.active}`),
    terminalField(text.memory, measured),
    terminalField(text.dimensions, `${session.terminalSize.columns} × ${session.terminalSize.rows}`),
    terminalField(text.theme, NAVI_CONFIG.theme),
    terminalField(text.language, locale === "ru" ? "Русский" : "English"),
    "",
    terminalSection(text.owner),
    terminalField(text.os, env.operatingSystem),
    terminalField(text.desktop, `${env.compositor} + ${env.desktopShell}`),
    terminalField(text.editor, env.editor),
    terminalField(text.terminal, env.terminal),
    terminalField(text.languages, env.mainLanguages.join(", ")),
    terminalField(text.work, activeWork),
    "",
    paletteLine(),
  ];
  return `${layoutWithCoplandLogo(virtualLines, columns)}\n`;
}

function elapsedLabel(milliseconds, locale) {
  if (locale === "ru") return `${formatDuration(milliseconds)} с`;
  return `${formatDuration(milliseconds)} up`;
}

export function createInformationCommands() {
  const commands = [];
  const add = (name, usageEn, usageRu, run, flags = []) => commands.push(defineCommand(name, "information", { en: usageEn, ru: usageRu }, run, { flags }));

  add("whoami", "whoami [--short] · Show the shared profile", "whoami [--short] · Показать профиль", ({ args, session, services }) => {
    const locale = localeOf(session, services);
    if (args.includes("--short")) return { stdout: `${PROFILE.identity.nickname}\n` };
    return { stdout: renderWhoami(locale, session.terminalSize?.columns ?? 80) };
  }, ["--short"]);

  add("fastfetch", "fastfetch · Show Copland and owner development environment", "fastfetch · Показать Copland и среду разработки", ({ session, services }) => ({ stdout: renderFetch(localeOf(session, services), session, services) }));
  add("neofetch", "neofetch · Alias for fastfetch", "neofetch · Та же сводка, что и fastfetch", ({ session, services }) => ({ stdout: renderFetch(localeOf(session, services), session, services) }));

  add("id", "id · Show the virtual user and groups", "id · Показать виртуального пользователя и группы", ({ session }) => ({ stdout: `uid=1000(${session.env.USER}) gid=1000(users) groups=1000(users)\n` }));
  add("groups", "groups · Show virtual groups", "groups · Показать виртуальные группы", ({ session }) => ({ stdout: `${session.env.USER} : users\n` }));
  add("hostname", "hostname · Show the virtual hostname", "hostname · Показать виртуальное имя узла", () => ({ stdout: "copland\n" }));
  add("hostnamectl", "hostnamectl · Show Copland system information", "hostnamectl · Показать сведения о Copland", () => ({ stdout: " Static hostname: copland\n Operating System: Copland OS Enterprise\n Kernel: Copland Shell\n" }));
  add("uname", "uname [-a] · Show Copland system information", "uname [-a] · Показать сведения о Copland", ({ args }) => ({ stdout: args.includes("-a") ? "CoplandOS copland CoplandShell x86_64\n" : "CoplandOS\n" }), ["-a"]);
  add("arch", "arch · Show system architecture", "arch · Показать архитектуру системы", () => ({ stdout: "x86_64\n" }));
  add("uptime", "uptime · Show this shell session's elapsed time", "uptime · Показать время работы этой сессии", ({ session, services }) => {
    const now = services.now?.() ?? new Date();
    const nowMs = now instanceof Date ? now.getTime() : Number(now);
    return { stdout: elapsedLabel(nowMs - (session.startedAt ?? nowMs), localeOf(session, services)) + "\n" };
  });
  add("free", "free [-h] · Show the available JS heap measurement", "free [-h] · Показать доступную метрику JS heap", ({ services }) => {
    const bytes = services.performance?.memory?.usedJSHeapSize;
    if (!Number.isFinite(bytes)) return { stdout: "JS heap measurement unavailable.\n" };
    const mib = (bytes / 1048576).toFixed(1);
    return { stdout: `JS heap used: ${mib} MiB\n` };
  }, ["-h"]);
  add("locale", "locale · Show this shell language", "locale · Показать язык оболочки", ({ session, services }) => ({ stdout: `LANG=${session.env.LANG}\nLC_MESSAGES=${localeOf(session, services)}\n` }));
  add("tty", "tty · Show the virtual terminal name", "tty · Показать имя виртуального терминала", ({ session }) => ({ stdout: `/dev/${session.id}\n` }));
  add("stty", "stty size · Show virtual terminal dimensions", "stty size · Показать размер виртуального терминала", ({ session }) => ({ stdout: argsSize(session) }));
  add("getconf", "getconf LONG_BIT · Show a system setting", "getconf LONG_BIT · Показать системную настройку", ({ args }) => ({ stdout: args[0] === "LONG_BIT" ? "64\n" : "Unsupported setting.\n", exitCode: args[0] === "LONG_BIT" ? 0 : 2 }));
  return commands;
}

function argsSize(session) {
  return `${session.terminalSize.rows} ${session.terminalSize.columns}\n`;
}
