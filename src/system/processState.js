import { getApp } from "../windows/apps.js";

export function getVirtualProcesses(windows = [], { now = Date.now(), activeId = null, hidden = false } = {}) {
  return windows.map((windowState) => {
    const app = getApp(windowState.appId);
    const suffix = Number(String(windowState.id).match(/(\d+)$/)?.[1] ?? 0);
    const openedAt = Number(windowState.openedAt) || now;
    return {
      pid: 1000 + suffix,
      windowId: windowState.id,
      appId: windowState.appId,
      name: app?.title ?? String(windowState.appId).toUpperCase(),
      type: app?.kind ?? "virtual",
      status: hidden ? "suspended" : windowState.minimized ? "minimized" : "running",
      durationMs: Math.max(0, now - openedAt),
      windowCount: 1,
      active: windowState.id === activeId && !windowState.minimized && !hidden,
    };
  });
}

export function getCommunicationChannels({ windows = [], bootStage = "ready", mediaStatus = "unavailable", storagePersistent = true, hidden = false } = {}) {
  const count = windows.length;
  const initializing = bootStage !== "ready";
  const audio = mediaStatus === "unavailable" ? "source not configured" : mediaStatus === "error" ? "source error" : "ready";
  return [
    { id: "KERNEL", status: "ready", detail: "browser runtime" },
    { id: "DISPLAY", status: initializing ? "initializing" : "ready", detail: "SVG/CSS desktop compositor" },
    { id: "VFS", status: storagePersistent ? "persistent" : "memory only", detail: storagePersistent ? "browser local storage" : "storage unavailable; session data only" },
    { id: "IPC", status: "ready", detail: count + " virtual windows" },
    { id: "AUDIO", status: audio, detail: audio === "ready" ? "shared media element" : "no active playback" },
    { id: "SESSION", status: hidden ? "suspended" : initializing ? "starting" : "active", detail: hidden ? "document hidden" : "browser-local session" },
    { id: "WIRED", status: "simulated / local", detail: "fictional channel; no external discovery" },
    { id: "APPLICATIONS", status: initializing ? "initializing" : "ready", detail: count + " virtual windows" },
  ];
}

export function getBrowserPerformance(performanceApi = globalThis.performance) {
  const memory = performanceApi?.memory;
  if (!memory || !Number.isFinite(memory.usedJSHeapSize)) return { memory: null };
  return {
    memory: {
      usedBytes: memory.usedJSHeapSize,
      limitBytes: Number.isFinite(memory.jsHeapSizeLimit) ? memory.jsHeapSizeLimit : null,
    },
  };
}
