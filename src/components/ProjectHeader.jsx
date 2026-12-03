import { routeFor } from "../routing.js";

export default function ProjectHeader({ title, repo, status, lang = "en" }) {
  return (
    <div className="project-header">
      <div>
        <p className="eyebrow">{lang === "ru" ? "УСТАНОВЛЕННОЕ ПРИЛОЖЕНИЕ" : "INSTALLED APPLICATION"}</p>
        <h1>{title}</h1>
        {status && <p className="project-status">{status}</p>}
      </div>
      <div className="project-header-actions">
        <a className="text-link" href={repo} target="_blank" rel="noreferrer">{lang === "ru" ? "Репозиторий ↗" : "Repository ↗"}</a>
        <a className="text-link" href={routeFor("terminal")}>{lang === "ru" ? "← Терминал" : "← Terminal"}</a>
      </div>
    </div>
  );
}
