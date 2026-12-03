import { PROFILE, getProfilePresentation } from "../../../data/profile.js";
import { PROJECTS } from "../../../data/projects.js";
import { APP_REGISTRY } from "../../../windows/apps.js";
import { defineCommand, fail, localeOf } from "./shared.js";

const localized = (value, locale) => typeof value === "object" && value ? value[locale] ?? value.en : value;
function section(locale, id) {
  return getProfilePresentation(locale).sections.find((item) => item.id === id);
}

function renderList(items) {
  return `${items.map((item) => `  · ${item}`).join("\n")}\n`;
}

function renderProjects(locale) {
  return `${Object.values(PROJECTS).map((project) => `  ${project.name}\n    ${localized(project.purpose, locale)}\n    ${localized(project.status, locale)}\n    ${project.repository}`).join("\n\n")}\n`;
}

function renderAbout(locale) {
  const view = getProfilePresentation(locale);
  const identity = section(locale, "identity");
  const environment = section(locale, "environment");
  const focus = section(locale, "focusAreas");
  const spoken = section(locale, "spokenLanguages");
  const achievements = section(locale, "achievements");
  const research = section(locale, "research");
  const work = section(locale, "currentWork");
  const projects = work.projectIds.map((id) => PROJECTS[id]).filter(Boolean);
  const lines = [view.title, view.sections.find((item) => item.id === "about").body, "", ...identity.fields.map((item) => `${item.label}: ${item.value}`), "", environment.title, ...environment.fields.map((item) => `${item.label}: ${item.value}`), "", `${spoken.title}: ${spoken.items.join(", ")}`, "", focus.title, ...focus.items.map((item) => `  · ${item}`), "", research.title, research.body, "", achievements.title, ...achievements.items.map(({ title, detail }) => `  ${title}: ${detail}`), "", work.title, ...projects.map((project) => `  ${project.name}: ${localized(project.currentWork, locale)}`)];
  return `${lines.join("\n")}\n`;
}

function projectHelp(project, locale) {
  const title = project?.name ?? "WIRED TERMINAL";
  const labels = locale === "ru"
    ? `${title} — команды\n  ${project?.id ?? "wired"} [info] [architecture] [features] [demo] [status] [roadmap]\n  --help · показать эту справку\n  demo · открыть локальную демонстрацию`
    : `${title} commands\n  ${project?.id ?? "wired"} [info] [architecture] [features] [demo] [status] [roadmap]\n  --help · show this help\n  demo · open its local demonstration`;
  return `${labels}\n`;
}

