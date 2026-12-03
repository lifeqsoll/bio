import test from "node:test";
import assert from "node:assert/strict";
import { createShell } from "../src/terminal/shell/runtime.js";
import { createShellSession } from "../src/terminal/shell/session.js";
import { createProcessCommands } from "../src/terminal/shell/commands/processes.js";
import { createServiceCommands } from "../src/terminal/shell/commands/services.js";
import { createNetworkCommands } from "../src/terminal/shell/commands/network.js";
import { createPortfolioCommands } from "../src/terminal/shell/commands/portfolio.js";
import { createServiceRegistry } from "../src/system/serviceState.js";
import { createVirtualFileSystem } from "../src/filesystem/vfs.js";
import { createSystemLog } from "../src/system/eventLog.js";

function fixture() {
  const values = new Map();
  const windows = [{ id: "window-1", appId: "terminal", openedAt: 1_000, minimized: false }];
  const closed = [];
  const media = { status: "unavailable", volume: 0.5, setVolume(value) { this.volume = value; } };
  const log = createSystemLog({ storage: { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) }, now: () => 5_000, sessionStart: 1_000 });
  const servicesState = createServiceRegistry({ getWindows: () => windows, systemLog: log, media });
  const vfs = createVirtualFileSystem({ storage: { getItem: () => null, setItem() {} } });
  const services = {
    windows, systemLog: log, vfs, serviceRegistry: servicesState, media,
    reboot: () => { servicesState.restart("copland-session"); },
    getProcesses: () => windows.map((window, index) => ({ pid: 1001 + index, windowId: window.id, appId: window.appId, name: window.appId, type: "system", status: "running", durationMs: 4_000, active: true })),
    closeProcess: (id) => closed.push(id),
  };
  const shell = createShell({ registry: [...createProcessCommands(), ...createServiceCommands(), ...createNetworkCommands(), ...createPortfolioCommands()], services });
  return { shell, session: createShellSession(), services, closed };
}

test("process commands show virtual windows and kill only registered Copland processes", async () => {
  const { shell, session, closed } = fixture();
  assert.match((await shell.execute("ps aux", session)).stdout, /terminal/);
  assert.match((await shell.execute("pstree", session)).stdout, /copland/);
  assert.equal((await shell.execute("pgrep terminal", session)).stdout, "1001\n");
  assert.equal((await shell.execute("kill 1001", session)).exitCode, 0);
  assert.deepEqual(closed, ["window-1"]);
  assert.match((await shell.execute("kill 999999", session)).stderr, /virtual/i);
});

test("virtual services, local logs, media and reboot remain inside Copland", async () => {
  const { shell, session, services } = fixture();
  const status = await shell.execute("systemctl status vfs", session);
  assert.match(status.stdout, /active/);
  assert.equal((await shell.execute("systemctl stop wired-local", session)).exitCode, 0);
  assert.match((await shell.execute("wired status", session)).stdout, /stopped|inactive/i);
  assert.equal((await shell.execute("media volume 75", session)).exitCode, 0);
  assert.equal(services.media.volume, 0.75);
  services.systemLog.append({ channel: "SYSTEM", source: "test", message: "local-event" });
  assert.match((await shell.execute("journalctl -b", session)).stdout, /local-event/);
  assert.match((await shell.execute("ip addr", session)).stdout, /SIMULATED|simulation/i);
  assert.equal((await shell.execute("reboot", session)).exitCode, 0);
});

test("journalctl follow streams local records and Ctrl+C unsubscribes", async () => {
  const { shell, session, services } = fixture();
  const controller = new AbortController();
  let streamed = "";
  const pending = shell.execute("journalctl -f -n 0", session, controller.signal, { onOutput: (value) => { streamed += value; } });
  await new Promise((resolve) => setTimeout(resolve, 5));
  services.systemLog.append({ channel: "SYSTEM", source: "test", message: "follow-event" });
  controller.abort();
  const result = await pending;
  assert.equal(result.exitCode, 130);
  assert.match(streamed, /follow-event/);
});
