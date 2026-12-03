const PROJECTS = new Set(["sysspectogram", "pentagra", "gavel", "rustcraft"]);
const SYSTEM_APPS = new Set(["menu", "files", "file-viewer", "profile", "data", "mail", "network", "settings", "terminal", "monitor", "media", "wired"]);

export function parseRoute(hash = "") {
  const raw = hash.startsWith("#") ? hash.slice(1) : hash;
  let parts;
  try {
    parts = raw.split("?")[0].split("/").filter(Boolean).map(decodeURIComponent);
  } catch {
    return { page: "not-found" };
  }

  if (parts.length === 0 || parts[0] === "desktop" && parts.length === 1) return { page: "home" };
  if (parts[0] === "apps" && parts.length === 2) {
    if (PROJECTS.has(parts[1])) return { page: "project", project: parts[1] };
    if (SYSTEM_APPS.has(parts[1])) {
      if (parts[1] === "file-viewer") {
        const query = raw.split("?")[1] ?? "";
        const path = new URLSearchParams(query).get("path");
        return { page: "app", appId: parts[1], ...(path ? { path } : {}) };
      }
      return { page: "app", appId: parts[1] };
    }
    return { page: "not-found" };
  }
  if (["terminal", "wired"].includes(parts[0]) && parts.length === 1) {
    return { page: parts[0] };
  }
  if (parts[0] === "projects" && parts.length === 1) return { page: "projects" };
  if (parts[0] === "about" && parts.length === 1) return { page: "about" };
  if (parts[0] === "contact" && parts.length === 1) return { page: "contact" };
  if (parts[0] === "projects" && parts.length === 2 && PROJECTS.has(parts[1])) {
    return { page: "project", project: parts[1] };
  }
  return { page: "not-found" };
}

export function routeFor(page, project) {
  if (page === "app" && (PROJECTS.has(project) || SYSTEM_APPS.has(project))) return `#/apps/${project}`;
  if (page === "project" && PROJECTS.has(project)) return `#/projects/${project}`;
  if (["home", "desktop", "terminal", "projects", "about", "contact", "wired"].includes(page)) {
    return page === "home" ? "#/" : `#/${page}`;
  }
  return "#/not-found";
}

export function shouldMountSpectrogram(route) {
  return (route?.page === "project" && route.project === "sysspectogram") ||
    (route?.page === "app" && route.appId === "sysspectogram");
}