function buildProjectCommand(project, appId, commandName = null) {
  const name = commandName ?? (project?.id === "pentagra" ? "penta" : project?.id ?? "wired");
  const display = project?.name ?? "WIRED TERMINAL";
  const command = defineCommand(name, "portfolio", { en: `${name} [--help|info|architecture|features|demo|status|roadmap] · Open ${display}`, ru: `${name} [--help|info|architecture|features|demo|status|roadmap] · Открыть ${display}` }, ({ args, session, services }) => {
    const locale = localeOf(session, services);
    const action = args[0] === "--help" || args[0] === "-h" ? "help" : args[0] ?? "open";
    if (action === "help") return { stdout: projectHelp(project, locale) };
    if (action === "open") {
      if (typeof services.openApp !== "function") return fail(locale === "ru" ? "Оконный менеджер сейчас недоступен." : "The window manager is unavailable.", 1);
      services.openApp(appId);
      return { stdout: locale === "ru" ? `Открываю ${display} в демонстрационной среде Copland.\n` : `Opening ${display} in its Copland demonstration workspace.\n` };
    }
    if (!project) {
      if (action === "status") {
        const unit = services.serviceRegistry?.status("wired-local");
        const state = unit?.activeState ?? "active";
        return { stdout: locale === "ru" ? `WIRED TERMINAL: локальная сюжетная игра · канал ${state}; внешнего подключения нет.\n` : `WIRED TERMINAL: local narrative game · channel ${state}; no external connection is made.\n` };
      }
      return fail(locale === "ru" ? `Для wired нет раздела: ${action}` : `wired: unknown section ${action}`, 2);
    }
    if (action === "info") return { stdout: `${project.name}\n\n${localized(project.purpose, locale)}\n\n${localized(project.currentWork, locale)}\n\n${localized(project.status, locale)}\nRepository: ${project.repository}\n` };
    if (["architecture", "arch"].includes(action)) return { stdout: `${localized(project.architecture[0], locale)}\n${project.architecture.slice(1).map((item) => localized(item, locale)).map((item) => `  · ${item}`).join("\n")}\n` };
    if (["features", "implemented"].includes(action)) return { stdout: project.implemented.map((item) => `  · ${localized(item, locale)}`).join("\n") + "\n" };
    if (action === "status") return { stdout: `${localized(project.status, locale)}\n` };
    if (action === "roadmap" || action === "goals") return { stdout: project.goals.map((item) => `  · ${localized(item, locale)}`).join("\n") + "\n" };
    if (action === "demo") {
      const kind = project.demo.dataKind;
      const label = kind === "synthetic" ? (locale === "ru" ? "Демонстрация работает на подготовленных синтетических данных." : "The demonstration uses prepared synthetic data.")
        : kind === "prepared-results" ? (locale === "ru" ? "Показаны подготовленные результаты; реальный inference здесь не запускается." : "Prepared results are shown; real inference does not run here.")
          : (locale === "ru" ? "Это иллюстрация концепции, а не рабочая сборка проекта." : "This is a concept illustration, not a working project build.");
      services.openApp?.(appId);
      return { stdout: `${label}\n` };
    }
    return fail(locale === "ru" ? `Неизвестный раздел ${action}. Используй ${name} --help.` : `Unknown section ${action}. Use ${name} --help.`, 2);
  }, { flags: ["--help", "info", "architecture", "features", "demo", "status", "roadmap"] });
  return command;
}

export function createPortfolioCommands() {
  const commands = [];
  const add = (name, en, ru, run) => commands.push(defineCommand(name, "portfolio", { en, ru }, run));
  add("projects", "projects · List projects from the shared registry", "projects · Показать проекты из общего реестра", ({ session, services }) => ({ stdout: renderProjects(localeOf(session, services)) }));
  add("skills", "skills · Show profile focus areas and project technologies", "skills · Показать направления и технологии проектов", ({ session, services }) => {
    const locale = localeOf(session, services);
    const focus = section(locale, "focusAreas");
    const technologies = [...new Set(Object.values(PROJECTS).flatMap((project) => project.technologies))];
    return { stdout: `${focus.title}\n${renderList(focus.items)}\n${locale === "ru" ? "Технологии проектов" : "Project technologies"}\n${renderList(technologies)}` };
  });
  add("achievements", "achievements · Show confirmed achievements", "achievements · Показать подтверждённые достижения", ({ session, services }) => {
    const item = section(localeOf(session, services), "achievements");
    return { stdout: `${item.title}\n${item.items.map(({ title, detail }) => `  ${title}\n    ${detail}`).join("\n")}\n` };
  });
  add("contact", "contact · Show public contact links", "contact · Показать публичные контакты", ({ session, services }) => {
    const item = section(localeOf(session, services), "contacts");
    return { stdout: `${item.title}\n${item.items.map((entry) => `  ${entry.label}: ${entry.value} (${entry.href})`).join("\n")}\n` };
  });
  add("github", "github · Show the GitHub profile", "github · Показать профиль GitHub", () => ({ stdout: `${PROFILE.contacts.find((contact) => contact.id === "github")?.href ?? ""}\n` }));
  add("about", "about · Show the shared profile", "about · Показать профиль", ({ session, services }) => ({ stdout: renderAbout(localeOf(session, services)) }));
  add("research", "research · Show current research interests", "research · Показать текущие интересы", ({ session, services }) => {
    const locale = localeOf(session, services);
    const research = section(locale, "research");
    return { stdout: `${research.title}\n${research.body}\n` };
  });
  for (const project of Object.values(PROJECTS)) {
    commands.push(buildProjectCommand(project, project.id));
    if (project.id === "pentagra") commands.push(buildProjectCommand(project, project.id, "pentagra"));
  }
  const wiredApp = APP_REGISTRY.find((app) => app.id === "wired");
  commands.push(buildProjectCommand(null, wiredApp?.id ?? "wired"));
  return commands;
}
