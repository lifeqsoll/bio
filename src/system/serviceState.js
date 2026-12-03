const DEFINITIONS = [
  ["copland-session", "Copland browser-local desktop session"],
  ["vfs", "Virtual filesystem and browser-local user documents"],
  ["terminal", "Copland shell application"],
  ["system-monitor", "Virtual process, log and channel monitor"],
  ["media", "Shared browser media player"],
  ["wired-local", "Fictional local WIRED narrative channel"],
  ["sysspectogram", "Prepared SysSpectogram demonstration"],
  ["pentagra", "Prepared PENTAGRA workspace demonstration"],
  ["gavel", "Prepared Gavel AI example viewer"],
  ["rustcraft", "RustCraft concept illustration"],
];

function normalize(name) {
  const raw = String(name ?? "").replace(/\.service$/, "");
  if (DEFINITIONS.some(([id]) => id === raw)) return raw;
  const stripped = raw.replace(/^copland-/, "");
  return DEFINITIONS.some(([id]) => id === stripped) ? stripped : raw;
}

export function createServiceRegistry({ windows = [], getWindows, media = {}, systemLog, boot = {}, now = () => Date.now() } = {}) {
  const readWindows = () => typeof getWindows === "function" ? getWindows() : windows;
  const state = new Map(DEFINITIONS.map(([id]) => [id, id === "media" ? (media.status === "ready" || media.source ? "active" : "inactive") : "active"]));
  const listeners = new Set();
  const emit = (unit, action) => {
    const result = { ...unit, action, state: state.get(unit.id), at: Number(now()) };
    for (const listener of listeners) { try { listener(result); } catch { /* observers cannot affect virtual service state */ } }
    systemLog?.append?.({ channel: "SYSTEM", severity: action === "stop" ? "warn" : "info", source: "systemctl", message: `${unit.id}.service ${action} requested in virtual Copland.` });
    return result;
  };
  const unitFor = (name) => {
    const id = normalize(name);
    const definition = DEFINITIONS.find(([unitId]) => unitId === id);
    if (!definition) return null;
    const currentWindows = readWindows();
    const appIds = { "system-monitor": "monitor", sysspectogram: "sysspectogram", pentagra: "pentagra", gavel: "gavel", rustcraft: "rustcraft", terminal: "terminal" };
    const appId = appIds[id];
    const present = appId ? currentWindows.some((window) => window.appId === appId && !window.minimized) : false;
    const status = state.get(id) ?? "inactive";
    return {
      id,
      name: `${id}.service`,
      description: definition[1],
      load: "loaded (virtual)",
      activeState: status,
      subState: status === "active" ? (present ? "running" : "listening") : "dead",
      pid: present ? 1000 + Number(String(currentWindows.find((window) => window.appId === appId)?.id ?? "").match(/(\d+)$/)?.[1] ?? 0) : null,
      virtual: true,
    };
  };
  return {
    listUnits() { return DEFINITIONS.map(([id]) => unitFor(id)); },
    status(name) { return unitFor(name); },
    start(name) {
      const unit = unitFor(name); if (!unit) return { ok: false, error: `Unit not found: ${name}` };
      state.set(unit.id, "active"); emit(unit, "start");
      if (unit.id === "media" && media.status === "ready") media.play?.();
      return { ok: true, unit: unitFor(unit.id) };
    },
    stop(name) {
      const unit = unitFor(name); if (!unit) return { ok: false, error: `Unit not found: ${name}` };
      if (["copland-session", "vfs"].includes(unit.id)) return { ok: false, error: `Refusing to stop essential virtual unit ${unit.name}` };
      state.set(unit.id, "inactive"); emit(unit, "stop");
      if (unit.id === "media") media.pause?.();
      return { ok: true, unit: unitFor(unit.id) };
    },
    restart(name) {
      const unit = unitFor(name); if (!unit) return { ok: false, error: `Unit not found: ${name}` };
      if (unit.id === "copland-session") {
        boot.reboot?.();
        emit(unit, "restart");
        return { ok: true, unit: unitFor(unit.id) };
      }
      if (unit.id === "media") { media.pause?.(); if (media.status === "ready") media.play?.(); }
      state.set(unit.id, "active"); emit(unit, "restart");
      return { ok: true, unit: unitFor(unit.id) };
    },
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
  };
}
