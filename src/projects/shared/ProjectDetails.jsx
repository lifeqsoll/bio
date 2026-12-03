import { getProject } from "../../data/projects.js";
import AppIcon from "../../components/icons/AppIcon.jsx";
import DemoDisclosure from "./DemoDisclosure.jsx";
import { HOME_PATH } from "../../filesystem/seed.js";

const labels = {
  en: {
    current: "CURRENT WORK", implemented: "IMPLEMENTED FOUNDATIONS", architecture: "ARCHITECTURE",
    technologies: "TECHNOLOGIES", limitations: "LIMITATIONS & DEMO", goals: "ROADMAP GOALS",
    documents: "PROJECT DOCUMENTS", repository: "OPEN REPOSITORY", officialDemo: "OPEN OFFICIAL LIVE DEMO",
    clue: "STORE OPTIONAL WIRED FRAGMENT", missing: "Project record unavailable.",
  },
  ru: {
    current: "ТЕКУЩАЯ РАБОТА", implemented: "РЕАЛИЗОВАННЫЕ ОСНОВЫ", architecture: "АРХИТЕКТУРА",
    technologies: "ТЕХНОЛОГИИ", limitations: "ОГРАНИЧЕНИЯ И ДЕМО", goals: "ЦЕЛИ ROADMAP",
    documents: "ДОКУМЕНТЫ ПРОЕКТА", repository: "ОТКРЫТЬ РЕПОЗИТОРИЙ", officialDemo: "ОТКРЫТЬ ОФИЦИАЛЬНУЮ ДЕМО",
    clue: "СОХРАНИТЬ ФРАГМЕНТ WIRED", missing: "Запись проекта недоступна.",
  },
};

function sectionList(title, items, locale) {
  if (!items?.length) return null;
  return <section className="project-detail-section"><h3>{title}</h3><ul>{items.map((item) => <li key={item.en}>{item[locale]}</li>)}</ul></section>;
}

export default function ProjectDetails({ projectId, lang = "en", onOpen, onDiscoverClue, children, demoKind }) {
  const project = getProject(projectId);
  const locale = lang === "ru" ? "ru" : "en";
  const text = labels[locale];
  if (!project) return <p className="project-error">{text.missing}</p>;

  return (
    <div className={`project-app project-details project-${project.id}`}>
      <div className="project-app-heading"><AppIcon name={project.id} size={24} /><div><span className="app-kicker">{project.status[locale].toUpperCase()}</span><h2>{project.name}</h2></div></div>
      <DemoDisclosure kind={demoKind ?? project.demo.dataKind} lang={locale} />
      {children}
      <p className="project-purpose">{project.purpose[locale]}</p>
      <section className="project-detail-section"><h3>{text.current}</h3><p>{project.currentWork[locale]}</p></section>
      {sectionList(text.implemented, project.implemented, locale)}
      {sectionList(text.architecture, project.architecture, locale)}
      {sectionList(text.limitations, project.limitations, locale)}
      {sectionList(text.goals, project.goals, locale)}
      <div className="project-technologies"><strong>{text.technologies}</strong><span>{project.technologies.join(" · ")}</span></div>
      {project.documents?.length > 0 && onOpen && <section className="project-document-links"><h3>{text.documents}</h3><div>{project.documents.map((name) => <button type="button" key={name} onClick={() => onOpen("file-viewer", { path: `${HOME_PATH}/Projects/${project.folderName}/${name}` })}><AppIcon name="document" size={15} />{name}<span>↗</span></button>)}</div></section>}
      <nav className="project-links" aria-label={locale === "ru" ? "Ссылки проекта" : "Project links"}>
        <a href={project.repository} target="_blank" rel="noreferrer">{text.repository} ↗</a>
        {project.demo.url && <a href={project.demo.url} target="_blank" rel="noreferrer">{text.officialDemo} ↗</a>}
      </nav>
      {onDiscoverClue && <button className="wired-clue-action" type="button" onClick={() => onDiscoverClue(project.id)}>{text.clue}<span>↗</span></button>}
    </div>
  );
}
