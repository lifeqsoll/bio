import { useCallback, useEffect, useLayoutEffect, useReducer, useRef, useState } from "react";
import { getApp } from "./apps.js";
import ApplicationWindow from "./ApplicationWindow.jsx";
import { createWindowState, windowReducer } from "./windowState.js";
import { systemLog } from "../system/eventLog.js";
import SystemRail from "../desktop/SystemRail.jsx";
import { createMotionTokenRegistry, getWindowMotion } from "./windowMotion.js";
import { getRailOrigin } from "./windowOrigin.js";
import { playSystemSound } from "../system/systemAudio.js";

function viewport() { return { width: window.innerWidth, height: window.innerHeight }; }

function readRect(element) {
  if (!element?.getBoundingClientRect) return null;
  const rect = element.getBoundingClientRect();
  return { x: rect.left, y: rect.top, width: rect.width, height: rect.height };
}

function centerOrigin(screen) {
  return { x: Math.max(0, (screen.width - 28) / 2), y: Math.max(0, (screen.height - 28) / 2), width: 28, height: 28 };
}

function isReducedMotion() {
  try {
    return window.localStorage.getItem("navi-reduced-motion-v1") === "true" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  }
}

export default function WindowManager({ lang, route, onLanguageChange, onReboot, onShutdown, onLock, onScreensaver, managerRef, bootStage, onOpen: desktopOpen }) {
  const [state, dispatch] = useReducer(windowReducer, undefined, createWindowState);
  const [screen, setScreen] = useState(() => viewport());
  const lastRoute = useRef("");
  const windowRefs = useRef(new Map());
  const railAnchors = useRef(new Map());
  const animations = useRef(new Map());
  const pendingTransitions = useRef(new Map());
  const motionTokens = useRef(createMotionTokenRegistry());
  const activeId = state.windows.reduce((active, item) => !item.minimized && (!active || item.zIndex > active.zIndex) ? item : active, null)?.id;

  const registerWindow = useCallback((id, element) => {
    if (element) windowRefs.current.set(id, element);
    else windowRefs.current.delete(id);
  }, []);

  const registerRailAnchor = useCallback((appId, element) => {
    if (element) railAnchors.current.set(appId, element);
    else railAnchors.current.delete(appId);
  }, []);

  const cancelMotion = useCallback((id) => {
    motionTokens.current.cancel(id);
    const animation = animations.current.get(id);
    if (animation) {
      animation.cancel();
      animations.current.delete(id);
    }
    pendingTransitions.current.delete(id);
    const element = windowRefs.current.get(id);
    if (element) {
      element.style.transform = "";
      element.style.clipPath = "";
      element.style.opacity = "";
      element.style.visibility = "";
    }
  }, []);

  const playAfterCommit = useCallback((id, transition) => {
    cancelMotion(id);
    const element = windowRefs.current.get(id);
    if (!element) return;
    const targetRect = readRect(element);
    const sourceRect = transition.fromRect ?? centerOrigin(screen);
    element.style.visibility = "visible";
    if (isReducedMotion() || typeof element.animate !== "function") {
      element.style.visibility = "";
      return;
    }
    const { keyframes, timing } = getWindowMotion({ kind: transition.kind, fromRect: sourceRect, toRect: targetRect, reducedMotion: false });
    if (timing.duration <= 0) {
      element.style.visibility = "";
      return;
    }
    const token = motionTokens.current.begin(id);
    let animation;
    try {
      animation = element.animate(keyframes, timing);
    } catch {
      element.style.visibility = "";
      return;
    }
    animations.current.set(id, animation);
    animation.finished.then(() => {
      if (!motionTokens.current.isCurrent(id, token)) return;
      animations.current.delete(id);
      animation.cancel();
      element.style.transform = "";
      element.style.clipPath = "";
      element.style.opacity = "";
      element.style.visibility = "";
    }, () => {});
  }, [cancelMotion, screen]);

  const animateBeforeCommit = useCallback((id, kind, fromRect, toRect, commit) => {
    cancelMotion(id);
    const element = windowRefs.current.get(id);
    if (!element || isReducedMotion() || typeof element.animate !== "function") {
      commit();
      return;
    }
    const { keyframes, timing } = getWindowMotion({ kind, fromRect: fromRect ?? readRect(element), toRect, reducedMotion: false });
    if (timing.duration <= 0) {
      commit();
      return;
    }
    element.style.visibility = "visible";
    const token = motionTokens.current.begin(id);
    let animation;
    try {
      animation = element.animate(keyframes, timing);
    } catch {
      commit();
      return;
    }
    animations.current.set(id, animation);
    animation.finished.then(() => {
      if (!motionTokens.current.isCurrent(id, token)) return;
      animations.current.delete(id);
      element.style.visibility = "hidden";
      element.style.transform = "";
      element.style.clipPath = "";
      element.style.opacity = "";
      animation.cancel();
      commit();
    }, () => {});
  }, [cancelMotion]);

  useLayoutEffect(() => {
    for (const item of state.windows) {
      const transition = pendingTransitions.current.get(item.id);
      if (!transition) continue;
      pendingTransitions.current.delete(item.id);
      playAfterCommit(item.id, transition);
    }
  }, [state.windows, playAfterCommit]);

  useEffect(() => {
    const resize = () => {
      const next = viewport();
      setScreen(next);
      for (const id of [...animations.current.keys()]) cancelMotion(id);
      pendingTransitions.current.clear();
      dispatch({ type: "VIEWPORT_RESIZE", viewport: next });
    };
    window.addEventListener("resize", resize, { passive: true });
    return () => window.removeEventListener("resize", resize);
  }, [cancelMotion]);

  useEffect(() => () => {
    for (const animation of animations.current.values()) animation.cancel();
    animations.current.clear();
    pendingTransitions.current.clear();
  }, []);

  const open = (appId, openOptions = {}, updateRoute = true) => {
    const app = getApp(appId);
    if (!app) return;
    const launchSize = appId === "terminal" ? {
      width: Math.min(app.size.width, Math.round(screen.width * 0.46)),
      height: Math.min(app.size.height, Math.round(screen.height * 0.52)),
    } : app.size;
    const safeHeight = Math.min(launchSize.height, screen.height - 58);
    const position = appId === "terminal" ? {
      x: 76,
      y: Math.max(58, Math.min(Math.round(screen.height * 0.52), screen.height - safeHeight - 66)),
    } : undefined;
    const payload = openOptions?.payload ?? (appId === "file-viewer" ? Object.fromEntries(Object.entries(openOptions).filter(([key]) => key !== "originRect")) : undefined);
    const existing = state.windows.find((item) => item.appId === appId);
    const id = existing?.id ?? `window-${state.nextId}`;
    const launchOrigin = openOptions?.originRect ?? (existing?.minimized ? getRailOrigin(appId, railAnchors.current) : null);
    if (!existing || existing.minimized) {
      pendingTransitions.current.set(id, { kind: existing ? "restore" : "open", fromRect: launchOrigin ?? centerOrigin(screen) });
    } else {
      cancelMotion(id);
    }
    dispatch({ type: "OPEN", appId, payload, launchOrigin, size: launchSize, position, viewport: screen, openedAt: Date.now() });
    systemLog.append({ channel: "APPLICATIONS", severity: existing ? "info" : "ok", source: "window-manager", pid: 1000 + Number(id.match(/(\d+)$/)?.[1] ?? 0), message: `${existing ? "Focused" : "Opened"} ${app.title}.` });
    if (updateRoute) {
      const next = appId === "file-viewer" && payload?.path ? `#/apps/file-viewer?path=${encodeURIComponent(payload.path)}` : `#/apps/${appId}`;
      if (window.location.hash !== next) window.location.hash = next;
    }
  };

  const onAction = (action) => {
    if (action.type === "CLOSE") playSystemSound("close");
    else if (action.type === "MINIMIZE") playSystemSound("minimize");
    else if (action.type === "RESTORE") playSystemSound("restore");
    else if (action.type === "TOGGLE_MAXIMIZE") playSystemSound("maximize");
    const target = state.windows.find((item) => item.id === action.id);
    const processId = target ? 1000 + Number(target.id.match(/(\d+)$/)?.[1] ?? 0) : 1;
    if (target && action.type === "FOCUS" && action.id !== activeId) systemLog.append({ channel: "WINDOW", severity: "info", source: "window-manager", pid: processId, message: `Focused ${getApp(target.appId)?.title ?? target.appId}.` });
    if (target && action.type === "MINIMIZE") systemLog.append({ channel: "WINDOW", severity: "info", source: "window-manager", pid: processId, message: `Minimized ${getApp(target.appId)?.title ?? target.appId}.` });
    if (target && action.type === "RESTORE") systemLog.append({ channel: "WINDOW", severity: "info", source: "window-manager", pid: processId, message: `Restored ${getApp(target.appId)?.title ?? target.appId}.` });
    if (target && action.type === "CLOSE") systemLog.append({ channel: "WINDOW", severity: "info", source: "window-manager", pid: processId, message: `Closed ${getApp(target.appId)?.title ?? target.appId}.` });

    const commit = () => {
      if (action.type === "CLOSE") {
        const routeApp = route?.page === "project" ? route.project : route?.page === "app" ? route.appId : null;
        if (target?.appId === routeApp) window.location.hash = "#/";
      }
      dispatch(action);
    };

    if (!target) { dispatch(action); return; }
    if (action.type === "MINIMIZE") {
      const from = readRect(windowRefs.current.get(action.id));
      const to = getRailOrigin(target.appId, railAnchors.current) ?? { x: 6, y: Math.max(0, (screen.height - 24) / 2), width: 20, height: 24 };
      animateBeforeCommit(action.id, "minimize", from, to, commit);
      return;
    }
    if (action.type === "CLOSE") {
      const from = readRect(windowRefs.current.get(action.id));
      const to = action.originRect ?? { x: screen.width - 32, y: 12, width: 18, height: 18 };
      animateBeforeCommit(action.id, "close", from, to, commit);
      return;
    }
    if (action.type === "RESTORE") {
      const fromRect = action.originRect ?? getRailOrigin(target.appId, railAnchors.current) ?? centerOrigin(screen);
      cancelMotion(action.id);
      pendingTransitions.current.set(action.id, { kind: "restore", fromRect });
      dispatch(action);
      return;
    }
    if (action.type === "TOGGLE_MAXIMIZE") {
      const fromRect = readRect(windowRefs.current.get(action.id)) ?? centerOrigin(screen);
      cancelMotion(action.id);
      pendingTransitions.current.set(action.id, { kind: target.maximized ? "open" : "maximize", fromRect });
      dispatch(action);
      return;
    }
    cancelMotion(action.id);
    commit();
  };

  const reset = () => {
    for (const id of [...animations.current.keys()]) cancelMotion(id);
    pendingTransitions.current.clear();
    for (const item of state.windows) systemLog.append({ channel: "WINDOW", severity: "info", source: "window-manager", pid: 1000 + Number(item.id.match(/(\d+)$/)?.[1] ?? 0), message: `Closed ${getApp(item.appId)?.title ?? item.appId} while resetting desktop.` });
    dispatch({ type: "RESET" });
  };

  useEffect(() => {
    const routeKey = route?.page === "project" ? route.project : route?.page === "app" ? route.appId : "";
    if (!routeKey || routeKey === lastRoute.current) return;
    lastRoute.current = routeKey;
    const payload = route?.page === "app" && route.appId === "file-viewer" && route.path ? { path: route.path } : undefined;
    open(routeKey, payload ? { payload } : {}, false);
  }, [route]);

  if (managerRef) managerRef.current = { open, reset };
  return (
    <div className="desktop-windows" aria-label={lang === "ru" ? "Открытые окна" : "Open application windows"}>
      {state.windows.map((item) => <ApplicationWindow key={item.id} windowState={item} lang={lang} onAction={onAction} onOpen={open} onLanguageChange={onLanguageChange} onReboot={onReboot} onShutdown={onShutdown} onLock={onLock} onScreensaver={onScreensaver} onReset={reset} windows={state.windows} activeId={activeId} bootStage={bootStage} registerWindow={registerWindow} />)}
      <SystemRail onOpen={(appId, options) => { if (appId === "network" && desktopOpen) desktopOpen(appId, options); else open(appId, options); }} onRailAnchor={registerRailAnchor} lang={lang} windows={state.windows} activeId={activeId} onWindowAction={(action) => onAction({ ...action, ...(action.type === "RESTORE" ? { originRect: getRailOrigin(state.windows.find((item) => item.id === action.id)?.appId, railAnchors.current) } : {}) })} />
    </div>
  );
}
