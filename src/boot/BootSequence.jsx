import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { APP_REGISTRY } from "../windows/apps.js";
import { virtualFileSystem as vfs } from "../filesystem/vfs.js";
import { systemLog } from "../system/eventLog.js";
import { NAVI_CONFIG } from "../config/navi.js";
import { PROFILE } from "../data/profile.js";
import { HOME_PATH } from "../filesystem/seed.js";
import { playSystemSound } from "../system/systemAudio.js";

const BOOT_USER = `${PROFILE.identity.nickname}@${NAVI_CONFIG.hostname}`;

const bootDefinitions = {
  en: {
    open: "COPLAND OS ENTERPRISE / NAVI PERSONAL COMPUTER",
    subtitle: "VIRTUAL STARTUP CONSOLE · THIS BROWSER ONLY",
    skip: "Skip startup →",
    verbose: "VERBOSE",
    quiet: "COMPACT",
    welcome: "Starting local interactive session…",
    lines: [
      { channel: "KERNEL", pid: 1, severity: "ok", message: "Core runtime initialized.", delay: 270 },
      { channel: "SESSION", pid: 1, severity: "ok", message: `Loaded Copland session configuration for ${BOOT_USER}.`, delay: 310 },
      { channel: "VFS", pid: 24, severity: "ok", message: "Mounted the system filesystem at /.", delay: 330 },
      { channel: "VFS", pid: 24, severity: "ok", message: `Resolved ${HOME_PATH} and read-only system records.`, delay: 280 },
      { channel: "INPUT", pid: 8, severity: "ok", message: "Registered pointer, keyboard and touch interaction handlers.", delay: 300 },
      { channel: "DISPLAY", pid: 9, severity: "ok", message: "Initialized SVG/CSS desktop compositor.", delay: 310 },
      { channel: "AUDIO", pid: 12, severity: "info", message: "Shared media interface ready; no source is configured.", delay: 280 },
      { channel: "APPLICATIONS", pid: 18, severity: "ok", message: `Registered ${APP_REGISTRY.length} local application modules.`, delay: 320 },
      { channel: "APPLICATIONS", pid: 18, severity: "ok", message: "Project interfaces are available as browser-local demonstrations.", delay: 300 },
      { channel: "NETWORK", pid: 31, severity: "info", message: "WIRED channel initialized as a fictional local narrative.", delay: 290 },
      { channel: "KERNEL", pid: 1, severity: "ok", message: "Browser sandbox active; host commands are not exposed.", delay: 300 },
      { channel: "SESSION", pid: 1, severity: "ok", message: "Local session ready. No pointer or form data is transmitted.", delay: 240 },
    ],
    verboseLines: [
      { channel: "VFS", pid: 24, severity: "ok", message: "Verified seeded document index and virtual log endpoints.", delay: 0 },
      { channel: "DISPLAY", pid: 9, severity: "ok", message: "Canvas and frame rendering remain inactive until their app is opened.", delay: 0 },
      { channel: "NETWORK", pid: 31, severity: "info", message: "External service discovery is disabled in the local environment.", delay: 0 },
    ],
  },
  ru: {
    open: "COPLAND OS ENTERPRISE / ПЕРСОНАЛЬНЫЙ КОМПЬЮТЕР NAVI",
    subtitle: "КОНСОЛЬ ВИРТУАЛЬНОГО ЗАПУСКА · ВЫПОЛНЯЕТСЯ В ЭТОМ БРАУЗЕРЕ",
    skip: "Пропустить запуск →",
    verbose: "ПОДРОБНО",
    quiet: "КОМПАКТНО",
    welcome: "Запуск локального интерактивного сеанса…",
    lines: [
      { channel: "KERNEL", pid: 1, severity: "ok", message: "Запущено системное ядро интерфейса.", delay: 270 },
      { channel: "SESSION", pid: 1, severity: "ok", message: `Загружена конфигурация Copland для ${BOOT_USER}.`, delay: 310 },
      { channel: "VFS", pid: 24, severity: "ok", message: "Подключена файловая система /.", delay: 330 },
      { channel: "VFS", pid: 24, severity: "ok", message: `Найдены ${HOME_PATH} и системные записи только для чтения.`, delay: 280 },
      { channel: "INPUT", pid: 8, severity: "ok", message: "Зарегистрированы указатель, клавиатура и сенсорное управление.", delay: 300 },
      { channel: "DISPLAY", pid: 9, severity: "ok", message: "Инициализирован SVG/CSS-композитор рабочего стола.", delay: 310 },
      { channel: "AUDIO", pid: 12, severity: "info", message: "Общий медиаинтерфейс готов; источник не настроен.", delay: 280 },
      { channel: "APPLICATIONS", pid: 18, severity: "ok", message: `Зарегистрировано локальных модулей: ${APP_REGISTRY.length}.`, delay: 320 },
      { channel: "APPLICATIONS", pid: 18, severity: "ok", message: "Интерфейсы проектов доступны как браузерные демонстрации.", delay: 300 },
      { channel: "NETWORK", pid: 31, severity: "info", message: "Канал WIRED запущен как вымышленная локальная история.", delay: 290 },
      { channel: "KERNEL", pid: 1, severity: "ok", message: "Песочница активна; команды хост-системы недоступны.", delay: 300 },
      { channel: "SESSION", pid: 1, severity: "ok", message: "Локальный сеанс готов. Данные указателя и форм не отправляются.", delay: 240 },
    ],
    verboseLines: [
      { channel: "VFS", pid: 24, severity: "ok", message: "Проверены индекс документов и виртуальные журналы.", delay: 0 },
      { channel: "DISPLAY", pid: 9, severity: "ok", message: "Canvas и кадровый рендеринг ждут открытия соответствующего приложения.", delay: 0 },
      { channel: "NETWORK", pid: 31, severity: "info", message: "Поиск внешних сервисов отключён в локальной среде.", delay: 0 },
    ],
  },
};

