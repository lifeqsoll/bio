import { lazy, Suspense } from "react";
import { PROJECT_APP_LOADERS } from "./projectAppRouting.js";

const PROJECT_APP_COMPONENTS = Object.fromEntries(
  Object.entries(PROJECT_APP_LOADERS).map(([id, load]) => [id, lazy(load)]),
);

export default function ProjectAppRouter({ appId, lang, onOpen, onDiscoverClue, visible = true }) {
  const ProjectApp = PROJECT_APP_COMPONENTS[appId];
  if (!ProjectApp) return null;
  return (
    <Suspense fallback={<div className="project-loading" role="status">{lang === "ru" ? "ЗАГРУЗКА ПРИЛОЖЕНИЯ" : "LOADING APPLICATION"}</div>}>
      <ProjectApp appId={appId} lang={lang} onOpen={onOpen} onDiscoverClue={onDiscoverClue} visible={visible} />
    </Suspense>
  );
}
