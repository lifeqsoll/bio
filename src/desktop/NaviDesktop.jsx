import { useEffect, useRef, useState } from "react";
import IdentityPanel from "./IdentityPanel.jsx";
import MechanicalEye from "./MechanicalEye.jsx";
import NetworkBackground from "./NetworkBackground.jsx";
import RadialNavigation from "./RadialNavigation.jsx";
import SystemIndicators from "./SystemIndicators.jsx";
import MediaPlayer from "../audio/MediaPlayer.jsx";
import { AudioProvider } from "../audio/AudioProvider.jsx";
import WindowManager from "../windows/WindowManager.jsx";
import LifecycleScreen from "../system/LifecycleScreen.jsx";
import { readLockShortcut, readScreensaverMinutes } from "../system/lifecycle.js";
import { playSystemSound } from "../system/systemAudio.js";

function storedFlag(key) {
  try { return window.localStorage.getItem(key) === "true"; } catch { return false; }
}

function browserStorage() { try { return window.localStorage; } catch { return null; } }

export default function NaviDesktop({ route, lang, onLanguageChange, onReboot, onShutdown, onPowerOn, lifecycle, onLifecycleChange, bootStage }) {
  const managerRef = useRef(null);
  const connectionTimer = useRef(0);
  const [reducedMotion, setReducedMotion] = useState(storedFlag("navi-reduced-motion-v1"));
  const [connection, setConnection] = useState(false);
  const [branchesOpen, setBranchesOpen] = useState(false);
  const [screensaverMinutes, setScreensaverMinutes] = useState(() => readScreensaverMinutes(browserStorage()));
  const activityAt = useRef(Date.now());
  useEffect(() => {
    const updateMotion = () => setReducedMotion(storedFlag("navi-reduced-motion-v1") || window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    window.addEventListener("storage", updateMotion);
    window.addEventListener("navi-preferences-change", updateMotion);
    return () => { window.removeEventListener("storage", updateMotion); window.removeEventListener("navi-preferences-change", updateMotion); };
  }, []);
  useEffect(() => () => window.clearTimeout(connectionTimer.current), []);
  useEffect(() => {
    const updatePreferences = () => setScreensaverMinutes(readScreensaverMinutes(browserStorage()));
    window.addEventListener("copland-preferences-change", updatePreferences);
    return () => window.removeEventListener("copland-preferences-change", updatePreferences);
  }, []);
  useEffect(() => {
    if (lifecycle.current !== "DESKTOP" || screensaverMinutes === 0) return undefined;
    const timer = window.setInterval(() => {
      if (!document.hidden && Date.now() - activityAt.current >= screensaverMinutes * 60000) {
        onLifecycleChange("SCREENSAVER");
        activityAt.current = Date.now();
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [lifecycle.current, onLifecycleChange, screensaverMinutes]);
  useEffect(() => {
    const isActive = () => lifecycle.current === "DESKTOP";
    let lastPointer = 0;
    const recordActivity = (event) => {
      if (!isActive() || event.target?.closest?.(".lifecycle-screen")) return;
      const now = Date.now();
      if (event.type !== "pointermove" || now - lastPointer > 300) {
        activityAt.current = now;
        lastPointer = now;
      }
    };
    const shortcutMatches = (event) => {
      const shortcut = readLockShortcut(browserStorage());
      if (shortcut === "disabled" || event.code !== "KeyL") return false;
      return shortcut === "Alt+Shift+L" ? event.altKey && event.shiftKey && !event.ctrlKey : event.ctrlKey && event.altKey && !event.shiftKey;
    };
    const keyCapture = (event) => {
      if (shortcutMatches(event) && lifecycle.current === "DESKTOP") {
        event.preventDefault(); event.stopImmediatePropagation(); onLifecycleChange("LOCKED"); return;
      }
      if (!["SCREENSAVER", "LOCKED"].includes(lifecycle.current) || event.key === "Shift" || event.key === "Alt" || event.key === "Control" || event.key === "Meta") return;
      event.preventDefault(); event.stopImmediatePropagation(); onLifecycleChange("DESKTOP"); activityAt.current = Date.now();
    };
    for (const type of ["pointerdown", "pointermove", "keydown", "touchstart", "wheel"]) window.addEventListener(type, recordActivity, { passive: true });
    document.addEventListener("keydown", keyCapture, true);
    return () => {
      for (const type of ["pointerdown", "pointermove", "keydown", "touchstart", "wheel"]) window.removeEventListener(type, recordActivity);
      document.removeEventListener("keydown", keyCapture, true);
    };
  }, [lifecycle.current, onLifecycleChange]);
  useEffect(() => {
    if (lifecycle.current === "SCREENSAVER") playSystemSound("screensaver");
    else if (lifecycle.current === "LOCKED") playSystemSound("lock");
    else if (lifecycle.current === "SHUTDOWN") playSystemSound("shutdown");
    else if (lifecycle.current === "DESKTOP" && lifecycle.previous === "LOCKED") playSystemSound("unlock");
    else if (lifecycle.current === "DESKTOP" && lifecycle.previous === "SCREENSAVER") playSystemSound("resume");
    else if (lifecycle.current === "DESKTOP" && lifecycle.previous === "INITIALIZING") playSystemSound("ready");
  }, [lifecycle]);
  const open = (appId, openOptions = {}) => {
    playSystemSound(appId === "network" ? "connect" : "open");
    if (appId === "network") {
      setConnection(true);
      window.clearTimeout(connectionTimer.current);
      connectionTimer.current = window.setTimeout(() => setConnection(false), 1100);
    }
    window.setTimeout(() => managerRef.current?.open(appId, openOptions), appId === "network" ? 180 : 0);
  };

  return (
    <AudioProvider>
    <main className={`navi-desktop${connection ? " is-connecting" : ""}${branchesOpen ? " has-open-branches" : ""}`} data-stage={bootStage} data-lifecycle={lifecycle.current}>
      <NetworkBackground />
      <div className="desktop-grid" aria-hidden="true" />
      <IdentityPanel lang={lang} onOpen={open} />
      <SystemIndicators lang={lang} />
      <div className="desktop-title"><span>COPLAND OS ENTERPRISE / NAVI</span><small>{lang === "ru" ? "БРАУЗЕРНАЯ ВИРТУАЛЬНАЯ СРЕДА" : "BROWSER VIRTUAL ENVIRONMENT"}</small></div>
      <MechanicalEye reducedMotion={reducedMotion} lifecycle={lifecycle.current} />
      <RadialNavigation lang={lang} onOpen={open} onExpandedChange={setBranchesOpen} />
      <div className="desktop-side-readout"><span>SYS // 01</span><i />{lang === "ru" ? "СВЯЗЬ ЛОКАЛЬНАЯ" : "LOCAL SESSION"}</div>
      <div className="desktop-footer"><span>COPLAND / WIRED</span><span>{lang === "ru" ? "УКАЗАТЕЛЬ" : "POINTER"} {lang === "ru" ? "СИГНАЛА" : "SIGNAL"}</span><span>NO DATA TRANSMISSION</span></div>
      <WindowManager lang={lang} route={route} onLanguageChange={onLanguageChange} onReboot={onReboot} onShutdown={onShutdown} onLock={() => onLifecycleChange("LOCKED")} onScreensaver={() => onLifecycleChange("SCREENSAVER")} managerRef={managerRef} bootStage={bootStage} onOpen={open} />
      <MediaPlayer lang={lang} />
      <div className="language-switch" role="group" aria-label={lang === "ru" ? "Язык" : "Language"}><button type="button" aria-pressed={lang === "en"} onClick={() => onLanguageChange("en")}>EN</button><span>/</span><button type="button" aria-pressed={lang === "ru"} onClick={() => onLanguageChange("ru")}>RU</button></div>
      <div className="desktop-connect-status" aria-live="polite">{connection && <><span className="connect-progress" /><span>{lang === "ru" ? "УСТАНОВЛЕНО ВИРТУАЛЬНОЕ СОЕДИНЕНИЕ" : "VIRTUAL LINK ESTABLISHED"}</span></>}</div>
      <LifecycleScreen state={lifecycle.current} lang={lang} onResume={() => { onLifecycleChange("DESKTOP"); activityAt.current = Date.now(); }} onPowerOn={onPowerOn} />
    </main>
    </AudioProvider>
  );
}
