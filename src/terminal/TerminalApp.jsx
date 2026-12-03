import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Terminal } from "@xterm/xterm";
import { FitAddon } from "@xterm/addon-fit";
import { WebLinksAddon } from "@xterm/addon-web-links";
import "@xterm/xterm/css/xterm.css";
import { useAudio } from "../audio/AudioProvider.jsx";
import { virtualFileSystem as vfs } from "../filesystem/vfs.js";
import AppIcon from "../components/icons/AppIcon.jsx";
import { createInformationCommands } from "./shell/commands/information.js";
import { createFilesystemCommands } from "./shell/commands/filesystem.js";
import { createTextCommands } from "./shell/commands/text.js";
import { createShellUtilityCommands } from "./shell/commands/shell.js";
import { createPortfolioCommands } from "./shell/commands/portfolio.js";
import { createPackageCommands } from "./shell/commands/packages.js";
import { createProcessCommands } from "./shell/commands/processes.js";
import { createServiceCommands } from "./shell/commands/services.js";
import { createNetworkCommands } from "./shell/commands/network.js";
import { createShell } from "./shell/runtime.js";
import { createInteractiveApp } from "./shell/interactive.js";
import { parseShell } from "./shell/parser.js";
import { createLineEditor } from "./lineEditor.js";
import { createTerminalTabManager, setTerminalDimensions } from "./TerminalSession.js";
import { getVirtualProcesses, getBrowserPerformance } from "../system/processState.js";
import { createServiceRegistry } from "../system/serviceState.js";
import { systemLog } from "../system/eventLog.js";
import { PROFILE } from "../data/profile.js";
import { NAVI_CONFIG } from "../config/navi.js";
import { color } from "./rendering.js";
import "./terminal.css";

const COMMANDS = [
  ...createShellUtilityCommands(), ...createInformationCommands(), ...createFilesystemCommands(),
  ...createTextCommands(), ...createPortfolioCommands(), ...createPackageCommands(),
  ...createProcessCommands(), ...createServiceCommands(), ...createNetworkCommands(),
];
const INTERACTIVE = new Set(["nano", "vim", "vi", "less", "more", "ranger", "top", "htop", "btop"]);

function terminalText(value) { return String(value ?? "").replace(/\r\n/g, "\n").replace(/\n/g, "\r\n"); }

function pathForPrompt(path, home) {
  if (path === home) return "~";
  if (path.startsWith(`${home}/`)) return `~/${path.slice(home.length + 1)}`;
  return path;
}

function ttyLabel(id) { return id.replace("tty-", "TTY-"); }

