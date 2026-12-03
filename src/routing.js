const PROJECTS = new Set(["sysspectogram", "pentagra", "gavel", "rustcraft"]);

export function parseRoute(hash = "") {
  const raw = hash.startsWith("#") ? hash.slice(1) : hash;
  let parts;
  try {
    parts = raw.split("?")[0].split("/").filter(Boolean).map(decodeURIComponent);
  } catch {
    return { page: "not-found" };
  }

  if (parts.length === 0) return { page: "home" };
  if (["terminal", "projects", "about", "contact", "wired"].includes(parts[0]) && parts.length === 1) {
    return { page: parts[0] };
  }
  if (parts[0] === "projects" && parts.length === 2 && PROJECTS.has(parts[1])) {
    return { page: "project", project: parts[1] };
  }
  return { page: "not-found" };
}

export function routeFor(page, project) {
  if (page === "project" && PROJECTS.has(project)) return `#/projects/${project}`;
  if (["home", "terminal", "projects", "about", "contact", "wired"].includes(page)) {
    return page === "home" ? "#/" : `#/${page}`;
  }
  return "#/not-found";
}
