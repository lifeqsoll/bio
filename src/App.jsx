import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import AppShell from "./components/AppShell.jsx";
import BootSequence from "./boot/BootSequence.jsx";
import { getBrowserStorage, markBootComplete, shouldShowBoot } from "./boot/bootState.js";
import SignalReadout from "./components/SignalReadout.jsx";
import Spectrogram from "./components/Spectrogram.jsx";
import { parseRoute, routeFor } from "./routing.js";

function subscribe(onChange) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

function getHash() {
  return window.location.hash;
}

export default function App() {
  const hash = useSyncExternalStore(subscribe, getHash, () => "");
  const route = parseRoute(hash);
  const [lang, setLang] = useState("en");
  const [boot, setBoot] = useState(() => {
    const active = shouldShowBoot(getBrowserStorage(window), window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    return { active, signalReady: !active, run: 0 };
  });
  const navigate = useCallback((page, project) => {
    window.location.hash = routeFor(page, project).slice(1);
  }, []);
  const finishBoot = useCallback(() => {
    markBootComplete(getBrowserStorage(window));
    setBoot((state) => ({ ...state, active: false, signalReady: true }));
    navigate("terminal");
  }, [navigate]);
  const restartBoot = useCallback(() => {
    setBoot((state) => ({ active: true, signalReady: false, run: state.run + 1 }));
  }, []);
  const activateSignal = useCallback(() => {
    setBoot((state) => ({ ...state, signalReady: true }));
  }, []);

  useEffect(() => {
    if (!boot.active && !window.location.hash) navigate("terminal");
  }, [boot.active, navigate]);

  return (
    <>
      <Spectrogram enabled={boot.signalReady} />
      <div className="signal-veil" aria-hidden="true" />
      <AppShell lang={lang} onLanguageChange={setLang} route={route} navigate={navigate} onReboot={restartBoot}>
        <RouteView route={route} lang={lang} navigate={navigate} />
      </AppShell>
      <SignalReadout lang={lang} />
      <BootSequence key={boot.run} active={boot.active} lang={lang} onComplete={finishBoot} onSignalReady={activateSignal} />
    </>
  );
}

function RouteView({ route, lang, navigate }) {
  const ru = lang === "ru";
  const projects = [
    ["sysspectogram", "SysSpectogram"],
    ["pentagra", "PENTAGRA"],
    ["gavel", "Gavel AI"],
    ["rustcraft", "RustCraft-PSP"],
  ];
  if (route.page === "home") {
    return (
      <section className="intro-panel">
        <p className="eyebrow">{ru ? "ЛИЧНАЯ ИНЖЕНЕРНАЯ СРЕДА" : "PERSONAL ENGINEERING ENVIRONMENT"}</p>
        <h1>WIRED OS</h1>
        <p className="intro-lead">{ru ? "Интерфейс проектов и экспериментов lifeqsoll." : "A personal interface for lifeqsoll’s projects and experiments."}</p>
        <div className="route-actions">
          <button className="action-button primary" onClick={() => navigate("terminal")}>{ru ? "Открыть терминал" : "Open terminal"}</button>
          <button className="action-button" onClick={() => navigate("projects")}>{ru ? "Исследовать проекты" : "Explore projects"}</button>
        </div>
        <ul className="project-list">
          {projects.map(([id, name]) => <li key={id}><a href={routeFor("project", id)}>{name}<span>↗</span></a></li>)}
        </ul>
      </section>
    );
  }
  if (route.page === "project") {
    const project = projects.find(([id]) => id === route.project);
    return <section className="content-panel"><p className="eyebrow">{ru ? "УСТАНОВЛЕННОЕ ПРИЛОЖЕНИЕ" : "INSTALLED APPLICATION"}</p><h1>{project?.[1] ?? ""}</h1><p>{ru ? "Интерфейс приложения загружается." : "Application interface is loading."}</p></section>;
  }
  const titles = {
    terminal: ru ? "Виртуальный терминал" : "Virtual terminal",
    projects: ru ? "Проекты" : "Projects",
    about: ru ? "Обо мне" : "About",
    contact: ru ? "Контакты" : "Contact",
    wired: "WIRED TERMINAL",
    "not-found": ru ? "Путь не найден" : "Path not found",
  };
  return <section className="content-panel"><p className="eyebrow">WIRED OS</p><h1>{titles[route.page] ?? titles["not-found"]}</h1><p>{ru ? "Раздел подготавливается." : "This section is being prepared."}</p></section>;
}