export default function TerminalApp({ lang, windows = [], activeId, onWindowAction, onOpen, onReboot, onShutdown }) {
  const hostRef = useRef(null);
  const terminalRef = useRef(null);
  const managerRef = useRef(null);
  const activeTabIdRef = useRef(null);
  const editorRef = useRef(null);
  const interactiveRef = useRef(null);
  const jobsRef = useRef(new Map());
  const contextRef = useRef({});
  const [tabVersion, setTabVersion] = useState(0);
  const [activeTabId, setActiveTabId] = useState("tty-1");
  const audio = useAudio();
  const tabsManager = useMemo(() => createTerminalTabManager({ locale: lang }), []);
  const audioRef = useRef(audio);
  audioRef.current = audio;
  contextRef.current = { windows, activeId, onWindowAction, onOpen, onReboot, onShutdown, lang };
  managerRef.current = tabsManager;
  activeTabIdRef.current = activeTabId;

  const servicesRef = useRef(null);
  if (!servicesRef.current) {
    const media = {
      get status() { return audioRef.current.status; },
      get source() { return audioRef.current.source; },
      get playing() { return audioRef.current.playing; },
      get volume() { return audioRef.current.volume; },
      setVolume(value) { audioRef.current.setVolume(value); },
      play() { if (!audioRef.current.playing) audioRef.current.togglePlayback(); },
      pause() { if (audioRef.current.playing) audioRef.current.togglePlayback(); },
    };
    const serviceRegistry = createServiceRegistry({
      getWindows: () => contextRef.current.windows,
      media,
      systemLog,
      boot: { reboot: () => contextRef.current.onReboot?.() },
    });
    servicesRef.current = {
      vfs,
      systemLog,
      serviceRegistry,
      media,
      performance: { get memory() { return globalThis.performance?.memory ?? null; } },
      now: () => new Date(),
      getProcesses: () => getVirtualProcesses(contextRef.current.windows, { now: Date.now(), activeId: contextRef.current.activeId, hidden: document.hidden }),
      closeProcess: (id) => contextRef.current.onWindowAction?.({ type: "CLOSE", id }),
      cancelJob: (id) => jobsRef.current.get(id)?.abort?.(),
      openApp: (id) => contextRef.current.onOpen?.(id),
      openFile: (path) => contextRef.current.onOpen?.("file-viewer", { payload: { path } }),
      reboot: () => contextRef.current.onReboot?.(),
      shutdown: () => contextRef.current.onShutdown?.(),
      getBrowserPerformance,
    };
  }
  const shellRef = useRef(null);
  if (!shellRef.current) shellRef.current = createShell({ registry: COMMANDS, services: servicesRef.current });

  const promptFor = useCallback((tab) => {
    if (!tab) return `${color(PROFILE.identity.nickname, "name")}@${color(NAVI_CONFIG.hostname, "muted")}:${color("~", "field")}${color("$ ", "success")}`;
    const session = tab.session;
    const symbolRole = session.lastExitCode === 0 ? "success" : "error";
    return `${color(session.env.USER, "name")}@${color(NAVI_CONFIG.hostname, "muted")}:${color(pathForPrompt(session.cwd, session.env.HOME), "field")}${color("$ ", symbolRole)}`;
  }, []);

  const writeForTab = useCallback((tabId, raw, { record = true, colorRole } = {}) => {
    const terminal = terminalRef.current;
    const normalized = terminalText(colorRole ? color(raw, colorRole) : raw);
    const manager = managerRef.current;
    if (record) manager?.append(tabId, normalized);
    if (terminal && activeTabIdRef.current === tabId) {
      terminal.write(normalized, () => {
        if (activeTabIdRef.current === tabId) terminal.scrollToBottom();
      });
    }
  }, []);

  const redrawEditor = useCallback((tabId) => {
    const terminal = terminalRef.current;
    const tab = managerRef.current?.get(tabId);
    const editor = editorRef.current;
    if (!terminal || !tab || !editor || activeTabIdRef.current !== tabId) return;
    const state = editor.state;
    const prefix = state.searching ? `(reverse-i-search)\`${state.search}\`: ` : promptFor(tab);
    let line = `\r\x1b[2K${prefix}${color(state.value, "value")}`;
    const back = state.value.length - state.cursor;
    if (back > 0) line += `\x1b[${back}D`;
    writeForTab(tabId, line);
  }, [promptFor, writeForTab]);

  const showPrompt = useCallback((tabId) => {
    const tab = managerRef.current?.get(tabId);
    if (tab) writeForTab(tabId, promptFor(tab));
  }, [promptFor, writeForTab]);

  const clearInteractive = useCallback((tabId, app) => {
    if (app && interactiveRef.current !== app) return;
    app?.dispose?.();
    interactiveRef.current = null;
    writeForTab(tabId, "\x1b[0m\x1b[2J\x1b[H");
    showPrompt(tabId);
    editorRef.current = createLineEditor({
      getHistory: () => managerRef.current?.get(tabId)?.session.history ?? [],
      onComplete: (line, cursor) => shellRef.current.complete(line, cursor, managerRef.current.get(tabId).session),
    });
  }, [showPrompt, writeForTab]);

  const startInteractive = useCallback((tab, name, args) => {
    const tabId = tab.id;
    const file = args[0] ?? null;
    const context = {
      vfs,
      session: tab.session,
      path: name === "ranger" ? (file ?? tab.session.cwd) : file,
      getProcesses: servicesRef.current.getProcesses,
      closeProcess: servicesRef.current.closeProcess,
      openFile: servicesRef.current.openFile,
    };
    const app = createInteractiveApp(name, context);
    if (!app) return false;
    tab.session.history.push(`${name}${args.length ? ` ${args.join(" ")}` : ""}`);
    tab.session.lastExitCode = 0;
    interactiveRef.current = app;
    const surface = { get cols() { return terminalRef.current?.cols ?? 80; }, get rows() { return terminalRef.current?.rows ?? 24; }, write: (value) => writeForTab(tabId, value) };
    app.render(surface);
    terminalRef.current?.scrollToBottom();
    return true;
  }, [clearInteractive, writeForTab]);

  const executeLine = useCallback(async (raw, tabId) => {
    const tab = managerRef.current?.get(tabId);
    if (!tab) return;
    if (!raw.trim()) { showPrompt(tabId); return; }
    const parsed = parseShell(raw, { env: tab.session.env, cwd: tab.session.cwd, aliases: tab.session.aliases });
    const node = parsed.chains.length === 1 && parsed.chains[0].pipeline.length === 1 ? parsed.chains[0].pipeline[0] : null;
    if (node && INTERACTIVE.has(node.argv[0]) && node.stdinPath === null && node.stdoutPath === null) {
      if (startInteractive(tab, node.argv[0], node.argv.slice(1))) return;
    }
    const controller = new AbortController();
    jobsRef.current.set(tabId, controller);
    let streamed = false;
    try {
      const result = await shellRef.current.execute(raw, tab.session, controller.signal, {
        onOutput: (chunk, metadata) => { streamed = true; writeForTab(tabId, chunk, { colorRole: metadata?.stream === "stderr" ? "error" : undefined }); },
      });
      if (!streamed) {
        if (result.stdout) writeForTab(tabId, result.stdout);
        if (result.stderr) writeForTab(tabId, result.stderr, { colorRole: "error" });
      }
      if (tab.session.exitRequested) {
        const window = contextRef.current.windows.find((item) => item.appId === "terminal");
        if (window) contextRef.current.onWindowAction?.({ type: "CLOSE", id: window.id });
        return;
      }
    } finally {
      jobsRef.current.delete(tabId);
    }
    showPrompt(tabId);
  }, [showPrompt, startInteractive, writeForTab]);

  const makeEditor = useCallback((tabId) => createLineEditor({
    getHistory: () => managerRef.current?.get(tabId)?.session.history ?? [],
    onComplete: (line, cursor) => shellRef.current.complete(line, cursor, managerRef.current.get(tabId).session),
  }), []);

  useEffect(() => {
    if (!hostRef.current) return undefined;
    const terminal = new Terminal({
      allowProposedApi: false,
      cursorBlink: true,
      cursorStyle: "block",
      convertEol: false,
      scrollOnUserInput: true,
      fontFamily: '"Fira Code", "IBM Plex Mono", monospace',
      fontSize: 12,
      lineHeight: 1.35,
      scrollback: 5000,
      theme: { background: "#101a20", foreground: "#d3dfe2", cursor: "#a7c9d2", cursorAccent: "#101a20", selectionBackground: "#4b6878", black: "#101a20", blue: "#81aabd", cyan: "#8ebac4", white: "#dce6e8", brightBlack: "#647d85", brightBlue: "#a3c2cf", brightCyan: "#b1d0d8", brightWhite: "#f1f5f5" },
    });
    const fit = new FitAddon();
    terminal.loadAddon(fit);
    terminal.loadAddon(new WebLinksAddon((_event, uri) => {
      if (/^https?:\/\//i.test(uri)) window.open(uri, "_blank", "noopener,noreferrer");
    }));
    terminal.open(hostRef.current);
    terminalRef.current = terminal;
    const syncSize = (columns = terminal.cols, rows = terminal.rows) => {
      const active = managerRef.current?.get(activeTabIdRef.current);
      if (active) setTerminalDimensions(active.session, columns, rows);
    };
    const resizeSubscription = terminal.onResize(({ cols, rows }) => syncSize(cols, rows));
    const fitTerminal = () => {
      try {
        fit.fit();
        syncSize();
      } catch { /* hidden or zero-sized terminal */ }
    };
    const observer = typeof ResizeObserver === "function" ? new ResizeObserver(fitTerminal) : null;
    observer?.observe(hostRef.current);
    window.addEventListener("resize", fitTerminal, { passive: true });
    requestAnimationFrame(() => { fitTerminal(); terminal.focus(); });

    const first = managerRef.current.active();
    if (!first.transcript) {
      const intro = lang === "ru" ? "Локальная оболочка Copland · ввод выполняется только в виртуальной VFS.\r\nВведите help для списка команд.\r\n" : "Copland local shell · commands run only against the virtual VFS.\r\nType help for available commands.\r\n";
      writeForTab(first.id, intro);
      showPrompt(first.id);
    } else terminal.write(first.transcript);
    editorRef.current = makeEditor(first.id);

    const subscription = terminal.onData((data) => {
      const tabId = activeTabIdRef.current;
      const tab = managerRef.current?.get(tabId);
      if (!tab) return;
      const app = interactiveRef.current;
      if (app) {
        const surface = { cols: terminal.cols, rows: terminal.rows, write: (value) => writeForTab(tabId, value) };
        app.handleInput(data, surface);
        if (app.state?.mode === "done") clearInteractive(tabId, app);
        else app.render(surface);
        terminal.scrollToBottom();
        return;
      }
      const running = jobsRef.current.get(tabId);
      if (running) { if (data === "\x03") running.abort(); return; }
      if (!editorRef.current) editorRef.current = makeEditor(tabId);
      const event = editorRef.current.handle(data);
      if (["edit", "complete", "search", "search-accept", "search-cancel"].includes(event.type)) redrawEditor(tabId);
      else if (event.type === "completions") {
        writeForTab(tabId, `\r\n${event.matches.join("    ")}\r\n`);
        redrawEditor(tabId);
      } else if (event.type === "submit") {
        writeForTab(tabId, "\r\n");
        const editor = editorRef.current;
        editorRef.current = makeEditor(tabId);
        void executeLine(event.value, tabId);
      } else if (event.type === "cancel") {
        writeForTab(tabId, "^C\r\n");
        showPrompt(tabId);
      } else if (event.type === "clear") {
        writeForTab(tabId, "\x1b[2J\x1b[H");
        redrawEditor(tabId);
      }
    });

    return () => {
      subscription.dispose();
      resizeSubscription.dispose();
      observer?.disconnect();
      window.removeEventListener("resize", fitTerminal);
      for (const controller of jobsRef.current.values()) controller.abort();
      jobsRef.current.clear();
      interactiveRef.current?.dispose?.();
      terminal.dispose();
      terminalRef.current = null;
    };
  }, []);

  useEffect(() => {
    const terminal = terminalRef.current;
    const manager = managerRef.current;
    if (!terminal || !manager) return;
    manager.setLocale(lang);
    manager.activate(activeTabId);
    const tab = manager.get(activeTabId);
    if (!tab) return;
    terminal.reset();
    if (tab.transcript) terminal.write(tab.transcript, () => terminal.scrollToBottom());
    else {
      const intro = lang === "ru" ? "Новая локальная сессия Copland.\r\n" : "New Copland local shell session.\r\n";
      writeForTab(tab.id, intro);
      showPrompt(tab.id);
    }
    editorRef.current = makeEditor(tab.id);
    terminal.focus();
  }, [activeTabId, lang, makeEditor, showPrompt, writeForTab]);

  useEffect(() => {
    const terminal = terminalRef.current;
    if (!terminal || terminal.cols < 20) return;
    const active = managerRef.current.get(activeTabId);
    if (!active) return;
    setTerminalDimensions(active.session, terminal.cols, terminal.rows);
  }, [activeTabId, tabVersion]);

  const addTab = () => {
    const tab = tabsManager.add();
    setActiveTabId(tab.id);
    setTabVersion((version) => version + 1);
  };
  const closeTab = (event, id) => {
    event.stopPropagation();
    if (!tabsManager.close(id)) return;
    if (jobsRef.current.has(id)) jobsRef.current.get(id).abort();
    setActiveTabId(tabsManager.activeId);
    setTabVersion((version) => version + 1);
  };
  const tabList = tabsManager.list();
  return <section className="terminal-app terminal-xterm-app" aria-label={lang === "ru" ? "Виртуальный терминал Copland" : "Copland virtual terminal"}>
    <div className="terminal-tabs" role="tablist" aria-label={lang === "ru" ? "Терминальные сессии" : "Terminal sessions"}>
      {tabList.map((tab) => <div className={`terminal-tab${tab.active ? " is-active" : ""}`} key={tab.id} role="presentation"><button type="button" role="tab" aria-selected={tab.active} onClick={() => { setActiveTabId(tab.id); setTabVersion((version) => version + 1); }}>{ttyLabel(tab.id)}</button>{tabList.length > 1 && <button type="button" className="terminal-tab-close" aria-label={`${lang === "ru" ? "Закрыть" : "Close"} ${ttyLabel(tab.id)}`} onClick={(event) => closeTab(event, tab.id)}>×</button>}</div>)}
      <button type="button" className="terminal-tab-add" onClick={addTab} aria-label={lang === "ru" ? "Новая вкладка терминала" : "New terminal tab"}>+</button>
      <span className="terminal-tab-context"><AppIcon name="terminal" size={12} /> COPLAND SHELL</span>
    </div>
    <div className="terminal-screen" ref={hostRef} onClick={() => terminalRef.current?.focus()} />
  </section>;
}
