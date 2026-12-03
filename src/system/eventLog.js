import { getBrowserStorage } from "../storage/browserStorage.js";

export const SYSTEM_LOG_STORAGE_KEY = "copland-system-log-v1";
const SCHEMA_VERSION = 1;
const MAX_RECORDS = 600;
const CHANNELS = new Set(["BOOT", "KERNEL", "VFS", "IPC", "DISPLAY", "INPUT", "AUDIO", "NETWORK", "WIRED", "SESSION", "APPLICATIONS", "WINDOW", "MEDIA", "SETTINGS", "SYSTEM"]);

export function createSystemLog({ storage: suppliedStorage, sessionStart = Date.now(), now = () => Date.now(), maxRecords = MAX_RECORDS } = {}) {
  let storage = suppliedStorage === undefined ? getBrowserStorage() : suppliedStorage;
  let memoryOnly = storage === null;
  let sequence = 1;
  const listeners = new Set();
  const read = () => {
    if (!storage) return [];
    try {
      const raw = storage.getItem(SYSTEM_LOG_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      if (parsed?.version !== SCHEMA_VERSION || !Array.isArray(parsed.records)) return [];
      return parsed.records
        .filter((record) => record && typeof record.message === "string" && CHANNELS.has(record.channel))
        .slice(-maxRecords)
        .map((record) => ({ ...record }));
    } catch {
      storage = null;
      memoryOnly = true;
      return [];
    }
  };
  let records = read();
  sequence = records.length + 1;
  const persist = (next) => {
    if (!storage) { memoryOnly = true; return; }
    try {
      storage.setItem(SYSTEM_LOG_STORAGE_KEY, JSON.stringify({ version: SCHEMA_VERSION, records: next }));
      memoryOnly = false;
    } catch {
      storage = null;
      memoryOnly = true;
    }
  };
  const api = {
    get memoryOnly() { return memoryOnly; },
    append(input) {
      const at = Number(now());
      const channel = String(input.channel ?? "SYSTEM").toUpperCase();
      const severity = ["debug", "info", "ok", "warn", "error"].includes(input.severity) ? input.severity : "info";
      const record = {
        id: String(input.id ?? "log-" + at + "-" + sequence++),
        timestamp: new Date(at).toISOString(),
        elapsedMs: Math.max(0, at - sessionStart),
        pid: Number.isInteger(input.pid) && input.pid >= 0 ? input.pid : 1,
        channel: CHANNELS.has(channel) ? channel : "SYSTEM",
        severity,
        source: typeof input.source === "string" ? input.source : "system",
        message: String(input.message ?? ""),
      };
      const next = [...records, record].slice(-maxRecords);
      persist(next);
      records = next;
      for (const listener of listeners) {
        try { listener({ ...record }); } catch { /* observers cannot affect the log */ }
      }
      return { ...record };
    },
    getRecords() { return records.map((record) => ({ ...record })); },
    query({ channel, severity, search, after, before } = {}) {
      const needle = String(search ?? "").toLocaleLowerCase();
      return records.filter((record) => {
        const time = Date.parse(record.timestamp);
        return (!channel || record.channel === String(channel).toUpperCase()) &&
          (!severity || record.severity === severity) &&
          (!needle || (record.message + " " + record.source).toLocaleLowerCase().includes(needle)) &&
          (!after || time >= Number(after)) &&
          (!before || time <= Number(before));
      }).map((record) => ({ ...record }));
    },
    clear() {
      persist([]);
      records = [];
      const event = { id: "clear-" + now(), timestamp: new Date(Number(now())).toISOString(), channel: "SYSTEM", severity: "info", source: "monitor", message: "Local system log cleared." };
      for (const listener of listeners) {
        try { listener({ ...event }); } catch { /* observers cannot affect the log */ }
      }
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
  return api;
}

export const systemLog = createSystemLog();

function formatRecord(record) {
  const seconds = (record.elapsedMs / 1000).toFixed(3).padStart(8, "0");
  return "[" + seconds + "s] [pid " + String(record.pid).padStart(3, "0") + "] [" + record.channel + "] [" + record.severity.toUpperCase() + "] " + record.message;
}

export function readSystemLogFile(name, log = systemLog) {
  const records = log.getRecords();
  const file = String(name).split("/").pop();
  let selected = records;
  if (file === "boot.log") selected = records.filter((record) => record.channel === "BOOT" || record.source === "boot");
  if (file === "wired.log") selected = records.filter((record) => record.channel === "WIRED");
  if (file === "applications.log") selected = records.filter((record) => ["APPLICATIONS", "WINDOW", "MEDIA"].includes(record.channel));
  if (!["boot.log", "wired.log", "applications.log", "system.log"].includes(file)) return "";
  if (!selected.length) {
    if (file === "wired.log") return "Wired is fictional in this interface. No external host discovery is performed.\n";
    return "No local events recorded yet.\n";
  }
  return selected.map(formatRecord).join("\n") + "\n";
}
