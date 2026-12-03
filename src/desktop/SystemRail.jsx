import { useState } from "react";
import { APP_REGISTRY, getApp } from "../windows/apps.js";
import AppIcon from "../components/icons/AppIcon.jsx";

const defaultPins = ["menu", "files", "terminal", "monitor", "network", "media", "settings"];
const PIN_KEY = "copland-dock-pins-v1";

function readPins() {
  try {
    const value = JSON.parse(window.localStorage.getItem(PIN_KEY) ?? "null");
    if (Array.isArray(value)) return [...new Set(value.filter((id) => getApp(id)?.kind === "system" && id !== "file-viewer"))];
  } catch { /* use defaults when storage is unavailable */ }
  return defaultPins;
}

export default function SystemRail({ onOpen, lang, windows = [], activeId, onWindowAction, onRailAnchor }) {
  const [hidden, setHidden] = useState(() => { try { return (window.localStorage.getItem("copland-rail-hidden-v1") ?? window.localStorage.getItem("navi-rail-hidden-v1")) === "true"; } catch { return false; } });
  const [expanded, setExpanded] = useState(false);
  const [pins, setPins] = useState(readPins);
  const ru = lang === "ru";
  const toggle = (next) => {
    setHidden(next);
    try { window.localStorage.setItem("copland-rail-hidden-v1", String(next)); } catch { /* session-only */ }
  };
  const togglePin = (event, id) => {
    event.preventDefault();
    setPins((current) => {
      const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
      try { window.localStorage.setItem(PIN_KEY, JSON.stringify(next)); } catch { /* session-only */ }
      return next;
    });
  };
  const systemApps = APP_REGISTRY.filter((app) => pins.includes(app.id));
  const launchOrFocus = (appId, element) => {
    const current = windows.find((item) => item.appId === appId);
    if (!current) {
      const rect = element?.getBoundingClientRect?.();
      const originRect = rect ? { x: rect.left, y: rect.top, width: rect.width, height: rect.height } : null;
      onOpen(appId, { originRect });
      return;
    }
    onWindowAction({ type: current.minimized ? "RESTORE" : current.id === activeId ? "MINIMIZE" : "FOCUS", id: current.id });
  };
  return (
    <>
    <aside className={`system-rail${hidden ? " is-hidden" : ""}${expanded ? " is-expanded" : ""}`} aria-label={ru ? "Док приложений" : "Application dock"} onPointerDown={(event) => { if (event.pointerType === "touch") setExpanded((value) => !value); }} onPointerEnter={(event) => { if (event.pointerType === "mouse") setExpanded(true); }} onPointerLeave={(event) => { if (event.pointerType === "mouse") setExpanded(false); }}>
      <button className="rail-emblem" type="button" onClick={() => onOpen("menu")} aria-label="Copland OS / Application menu"><AppIcon name="emblem" size={24} /></button>
      <span className="rail-wordmark">COPLAND</span>
      <div className="rail-actions" aria-label={ru ? "Закреплённые приложения" : "Pinned applications"}>{systemApps.map((app) => {
        const open = windows.find((item) => item.appId === app.id);
        return <button key={app.id} ref={(element) => onRailAnchor?.(app.id, element)} data-rail-app={app.id} type="button" className={`${open ? "is-running" : ""}${open?.id === activeId ? " is-active" : ""}${open?.minimized ? " is-minimized" : ""}`} onClick={(event) => launchOrFocus(app.id, event.currentTarget)} onContextMenu={(event) => togglePin(event, app.id)} aria-label={`${app.title}${open ? ru ? ", открыто" : ", running" : ""}`} title={`${app.title}${ru ? " · правая кнопка — закрепить" : " · right click to unpin"}`}><span><AppIcon name={app.symbol} size={18} /></span><small>{app.title}</small>{open && <i />}</button>;
      })}</div>
      {windows.filter((item) => !pins.includes(item.appId)).map((item) => {
        const app = getApp(item.appId);
        return <button key={item.id} ref={(element) => onRailAnchor?.(item.appId, element)} data-rail-app={item.appId} data-rail-window={item.id} type="button" className={`rail-running${item.id === activeId ? " is-active" : ""}${item.minimized ? " is-minimized" : ""}`} onClick={() => onWindowAction({ type: item.minimized ? "RESTORE" : item.id === activeId ? "MINIMIZE" : "FOCUS", id: item.id })} onContextMenu={(event) => togglePin(event, item.appId)} aria-label={`${app?.title ?? item.appId}${ru ? ", переключить окно" : ", switch window"}`} title={`${app?.title ?? item.appId} · ${ru ? "правая кнопка — закрепить" : "right click to pin"}`}><span><AppIcon name={app?.symbol ?? "application"} size={18} /></span><small>{app?.title ?? item.appId}</small><i /></button>;
      })}
      <span className="rail-session"><i /> {ru ? "СЕАНС" : "SESSION"}</span>
      <span className="rail-version">V.01</span>
      <button className="rail-hide-toggle" type="button" onClick={(event) => { event.currentTarget.blur(); toggle(true); }} aria-label={ru ? "Скрыть левую панель" : "Hide left dock"} title={ru ? "Скрыть панель" : "Hide dock"}>‹</button>
    </aside>
    {hidden && <button className="rail-reveal" type="button" onClick={() => { toggle(false); setExpanded(true); }} aria-label={ru ? "Показать левую панель" : "Show left dock"} title={ru ? "Показать панель" : "Show dock"}>›</button>}
    </>
  );
}
