import { defineCommand, fail, localeOf } from "./shared.js";
import { PROFILE } from "../../../data/profile.js";

const VIRTUAL_MODULES = ["copland_core", "copland_vfs", "copland_display", "copland_wired"];

function formatUnit(unit) {
  if (!unit) return "Unit not found in the virtual service registry.\n";
  return `● ${unit.name} - ${unit.description}\n     Loaded: ${unit.load}\n     Active: ${unit.activeState} (${unit.subState})\n     Main PID: ${unit.pid ?? "none"} (virtual)\n`;
}

function formatRecord(record) {
  return `${record.timestamp} copland[${record.pid}] ${record.channel}[${record.severity.toUpperCase()}]: ${record.message}`;
}

function journalFollow(log, count, signal, services) {
  return new Promise((resolve, reject) => {
    if (!log?.subscribe) return resolve({ stdout: "journalctl: local event subscription unavailable\n", exitCode: 1 });
    let closed = false;
    const unsubscribe = log.subscribe((record) => {
      if (!closed) services.streamOutput?.(`${formatRecord(record)}\n`);
    });
    const timer = setTimeout(() => finish(), 30_000);
    const abort = () => { cleanup(); reject(signal.reason ?? new DOMException("Aborted", "AbortError")); };
    function cleanup() {
      if (closed) return;
      closed = true;
      clearTimeout(timer);
      unsubscribe();
      signal?.removeEventListener("abort", abort);
    }
    function finish() { cleanup(); resolve({ stdout: "journalctl: follow preview reached the 30-second session bound\n" }); }
    signal?.addEventListener("abort", abort, { once: true });
    if (signal?.aborted) abort();
    if (count > 0) {
      const recent = log.getRecords().slice(-count).map((record) => `${formatRecord(record)}\n`).join("");
      if (recent) services.streamOutput?.(recent);
    }
  });
}

function localLogs({ args, services, signal }) {
  const log = services.systemLog;
  const unitIndex = args.indexOf("-u");
  const linesIndex = args.findIndex((arg) => arg === "-n" || arg === "--lines");
  const count = linesIndex >= 0 ? Math.max(0, Math.min(200, Number(args[linesIndex + 1]) || 10)) : 10;
  if (!log?.getRecords) return fail("journalctl: local event log is unavailable", 1);
  if (args.includes("-f") || args.includes("--follow")) return journalFollow(log, count, signal, services);
  let records = log.getRecords();
  if (unitIndex >= 0) {
    const unit = String(args[unitIndex + 1] ?? "").replace(/\.service$/, "").replace(/^copland-/, "");
    records = records.filter((record) => `${record.source} ${record.channel} ${record.message}`.toLowerCase().includes(unit.toLowerCase()));
  }
  if (!records.length && args.includes("-b")) return { stdout: "No local events recorded for this virtual boot.\n" };
  return { stdout: `${records.slice(-count).map(formatRecord).join("\n")}\n` };
}

function runSystemctl({ args, services }) {
  const registry = services.serviceRegistry;
  if (!registry) return fail("systemctl: virtual service registry unavailable", 1);
  const [action = "list-units", name] = args;
  if (["list-units", "list", "--type=service"].includes(action)) {
    return { stdout: `${registry.listUnits().map((unit) => `${unit.load.padEnd(17)} ${unit.activeState.padEnd(8)} ${unit.subState.padEnd(10)} ${unit.name} - ${unit.description}`).join("\n")}\n` };
  }
  if (action === "status") {
    const unit = registry.status(name);
    return unit ? { stdout: formatUnit(unit) } : fail(`systemctl: ${name ?? ""}: virtual unit not found`, 4);
  }
  if (action === "is-active") {
    const unit = registry.status(name);
    return unit ? { stdout: `${unit.activeState}\n`, exitCode: unit.activeState === "active" ? 0 : 3 } : fail(`systemctl: ${name ?? ""}: virtual unit not found`, 4);
  }
  if (!["start", "stop", "restart"].includes(action)) return fail("systemctl: supported actions are list-units, status, is-active, start, stop, restart", 2);
  if (!name) return fail(`systemctl ${action}: expected a virtual unit name`, 2);
  const result = registry[action](name);
  if (!result.ok) return fail(`systemctl: ${result.error}`, 1);
  const verb = { start: "Started", stop: "Stopped", restart: "Restarted" }[action];
  return { stdout: `${verb} ${result.unit.name} in virtual Copland.\n` };
}

function runMedia({ args, services }) {
  const media = services.media;
  if (!media) return fail("media: shared player state is unavailable", 1);
  const action = args[0] ?? "status";
  if (action === "status") return { stdout: `Media: ${media.status ?? "unavailable"}\nPlaying: ${media.playing ? "yes" : "no"}\nVolume: ${Math.round((media.volume ?? 0) * 100)}%\nSource: ${media.source ? "configured" : "not configured"}\n` };
  if (action === "volume") {
    const value = Number(args[1]);
    if (!Number.isFinite(value) || value < 0 || value > 100) return fail("media volume: expected a value from 0 to 100", 2);
    media.setVolume?.(value / 100);
    return { stdout: `Media volume set to ${value}%.\n` };
  }
  if (action === "play" || action === "pause") {
    if (media.status !== "ready") return fail("media: no configured source is ready", 1);
    if (action === "play") media.play?.(); else media.pause?.();
    return { stdout: `${action === "play" ? "Playing" : "Paused"} the shared local media player.\n` };
  }
  return fail("Usage: media [status|volume 0..100|play|pause]", 2);
}

