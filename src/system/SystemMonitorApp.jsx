import { useEffect, useMemo, useRef, useState } from "react";
import { systemLog } from "./eventLog.js";
import { getBrowserPerformance, getCommunicationChannels, getVirtualProcesses } from "./processState.js";
import { virtualFileSystem as vfs } from "../filesystem/vfs.js";

const tabs = ["processes", "performance", "logs", "channels", "storage"];

function useFrameTiming(enabled) {
  const [timing, setTiming] = useState(null);
  useEffect(() => {
    if (!enabled || document.hidden || typeof requestAnimationFrame !== "function") { setTiming(null); return undefined; }
    let frame = 0;
    let count = 0;
    let total = 0;
    let start = 0;
    let previous = 0;
    const tick = (now) => {
      if (!start) { start = now; previous = now; }
      else { count += 1; total += now - previous; previous = now; }
      if (now - start >= 1000) {
        setTiming({ fps: count * 1000 / (now - start), averageMs: count ? total / count : 0 });
        start = now; count = 0; total = 0;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    const visibility = () => {
      if (document.hidden) cancelAnimationFrame(frame);
      else { start = 0; previous = 0; count = 0; total = 0; frame = requestAnimationFrame(tick); }
    };
    document.addEventListener("visibilitychange", visibility);
    return () => { cancelAnimationFrame(frame); document.removeEventListener("visibilitychange", visibility); };
  }, [enabled]);
  return timing;
}

function formatDuration(milliseconds) {
  const seconds = Math.floor(milliseconds / 1000);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds % 3600 / 60);
  return [hours, minutes, seconds % 60].map((value) => String(value).padStart(2, "0")).join(":");
}

function formatBytes(bytes) {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(2) + " MB";
}

function VirtualTree({ path, depth = 0, maxDepth = 3 }) {
  let children = [];
  try { children = vfs.list(path, { all: true }); } catch { return null; }
  return <div className="monitor-tree-level" style={{ paddingLeft: depth * 12 }}>{children.map((node) => <div className="monitor-tree-item" key={node.path}><span>{node.type === "directory" ? "▱" : "·"}</span><code>{node.name}</code><small>{node.type}</small>{node.type === "directory" && depth < maxDepth && <VirtualTree path={node.path} depth={depth + 1} maxDepth={maxDepth} />}</div>)}</div>;
}

function SystemMonitorApp({ lang, windows, activeId, onWindowAction, bootStage }) {
  const ru = lang === "ru";
  const [tab, setTab] = useState("processes");
  const [revision, setRevision] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [channelFilter, setChannelFilter] = useState("");
  const [severityFilter, setSeverityFilter] = useState("");
  const [timeFilter, setTimeFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);
  const sessionStart = useRef(globalThis.performance?.timeOrigin ?? Date.now());

  useEffect(() => systemLog.subscribe(() => setRevision((value) => value + 1)), []);
  useEffect(() => vfs.subscribe(() => setRevision((value) => value + 1)), []);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const timing = useFrameTiming(tab === "performance");
  const processes = useMemo(() => getVirtualProcesses(windows, { now, activeId, hidden: document.hidden }), [windows, now, activeId]);
  const mediaStatus = document.querySelector(".media-player-status i")?.className || "unavailable";
  const storage = vfs.getStorageSummary();
  const channels = getCommunicationChannels({ windows, bootStage, mediaStatus, storagePersistent: storage.persistent, hidden: document.hidden });
  const rawLogs = systemLog.getRecords();
  const logs = rawLogs.filter((entry) => {
    if (channelFilter && entry.channel !== channelFilter) return false;
    if (severityFilter && entry.severity !== severityFilter) return false;
    if (timeFilter === "hour" && Date.parse(entry.timestamp) < now - 3600000) return false;
    if (timeFilter === "session" && Date.parse(entry.timestamp) < sessionStart.current) return false;
    if (search && !(entry.message + " " + entry.channel + " " + entry.source).toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  }).slice().reverse();
  const browserMetrics = getBrowserPerformance();
  const terminalSessions = windows.filter((item) => item.appId === "terminal").length;
  const renderingModules = windows.filter((item) => item.appId === "sysspectogram" && !item.minimized).length;

  const label = {
    processes: ru ? "ПРОЦЕССЫ" : "PROCESSES",
    performance: ru ? "ПРОИЗВОДИТЕЛЬНОСТЬ" : "PERFORMANCE",
    logs: ru ? "СИСТЕМНЫЕ ЛОГИ" : "SYSTEM LOGS",
    channels: ru ? "КАНАЛЫ СВЯЗИ" : "COMMUNICATION",
    storage: ru ? "ХРАНИЛИЩЕ" : "STORAGE",
  };

  return <section className="monitor-app">
    <div className="monitor-heading"><div><span className="app-kicker">COPLAND / LOCAL SESSION</span><h2>{ru ? "МОНИТОР СИСТЕМЫ" : "SYSTEM MONITOR"}</h2></div><small>{ru ? "БРАУЗЕРНАЯ VFS · БЕЗ ХОСТ-МЕТРИК" : "BROWSER VFS · NO HOST METRICS"}</small></div>
    <nav className="monitor-tabs" aria-label={ru ? "Разделы монитора" : "Monitor sections"}>{tabs.map((item) => <button key={item} type="button" className={tab === item ? "is-active" : ""} aria-pressed={tab === item} onClick={() => setTab(item)}>{label[item]}</button>)}</nav>
    {tab === "processes" && <div className="monitor-panel"><div className="monitor-summary"><span>{windows.length} {ru ? "ОКОН" : "WINDOWS"}</span><span>{terminalSessions} {ru ? "ТЕРМИНАЛЬНЫХ СЕССИЙ" : "TERMINAL SESSIONS"}</span><span>{formatDuration(now - sessionStart.current)} {ru ? "СЕССИЯ" : "SESSION"}</span></div><div className="monitor-table-wrap"><table className="monitor-table"><thead><tr><th>PID</th><th>{ru ? "ПРИЛОЖЕНИЕ" : "APPLICATION"}</th><th>{ru ? "ТИП" : "TYPE"}</th><th>{ru ? "СОСТОЯНИЕ" : "STATE"}</th><th>{ru ? "ВРЕМЯ" : "AGE"}</th><th>{ru ? "ДЕЙСТВИЯ" : "ACTIONS"}</th></tr></thead><tbody>{processes.map((process) => <tr key={process.windowId}><td>{process.pid}</td><td>{process.name}{process.active && <i className="monitor-active-dot" />}</td><td>{process.type}</td><td>{process.status}</td><td>{formatDuration(process.durationMs)}</td><td><button type="button" onClick={() => onWindowAction({ type: process.status === "minimized" ? "RESTORE" : "FOCUS", id: process.windowId })}>{ru ? "ФОКУС" : "FOCUS"}</button><button type="button" onClick={() => onWindowAction({ type: "CLOSE", id: process.windowId })}>{ru ? "ЗАКРЫТЬ" : "CLOSE"}</button></td></tr>)}</tbody></table>{!processes.length && <p>{ru ? "Нет открытых приложений." : "No open applications."}</p>}</div></div>}
    {tab === "performance" && <div className="monitor-panel monitor-metrics"><div className="monitor-metric"><span>{ru ? "ЧАСТОТА КАДРОВ" : "FRAME RATE"}</span><strong>{timing ? timing.fps.toFixed(1) + " fps" : (ru ? "ИЗМЕРЕНИЕ ОЖИДАЕТСЯ" : "MEASUREMENT PENDING")}</strong><small>{ru ? "Измерено в этой вкладке через requestAnimationFrame." : "Measured in this tab with requestAnimationFrame."}</small></div><div className="monitor-metric"><span>{ru ? "СРЕДНЕЕ ВРЕМЯ КАДРА" : "AVERAGE FRAME TIME"}</span><strong>{timing ? timing.averageMs.toFixed(2) + " ms" : "—"}</strong><small>{ru ? "Наблюдение доступно пока открыт этот экран." : "Measured while this panel is active."}</small></div><div className="monitor-metric"><span>{ru ? "ПАМЯТЬ JS" : "JS MEMORY"}</span><strong>{browserMetrics.memory ? formatBytes(browserMetrics.memory.usedBytes) : (ru ? "НЕ ПРЕДОСТАВЛЯЕТСЯ" : "NOT EXPOSED")}</strong><small>{browserMetrics.memory?.limitBytes ? (ru ? "Лимит браузера: " : "Browser limit: ") + formatBytes(browserMetrics.memory.limitBytes) : (ru ? "Браузер не открыл эту метрику." : "The browser does not expose a heap limit here.")}</small></div><div className="monitor-metric"><span>{ru ? "ВРЕМЯ СЕССИИ" : "SESSION UPTIME"}</span><strong>{formatDuration(now - sessionStart.current)}</strong><small>{ru ? "Виртуальная сессия этой вкладки." : "Virtual session in this page."}</small></div><div className="monitor-metric"><span>{ru ? "РЕНДЕРИНГ" : "RENDERING"}</span><strong>{renderingModules} {ru ? "МОДУЛЕЙ" : "MODULES"}</strong><small>{ru ? "Активный SysSpectogram Canvas; 0 означает что он закрыт/свернут." : "Active SysSpectogram canvas; 0 means it is closed/minimized."}</small></div><p className="monitor-note">{ru ? "CPU и RAM хоста не доступны этой виртуальной среде и не подменяются случайными значениями." : "Host CPU and RAM are unavailable to this virtual environment and are not replaced with random values."}</p></div>}
    {tab === "logs" && <div className="monitor-panel"><div className="monitor-log-filters"><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={ru ? "Поиск в сообщениях" : "Search messages"} /><select value={channelFilter} onChange={(event) => setChannelFilter(event.target.value)}><option value="">{ru ? "Все каналы" : "All channels"}</option>{[...new Set(rawLogs.map((entry) => entry.channel))].sort().map((channel) => <option key={channel} value={channel}>{channel}</option>)}</select><select value={severityFilter} onChange={(event) => setSeverityFilter(event.target.value)}><option value="">{ru ? "Все уровни" : "All severity"}</option>{["debug", "info", "ok", "warn", "error"].map((severity) => <option key={severity} value={severity}>{severity.toUpperCase()}</option>)}</select><select value={timeFilter} onChange={(event) => setTimeFilter(event.target.value)}><option value="all">{ru ? "За всё время" : "All time"}</option><option value="hour">{ru ? "Последний час" : "Last hour"}</option><option value="session">{ru ? "Эта сессия" : "This session"}</option></select></div><div className="monitor-log-list" key={revision}>{logs.map((entry) => <div className={"monitor-log-row severity-" + entry.severity} key={entry.id}><time>{new Date(entry.timestamp).toLocaleTimeString(lang === "ru" ? "ru-RU" : "en-GB")}</time><small>pid {entry.pid}</small><b>{entry.channel}</b><i>{entry.severity}</i><span>{entry.message}</span></div>)}</div>{!logs.length && <p>{ru ? "События пока не записаны." : "No events recorded yet."}</p>}</div>}
    {tab === "channels" && <div className="monitor-channel-list">{channels.map((channel) => <div className="monitor-channel" key={channel.id}><span><i className={channel.status === "ready" || channel.status === "active" || channel.status === "persistent" ? "is-ready" : ""} />{channel.id}</span><strong>{channel.status}</strong><small>{channel.detail}</small></div>)}</div>}
    {tab === "storage" && <div className="monitor-panel monitor-storage"><div className="monitor-summary"><span>{storage.userFiles} {ru ? "ПОЛЬЗ. ФАЙЛОВ" : "USER FILES"}</span><span>{storage.userDirectories} {ru ? "ПОЛЬЗ. ПАПОК" : "USER DIRECTORIES"}</span><span>{storage.protectedFiles} {ru ? "ЗАЩИЩЁННЫХ ФАЙЛОВ" : "PROTECTED FILES"}</span><span>≈ {formatBytes(storage.bytes)} · {storage.persistent ? "LOCAL STORAGE" : "MEMORY ONLY"}</span></div><div className="monitor-tree-root"><VirtualTree path="/" maxDepth={3} /></div>{!confirmReset ? <button type="button" className="monitor-reset" onClick={() => setConfirmReset(true)}>{ru ? "СБРОСИТЬ ПОЛЬЗОВАТЕЛЬСКИЕ ФАЙЛЫ" : "RESET USER FILES"}</button> : <div className="monitor-confirm"><span>{ru ? "Будут удалены только созданные пользователем файлы." : "Only user-created virtual files will be removed."}</span><button type="button" onClick={() => { vfs.reset(); setConfirmReset(false); }}>{ru ? "ПОДТВЕРДИТЬ" : "CONFIRM"}</button><button type="button" onClick={() => setConfirmReset(false)}>{ru ? "ОТМЕНА" : "CANCEL"}</button></div>}</div>}
  </section>;
}

export default SystemMonitorApp;
