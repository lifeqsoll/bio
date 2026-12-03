import test from "node:test";
import assert from "node:assert/strict";
import { createVirtualFileSystem } from "../src/filesystem/vfs.js";
import { createShellSession } from "../src/terminal/shell/session.js";
import { createNanoApp, createVimApp, createLessApp, createRangerApp, createProcessApp } from "../src/terminal/shell/interactive.js";

function context(extra = {}) {
  const values = new Map();
  const vfs = createVirtualFileSystem({ storage: { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) } });
  vfs.writeFile("~/Documents/editor-test.txt", "alpha\nbeta");
  return { vfs, session: createShellSession(), path: "~/Documents/editor-test.txt", ...extra };
}

test("nano edits, saves to the shared VFS and confirms discard before exit", () => {
  const notices = [];
  const appContext = context({ onExit: (result) => notices.push(result) });
  const app = createNanoApp(appContext);
  let changes = 0;
  const unsubscribe = appContext.vfs.subscribe(() => { changes += 1; });
  app.handleInput("!");
  app.handleInput("\x0f");
  assert.equal(appContext.vfs.readFile(appContext.path), "!alpha\nbeta");
  assert.equal(changes, 1);
  app.handleInput("x");
  app.handleInput("\x18");
  assert.equal(app.state.mode, "confirm-exit");
  app.handleInput("n");
  assert.equal(notices.at(-1).discarded, true);
  unsubscribe();
});

test("vim supports insert, write and write-quit while keeping changes local", () => {
  const notices = [];
  const appContext = context({ onExit: (result) => notices.push(result) });
  const app = createVimApp(appContext);
  app.handleInput("i");
  app.handleInput("X");
  app.handleInput("\x1b");
  app.handleInput(":");
  for (const key of "wq") app.handleInput(key);
  app.handleInput("\r");
  assert.equal(appContext.vfs.readFile(appContext.path), "Xalpha\nbeta");
  assert.equal(app.state.mode, "done");
  assert.equal(notices.length, 1);
});

test("less maintains bounded page offsets and ranger navigates virtual directories", () => {
  const appContext = context();
  const less = createLessApp({ ...appContext, vfs: { ...appContext.vfs, readFile: () => Array.from({ length: 50 }, (_, i) => `line ${i}`).join("\n") } }, { pageSize: 10 });
  less.handleInput("\x1b[6~", { rows: 12 });
  assert.equal(less.state.offset, 10);
  less.handleInput("\x1b[5~", { rows: 12 });
  assert.equal(less.state.offset, 0);
  const ranger = createRangerApp({ ...appContext, path: "~/Documents" });
  assert.ok(ranger.state.entries.some((entry) => entry.name === "editor-test.txt"));
  ranger.handleInput("h");
  assert.equal(ranger.state.path, "/home/emosensei");
});

test("process viewer refreshes its list and closes only the selected virtual window", () => {
  let rows = [{ pid: 1001, windowId: "window-1", name: "terminal", status: "running" }];
  const closed = [];
  const app = createProcessApp({ getProcesses: () => rows, closeProcess: (id) => closed.push(id) });
  rows = [...rows, { pid: 1002, windowId: "window-2", name: "monitor", status: "running" }];
  app.handleInput("r");
  assert.equal(app.state.processes.length, 2);
  app.handleInput("j");
  app.handleInput("x");
  assert.deepEqual(closed, ["window-2"]);
});
