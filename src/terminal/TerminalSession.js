import { createShellSession } from "./shell/session.js";

const MAX_TRANSCRIPT_BYTES = 512 * 1024;

export function setTerminalDimensions(session, columns, rows) {
  if (!session || !Number.isFinite(columns) || !Number.isFinite(rows) || columns < 1 || rows < 1) return false;
  const next = { columns: Math.floor(columns), rows: Math.floor(rows) };
  if (session.terminalSize?.columns === next.columns && session.terminalSize?.rows === next.rows) return false;
  session.terminalSize = next;
  return true;
}

export function createTerminalTabManager({ locale = "en", initialSession } = {}) {
  let nextId = 1;
  let currentLocale = locale === "ru" ? "ru" : "en";
  const makeTab = (session) => {
    const id = session?.id ?? `tty-${nextId}`;
    const suffix = Number(String(id).match(/(\d+)$/)?.[1] ?? nextId);
    nextId = Math.max(nextId, suffix + 1);
    return { id, session: session ?? createShellSession({ id, locale }), transcript: "", input: "" };
  };
  const tabs = [makeTab(initialSession)];
  let activeId = tabs[0].id;
  return {
    list() { return tabs.map((tab) => ({ id: tab.id, active: tab.id === activeId, cwd: tab.session.cwd, transcriptBytes: new TextEncoder().encode(tab.transcript).byteLength })); },
    get(id = activeId) { return tabs.find((tab) => tab.id === id) ?? null; },
    active() { return tabs.find((tab) => tab.id === activeId) ?? null; },
    add() {
      const tab = makeTab(createShellSession({ id: `tty-${nextId}`, locale: currentLocale }));
      tabs.push(tab); activeId = tab.id; return tab;
    },
    setLocale(value) {
      currentLocale = value === "ru" ? "ru" : "en";
      const lang = currentLocale === "ru" ? "ru_RU.UTF-8" : "en_US.UTF-8";
      for (const tab of tabs) {
        tab.session.locale = currentLocale;
        tab.session.env.LANG = lang;
      }
      return currentLocale;
    },
    activate(id) { if (!tabs.some((tab) => tab.id === id)) return false; activeId = id; return true; },
    close(id = activeId) {
      if (tabs.length <= 1) return false;
      const index = tabs.findIndex((tab) => tab.id === id);
      if (index < 0) return false;
      tabs.splice(index, 1);
      if (activeId === id) activeId = tabs[Math.max(0, index - 1)].id;
      return true;
    },
    append(id, value) {
      const tab = tabs.find((item) => item.id === id);
      if (!tab) return false;
      tab.transcript += String(value ?? "");
      const encoded = new TextEncoder().encode(tab.transcript);
      if (encoded.byteLength > MAX_TRANSCRIPT_BYTES) tab.transcript = new TextDecoder().decode(encoded.slice(encoded.byteLength - MAX_TRANSCRIPT_BYTES));
      return true;
    },
    setInput(id, value) { const tab = tabs.find((item) => item.id === id); if (!tab) return false; tab.input = String(value); return true; },
    get activeId() { return activeId; },
  };
}

export const createTerminalSession = createShellSession;