function runVirtualSystemCommand({ name, args, session, services }) {
  const locale = localeOf(session, services);
  if (name === "dmesg") {
    const rows = services.systemLog?.getRecords?.().filter((record) => ["BOOT", "KERNEL", "DISPLAY", "INPUT"].includes(record.channel)) ?? [];
    return { stdout: `${rows.slice(-100).map(formatRecord).join("\n") || "No virtual kernel messages recorded."}\n` };
  }
  if (name === "lsmod") return { stdout: `Virtual module labels\n${VIRTUAL_MODULES.map((module) => `  ${module}`).join("\n")}\n\nNo host kernel modules are read.\n` };
  if (name === "loginctl") {
    const action = args[0] ?? "list-sessions";
    if (action === "list-sessions") return { stdout: `SESSION UID USER SEAT TTY\n      1 1000 ${PROFILE.identity.nickname} - tty1\n\n1 browser-local virtual session\n` };
    if (action === "show-session") return { stdout: `Id=1\nName=${session.env.USER}\nTTY=${session.id}\nRemote=no\nService=copland-browser-session\n` };
    return fail("loginctl: supported forms are list-sessions and show-session 1", 2);
  }
  if (name === "reboot") {
    if (typeof services.reboot !== "function") return fail("reboot: virtual boot controller is unavailable", 1);
    services.reboot();
    return { stdout: locale === "ru" ? "Перезапуск виртуальной среды Copland запрошен. Устройство посетителя не затрагивается.\n" : "Virtual Copland restart requested. The visitor's device is not affected.\n" };
  }
  if (name === "shutdown") {
    session.shutdownRequested = true;
    services.shutdown?.();
    return { stdout: locale === "ru" ? "Завершение виртуальной сессии Copland запрошено; устройство не затрагивается.\n" : "Virtual Copland session shutdown requested; the device is not affected.\n" };
  }
  return null;
}

export function createServiceCommands() {
  const commands = [];
  commands.push(defineCommand("systemctl", "services", { en: "systemctl [status|list-units|start|stop|restart] UNIT · Manage virtual services", ru: "systemctl [status|list-units|start|stop|restart] UNIT · Управлять виртуальными службами" }, runSystemctl, { flags: ["status", "list-units", "start", "stop", "restart"] }));
  commands.push(defineCommand("service", "services", { en: "service UNIT [status|start|stop|restart] · Manage one virtual service", ru: "service UNIT [status|start|stop|restart] · Управлять виртуальной службой" }, ({ args, ...context }) => runSystemctl({ ...context, args: [args[1] ?? "status", args[0]] })));
  commands.push(defineCommand("journalctl", "services", { en: "journalctl [-b] [-u UNIT] [-n N] [-f] · Read local Copland event records", ru: "journalctl [-b] [-u UNIT] [-n N] [-f] · Читать локальные события Copland" }, localLogs, { flags: ["-b", "-u", "-n", "-f"] }));
  commands.push(defineCommand("dmesg", "services", { en: "dmesg · Show recorded virtual boot and display events", ru: "dmesg · Показать записи виртуальной загрузки и экрана" }, (context) => runVirtualSystemCommand({ ...context, name: "dmesg" })));
  commands.push(defineCommand("lsmod", "services", { en: "lsmod · List named virtual modules", ru: "lsmod · Показать виртуальные модули" }, (context) => runVirtualSystemCommand({ ...context, name: "lsmod" })));
  commands.push(defineCommand("loginctl", "services", { en: "loginctl [list-sessions|show-session 1] · Show browser-local virtual sessions", ru: "loginctl [list-sessions|show-session 1] · Показать виртуальные сессии браузера" }, (context) => runVirtualSystemCommand({ ...context, name: "loginctl" })));
  commands.push(defineCommand("media", "services", { en: "media [status|volume 0..100|play|pause] · Control the shared local player", ru: "media [status|volume 0..100|play|pause] · Управлять общим локальным плеером" }, runMedia, { flags: ["status", "volume", "play", "pause"] }));
  commands.push(defineCommand("reboot", "services", { en: "reboot · Restart the virtual Copland session only", ru: "reboot · Перезапустить только виртуальную среду Copland" }, (context) => runVirtualSystemCommand({ ...context, name: "reboot" })));
  commands.push(defineCommand("shutdown", "services", { en: "shutdown · Request a virtual Copland session shutdown only", ru: "shutdown · Запросить выключение только виртуальной Copland OS" }, (context) => runVirtualSystemCommand({ ...context, name: "shutdown" })));
  return commands;
}
