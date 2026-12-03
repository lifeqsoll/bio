import { PROFILE, getProfilePresentation } from "./profile.js";
import { PROJECTS } from "./projects.js";

const value = (en, ru) => `## English\n\n${en.trim()}\n\n## Русский\n\n${ru.trim()}\n`;

function projectWork(locale) {
  return PROFILE.currentWorkProjectIds.map((id) => {
    const project = PROJECTS[id];
    return `### ${project.name}\n\n${project.currentWork[locale]}`;
  }).join("\n\n");
}

function profileSections(locale) {
  const presentation = getProfilePresentation(locale);
  const sections = Object.fromEntries(presentation.sections.map((section) => [section.id, section]));
  const achievements = PROFILE.achievements.map((item) => `- **${item.title[locale]}** — ${item[locale]}`).join("\n");
  const interests = PROFILE.focusAreas.map((item) => `- ${item[locale]}`).join("\n");
  const contacts = PROFILE.contacts.map((item) => `- [${item.label[locale]}](${item.href}) — ${item.value}`).join("\n");
  const environment = PROFILE.developmentEnvironment;
  const envLines = [
    `- ${sections.environment.fields[0].label}: ${environment.operatingSystem}`,
    `- ${sections.environment.fields[1].label}: ${environment.mainLanguages.join(", ")}`,
    `- ${sections.environment.fields[2].label}: ${environment.editor}`,
    `- ${sections.environment.fields[3].label}: ${environment.terminal}`,
    `- ${sections.environment.fields[4].label}: ${environment.compositor}`,
    `- ${sections.environment.fields[5].label}: ${environment.desktopShell}`,
    `- ${sections.spokenLanguages.title}: ${locale === "ru" ? "Английский, Русский" : PROFILE.spokenLanguages.join(", ")}`,
  ].join("\n");
  const identity = `- ${sections.identity.fields.find((field) => field.key === "nickname").label}: ${PROFILE.identity.nickname}\n- ${sections.identity.fields.find((field) => field.key === "username").label}: ${PROFILE.identity.username}\n- ${sections.identity.fields.find((field) => field.key === "age").label}: ${PROFILE.identity.age}\n- ${sections.identity.fields.find((field) => field.key === "education").label}: ${PROFILE.education[locale]}\n- ${sections.identity.fields.find((field) => field.key === "role").label}: ${PROFILE.role[locale]}`;
  return {
    "about.md": `# ${PROFILE.identity.nickname}\n\n${PROFILE.about[locale]}\n\n${identity}\n\n### ${sections.currentWork.title}\n\n${projectWork(locale)}\n\n### ${presentation.runtime.label}\n\n${presentation.runtime.name} — ${presentation.runtime.description}.`,
    "development-environment.md": `# ${sections.environment.title}\n\n${envLines}`,
    "skills.md": `# ${sections.focusAreas.title}\n\n${interests}`,
    "research.md": `# ${sections.research.title}\n\n${PROFILE.research[locale]}`,
    "achievements.md": `# ${sections.achievements.title}\n\n${achievements}`,
    "contact.md": `# ${sections.contacts.title}\n\n${contacts}`,
  };
}

export function getProfileDocuments() {
  const en = profileSections("en");
  const ru = profileSections("ru");
  return Object.keys(en).map((name) => ({ name, content: value(en[name], ru[name]), mimeType: "text/markdown" }));
}
