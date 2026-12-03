import test from "node:test";
import assert from "node:assert/strict";
import { createSystemLog, readSystemLogFile } from "../src/system/eventLog.js";

function memoryStorage() {
  const values = new Map();
  return {
    getItem(key) { return values.get(key) ?? null; },
    setItem(key, value) { values.set(key, String(value)); },
    removeItem(key) { values.delete(key); },
  };
}

test("system log records bounded virtual events with channel, severity and relative time", () => {
  let clock = 1200;
  const log = createSystemLog({ storage: memoryStorage(), sessionStart: 1000, maxRecords: 2, now: () => clock });
  log.append({ channel: "BOOT", severity: "ok", pid: 1, message: "runtime ready" });
  clock = 1450;
  log.append({ channel: "VFS", severity: "info", pid: 18, message: "user file created" });
  log.append({ channel: "APPLICATIONS", severity: "warn", pid: 22, message: "optional media source is unavailable" });
  assert.equal(log.getRecords().length, 2);
  assert.equal(log.getRecords()[0].channel, "VFS");
  assert.equal(log.getRecords()[0].elapsedMs, 450);
  assert.equal(log.getRecords()[1].severity, "warn");
});

test("system log filters and virtual log files read the same records", () => {
  const log = createSystemLog({ storage: memoryStorage(), sessionStart: 1000, now: () => 2000 });
  log.append({ channel: "BOOT", severity: "ok", pid: 1, message: "desktop ready" });
  log.append({ channel: "WIRED", severity: "info", pid: 44, message: "fictional node resolved locally" });
  assert.equal(log.query({ channel: "WIRED" }).length, 1);
  assert.equal(log.query({ severity: "error" }).length, 0);
  assert.match(readSystemLogFile("wired.log", log), /fictional node resolved locally/);
  assert.match(readSystemLogFile("boot.log", log), /desktop ready/);
});

test("system log survives reload and notifies subscribers", () => {
  const storage = memoryStorage();
  const first = createSystemLog({ storage, now: () => 1000 });
  const events = [];
  first.subscribe((entry) => events.push(entry));
  first.append({ channel: "WINDOW", severity: "info", message: "files opened" });
  const second = createSystemLog({ storage, now: () => 2000 });
  assert.equal(second.getRecords()[0].message, "files opened");
  assert.equal(events.length, 1);
});
