export const PROJECT_APP_LOADERS = Object.freeze({
  sysspectogram: () => import("./sysspectogram/SysSpectogramApp.jsx"),
  pentagra: () => import("./pentagra/PentagraApp.jsx"),
  gavel: () => import("./gavel/GavelApp.jsx"),
  rustcraft: () => import("./rustcraft/RustCraftApp.jsx"),
});

export function getProjectAppLoader(appId) {
  return PROJECT_APP_LOADERS[appId] ?? null;
}