function BootEyeMark() {
  return <svg className="copland-boot-eye" viewBox="0 0 100 100" aria-hidden="true"><circle className="boot-eye-outer" cx="50" cy="50" r="43" /><circle className="boot-eye-dash" cx="50" cy="50" r="37" /><circle className="boot-eye-segment" cx="50" cy="50" r="29" /><circle className="boot-eye-track" cx="50" cy="50" r="24" /><circle className="boot-eye-track boot-eye-inner" cx="50" cy="50" r="16" /><circle className="boot-eye-core" cx="50" cy="50" r="10" /><path className="boot-eye-brackets" d="M25 36 Q12 50 25 64 M75 36 Q88 50 75 64 M45 68 Q46 83 50 87 Q54 83 55 68" /></svg>;
}

export default function BootSequence({ active, lang = "en", onComplete, onPhaseChange }) {
  const [shown, setShown] = useState([]);
  const [phase, setPhase] = useState("boot");
  const [verbose, setVerbose] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const startTime = useRef(0);
  const hasVerbose = useRef(false);
  const lines = useMemo(() => bootDefinitions[lang] ?? bootDefinitions.en, [lang]);

  useEffect(() => {
    if (!active) return undefined;
    let timer;
    let index = 0;
    let disposed = false;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    startTime.current = performance.now();
    setPhase("boot");
    setShown([]);
    setElapsed(0);
    setVerbose(false);
    hasVerbose.current = false;
    onPhaseChange("boot");
    const reveal = () => {
      if (disposed) return;
      if (index >= lines.lines.length) {
        setPhase("assembly");
        onPhaseChange("assembly");
        systemLog.append({ channel: "DISPLAY", severity: "ok", source: "boot", pid: 9, message: "Assembling Copland desktop presentation." });
        timer = window.setTimeout(onComplete, reduced ? 80 : 1450);
        return;
      }
      let definition = lines.lines[index];
      if (definition.channel === "VFS" && definition.message.toLowerCase().includes("mounted")) {
        const summary = vfs.getStorageSummary();
        definition = { ...definition, severity: summary.persistent ? "ok" : "warn", message: `${definition.message} ${summary.persistent ? "Persistent browser storage is available." : "Using a memory-only session because browser storage is unavailable."}` };
      }
      const row = { ...definition, elapsed: Math.max(0, performance.now() - startTime.current) };
      if (definition.channel === "KERNEL" && index === 0) playSystemSound("powerOn");
      else if (definition.channel === "DISPLAY") playSystemSound("eye");
      else if (definition.channel === "NETWORK") playSystemSound("connect");
      setShown((current) => [...current, row]);
      systemLog.append({ channel: definition.channel, severity: definition.severity, source: "boot", pid: definition.pid, message: definition.message });
      setElapsed(row.elapsed);
      index += 1;
      timer = window.setTimeout(reveal, reduced ? 22 : definition.delay);
    };
    timer = window.setTimeout(reveal, reduced ? 10 : 100);
    const clock = window.setInterval(() => setElapsed(performance.now() - startTime.current), 120);
    return () => { disposed = true; window.clearTimeout(timer); window.clearInterval(clock); };
  }, [active, lines, onComplete, onPhaseChange]);

  const skip = useCallback(() => {
    systemLog.append({ channel: "BOOT", severity: "info", source: "boot", pid: 1, message: "Visitor skipped the virtual startup sequence." });
    onPhaseChange("ready");
    onComplete();
  }, [onComplete, onPhaseChange]);
  const revealVerbose = () => {
    setVerbose((current) => !current);
    if (verbose || hasVerbose.current) return;
    hasVerbose.current = true;
    const extra = lines.verboseLines.map((line) => ({ ...line, elapsed: performance.now() - startTime.current, verbose: true }));
    setShown((current) => [...current, ...extra]);
    for (const line of extra) systemLog.append({ channel: line.channel, severity: line.severity, source: "boot", pid: line.pid, message: line.message });
  };

  if (!active) return null;
  if (phase === "assembly") return <div className="boot-assembly" aria-hidden="true"><span className="boot-scanline" /></div>;
  const ru = lang === "ru";
  const elapsedLabel = (milliseconds) => `[${(milliseconds / 1000).toFixed(3).padStart(6, "0")}]`;
  return (
    <div className="copland-boot" role="dialog" aria-modal="true" aria-label={ru ? "Виртуальный запуск Copland" : "Virtual Copland startup"}>
      <div className="copland-boot-card">
        <header className="copland-boot-brand"><BootEyeMark /><h1>{NAVI_CONFIG.systemName}</h1><p>{NAVI_CONFIG.systemMark} / x86_64 BROWSER RUNTIME</p></header>
        <div className="copland-boot-head"><span>{lines.subtitle}</span><div><button type="button" onClick={revealVerbose}>{verbose ? lines.quiet : lines.verbose}</button><button type="button" onClick={skip}>{lines.skip}</button></div></div>
        <section className="copland-boot-log" aria-live="polite" aria-relevant="additions"><p className="boot-log-opening">{lines.open}</p><p className="boot-log-note">{ru ? "Copland работает в браузере и не запускает ОС на устройстве." : "Copland runs inside this browser; the host system is not booting."}</p>{shown.filter((line) => !line.verbose || verbose).map((line, index) => <p key={`${index}-${line.channel}`} className={`boot-log-line severity-${line.severity}`}><time>{elapsedLabel(line.elapsed)}</time><small>pid {String(line.pid).padStart(3, "0")}</small><b>{line.channel}</b><i>[ {line.severity === "ok" ? " OK " : line.severity.toUpperCase()} ]</i><span>{line.message}</span></p>)}{shown.some((line) => line.message === lines.lines.at(-1).message) && <p className="boot-log-welcome">{lines.welcome}</p>}</section>
        <footer className="copland-boot-status"><span>{ru ? "ЛОКАЛЬНАЯ ИНИЦИАЛИЗАЦИЯ" : "LOCAL INITIALIZATION"}</span><span>{elapsedLabel(elapsed)}</span><span><i /> {ru ? "БРАУЗЕРНАЯ СРЕДА" : "BROWSER ENVIRONMENT"}</span></footer>
      </div>
    </div>
  );
}
