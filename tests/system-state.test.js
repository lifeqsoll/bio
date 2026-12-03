import test from "node:test";
import assert from "node:assert/strict";
import { getBrowserPerformance, getCommunicationChannels, getVirtualProcesses } from "../src/system/processState.js";

test("virtual processes expose deterministic PIDs, real window states and durations", () => {
  const processes = getVirtualProcesses([
    { id: "window-4", appId: "terminal", minimized: true, openedAt: 1000, zIndex: 11 },
    { id: "window-5", appId: "gavel", minimized: false, openedAt: 1500, zIndex: 12 },
  ], { now: 2500, activeId: "window-5" });
  assert.deepEqual(processes.map((process) => [process.pid, process.status, process.durationMs, process.active]), [
    [1004, "minimized", 1500, false],
    [1005, "running", 1000, true],
  ]);
  assert.equal(processes[1].name, "GAVEL AI");
});

test("communication channels describe local app and media state without host metrics", () => {
  const channels = getCommunicationChannels({ windows: [{ minimized: false }, { minimized: true }], mediaStatus: "unavailable", storagePersistent: false, hidden: false });
  assert.equal(channels.find((item) => item.id === "WIRED").status, "simulated / local");
  assert.equal(channels.find((item) => item.id === "AUDIO").status, "source not configured");
  assert.equal(channels.find((item) => item.id === "APPLICATIONS").detail, "2 virtual windows");
  assert.equal(channels.some((item) => /cpu|ram/i.test(item.detail)), false);
});

test("performance view reports only browser-exposed memory fields", () => {
  assert.deepEqual(getBrowserPerformance({ memory: { usedJSHeapSize: 2048, jsHeapSizeLimit: 8192 } }), { memory: { usedBytes: 2048, limitBytes: 8192 } });
  assert.deepEqual(getBrowserPerformance({}), { memory: null });
});
