import { useMemo, useRef } from "react";
import { getApp } from "./apps.js";
import ApplicationContent from "./ApplicationContent.jsx";
import AppIcon from "../components/icons/AppIcon.jsx";

export default function ApplicationWindow({ windowState, lang, onAction, onOpen, onLanguageChange, onReboot, onShutdown, onLock, onScreensaver, onReset, windows, activeId, bootStage, registerWindow }) {
  const app = getApp(windowState.appId);
  const dragRef = useRef(null);
  const resizeRef = useRef(null);
  const style = useMemo(() => ({ left: windowState.x, top: windowState.y, width: windowState.width, height: windowState.height, zIndex: windowState.zIndex }), [windowState]);
  if (!app) return null;

  const beginDrag = (event) => {
    if (event.target.closest("button")) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { x: event.clientX, y: event.clientY, left: windowState.x, top: windowState.y };
    onAction({ type: "FOCUS", id: windowState.id });
  };
  const drag = (event) => {
    if (!dragRef.current) return;
    const rect = event.currentTarget.parentElement.parentElement.getBoundingClientRect();
    const state = dragRef.current;
    onAction({ type: "MOVE", id: windowState.id, x: state.left + event.clientX - state.x, y: state.top + event.clientY - state.y, viewport: { width: rect.width, height: rect.height } });
  };
  const endDrag = () => { dragRef.current = null; };
  const beginResize = (event) => {
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    resizeRef.current = { x: event.clientX, y: event.clientY, width: windowState.width, height: windowState.height };
    onAction({ type: "FOCUS", id: windowState.id });
  };
  const resize = (event) => {
    if (!resizeRef.current) return;
    const state = resizeRef.current;
    onAction({ type: "RESIZE", id: windowState.id, width: state.width + event.clientX - state.x, height: state.height + event.clientY - state.y, viewport: { width: window.innerWidth, height: window.innerHeight } });
  };
  const actionButton = (type, icon, label, title) => <button type="button" aria-label={label} title={title} onClick={(event) => { event.stopPropagation(); const rect = event.currentTarget.getBoundingClientRect(); onAction({ type, id: windowState.id, ...(type === "CLOSE" ? { originRect: { x: rect.left, y: rect.top, width: rect.width, height: rect.height } } : {}), viewport: { width: window.innerWidth, height: window.innerHeight } }); }}><AppIcon name={icon} size={13} /></button>;

  return (
    <section ref={(element) => registerWindow?.(windowState.id, element)} className={`app-window${windowState.maximized ? " is-maximized" : ""}${windowState.minimized ? " is-minimized" : ""}`} style={style} onPointerDown={() => onAction({ type: "FOCUS", id: windowState.id })} aria-label={app.title} aria-hidden={windowState.minimized || undefined} inert={windowState.minimized}>
      <header className="window-titlebar" onPointerDown={beginDrag} onPointerMove={drag} onPointerUp={endDrag} onPointerCancel={endDrag} onDoubleClick={() => onAction({ type: "TOGGLE_MAXIMIZE", id: windowState.id })}>
        <span className="window-mark"><AppIcon name={app.symbol} size={15} /></span><span className="window-title">{app.title}</span><span className="window-caption">{app.kind === "project" ? "APPLICATION" : "COPLAND SYSTEM"}</span>
        <div className="window-controls">{actionButton("MINIMIZE", "minimize", "Minimize", "Minimize")}{actionButton("TOGGLE_MAXIMIZE", "maximize", "Maximize / restore", "Maximize / restore")}{actionButton("CLOSE", "close", "Close", "Close")}</div>
      </header>
      <div className="window-body"><ApplicationContent appId={windowState.appId} lang={lang} payload={windowState.payload} onOpen={onOpen} onClose={() => onAction({ type: "CLOSE", id: windowState.id })} onLanguageChange={onLanguageChange} onReboot={onReboot} onShutdown={onShutdown} onLock={onLock} onScreensaver={onScreensaver} onReset={onReset} windows={windows} activeId={activeId} onWindowAction={onAction} bootStage={bootStage} visible={!windowState.minimized} /></div>
      {!windowState.minimized && !windowState.maximized && <div className="window-resize-handle" role="presentation" onPointerDown={beginResize} onPointerMove={resize} onPointerUp={() => { resizeRef.current = null; }} onPointerCancel={() => { resizeRef.current = null; }} />}
    </section>
  );
}
