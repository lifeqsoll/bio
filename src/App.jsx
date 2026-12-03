import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import BootSequence from "./boot/BootSequence.jsx";
import { getBrowserStorage, markBootComplete, shouldShowBoot } from "./boot/bootState.js";
import NaviDesktop from "./desktop/NaviDesktop.jsx";
import { parseRoute } from "./routing.js";
import { createLifecycleState, transitionLifecycle } from "./system/lifecycle.js";

const LANGUAGE_KEY = "navi-language-v1";

function subscribe(onChange) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

function getHash() {
  return window.location.hash;
}

function readLanguage() {
  try {
    return window.localStorage.getItem(LANGUAGE_KEY) === "ru" ? "ru" : "en";
  } catch {
    return "en";
  }
}

export default function App() {
  const hash = useSyncExternalStore(subscribe, getHash, () => "");
  const route = parseRoute(hash);
  const lifecycleTimer = useRef(0);
  const [lang, setLang] = useState(readLanguage);
  const [boot, setBoot] = useState(() => {
    const active = shouldShowBoot(getBrowserStorage(window), window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    return { active, phase: active ? "boot" : "ready", run: 0 };
  });
  const [lifecycle, setLifecycle] = useState(() => createLifecycleState(boot.active ? "STARTUP" : "DESKTOP"));

  const changeLanguage = useCallback((next) => {
    setLang(next === "ru" ? "ru" : "en");
    try {
      window.localStorage.setItem(LANGUAGE_KEY, next === "ru" ? "ru" : "en");
    } catch {
      // The language switch still works for this visit if storage is blocked.
    }
  }, []);
  const finishBoot = useCallback(() => {
    markBootComplete(getBrowserStorage(window));
    setBoot((current) => ({ ...current, active: false, phase: "ready" }));
    setLifecycle((current) => transitionLifecycle(current, "DESKTOP"));
  }, []);
  const setBootPhase = useCallback((phase) => {
    setBoot((current) => ({ ...current, phase }));
    if (phase === "assembly") setLifecycle((current) => transitionLifecycle(current, "INITIALIZING"));
    else if (phase === "boot") setLifecycle((current) => transitionLifecycle(current, "STARTUP"));
  }, []);
  const reboot = useCallback(() => {
    window.clearTimeout(lifecycleTimer.current);
    setLifecycle((current) => transitionLifecycle(current, "SHUTDOWN"));
    lifecycleTimer.current = window.setTimeout(() => {
      setLifecycle((current) => transitionLifecycle(current, "STARTUP"));
      setBoot((current) => ({ active: true, phase: "boot", run: current.run + 1 }));
    }, window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 680);
  }, []);
  const shutdown = useCallback(() => {
    window.clearTimeout(lifecycleTimer.current);
    setLifecycle((current) => transitionLifecycle(current, "SHUTDOWN"));
    lifecycleTimer.current = window.setTimeout(() => setLifecycle((current) => transitionLifecycle(current, "OFF")), window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 680);
  }, []);
  const powerOn = useCallback(() => {
    window.clearTimeout(lifecycleTimer.current);
    setLifecycle((current) => transitionLifecycle(current, "STARTUP"));
    setBoot((current) => ({ active: true, phase: "boot", run: current.run + 1 }));
  }, []);
  useEffect(() => () => window.clearTimeout(lifecycleTimer.current), []);
  const setLifecycleState = useCallback((next) => setLifecycle((current) => transitionLifecycle(current, next)), []);

  return (
    <>
      <NaviDesktop route={route} lang={lang} onLanguageChange={changeLanguage} onReboot={reboot} onShutdown={shutdown} onPowerOn={powerOn} lifecycle={lifecycle} onLifecycleChange={setLifecycleState} bootStage={boot.active ? boot.phase : "ready"} />
      <BootSequence key={boot.run} active={boot.active} lang={lang} onComplete={finishBoot} onPhaseChange={setBootPhase} />
    </>
  );
}
