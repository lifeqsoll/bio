import { PROJECTS } from "./projects.js";

const text = (en, ru) => `## English\n\n${en.trim()}\n\n## Русский\n\n${ru.trim()}\n`;
const bullets = (items, key) => items.map((item) => `- ${item[key]}`).join("\n");
const json = (value) => `${JSON.stringify(value, null, 2)}\n`;

function projectSections(project) {
  const features = text(bullets(project.implemented, "en"), bullets(project.implemented, "ru"));
  const roadmap = text(bullets(project.goals, "en"), bullets(project.goals, "ru"));
  return {
    "README.md": `# ${project.name}\n\n${text(`${project.purpose.en}\n\n**Current status:** ${project.status.en}\n\n**Current work:** ${project.currentWork.en}\n\n**Implemented foundations:**\n${bullets(project.implemented, "en")}\n\n**Browser demonstration:** ${project.limitations[project.limitations.length - 1].en}`, `${project.purpose.ru}\n\n**Текущий статус:** ${project.status.ru}\n\n**Текущая работа:** ${project.currentWork.ru}\n\n**Реализованные основы:**\n${bullets(project.implemented, "ru")}\n\n**Браузерная демонстрация:** ${project.limitations[project.limitations.length - 1].ru}`)}\n\nRepository: ${project.repository}\n`,
    "ARCHITECTURE.md": `# Architecture\n\n${text(bullets(project.architecture, "en"), bullets(project.architecture, "ru"))}`,
    "FEATURES.md": `# Implemented foundations and limitations\n\n${features}\n\n### Limitations / Ограничения\n\n${text(bullets(project.limitations, "en"), bullets(project.limitations, "ru"))}`,
    "DEMO.md": `# Browser demonstration\n\n${text(project.limitations.map((item) => item.en).join("\n\n"), project.limitations.map((item) => item.ru).join("\n\n"))}`,
    "technology-stack.md": `# Technology stack\n\n${text(project.technologies.join(", "), project.technologies.join(", "))}\n\n${project.technologiesNote ? text(project.technologiesNote.en, project.technologiesNote.ru) : ""}`,
    "ROADMAP.md": `# Development goals\n\n${roadmap}\n`,
    "links.json": json({ repository: project.repository, demo: project.demo.url, release: project.release.url, auditedRevision: project.revision }),
    "launch.app": `application=${project.id}\nname=${project.name}\nmode=browser-local-demonstration\n`,
  };
}

export function getProjectDocuments(projectId) {
  const project = PROJECTS[projectId];
  if (!project) return [];
  const contentByName = projectSections(project);
  return project.documents.map((name) => ({
    name,
    content: contentByName[name] ?? "",
    mimeType: name.endsWith(".json") ? "application/json" : name.endsWith(".app") ? "application/x-copland-shortcut" : "text/markdown",
  }));
}
