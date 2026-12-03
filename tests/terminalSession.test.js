import test from "node:test";
import assert from "node:assert/strict";
import { createTerminalTabManager, setTerminalDimensions } from "../src/terminal/TerminalSession.js";

test("terminal tabs preserve independent cwd, environment, aliases and history", () => {
  const tabs = createTerminalTabManager({ locale: "ru" });
  const first = tabs.active();
  first.session.cwd = "/home/emosensei/Projects";
  first.session.env.MODE = "first";
  first.session.aliases.ll = "ls -lah";
  first.session.history.push("pwd");
  const second = tabs.add();
  assert.equal(second.session.cwd, "/home/emosensei");
  assert.equal(second.session.env.MODE, undefined);
  assert.equal(second.session.aliases.ll, undefined);
  second.session.history.push("help");
  assert.equal(tabs.activate(first.id), true);
  assert.equal(tabs.active().session.history[0], "pwd");
  assert.equal(tabs.active().session.env.MODE, "first");
});

test("terminal tabs keep bounded scrollback text and switch without losing session data", () => {
  const tabs = createTerminalTabManager();
  const first = tabs.active();
  tabs.append(first.id, "welcome\r\nemosensei$ ");
  const second = tabs.add();
  tabs.append(second.id, "second shell\r\n");
  tabs.activate(first.id);
  assert.match(tabs.active().transcript, /welcome/);
  assert.equal(tabs.close(first.id), true);
  assert.equal(tabs.active().id, second.id);
  assert.equal(tabs.close(second.id), false);
});

test("xterm resize stores actual columns and rows on the active shell session", () => {
  const tabs = createTerminalTabManager();
  const session = tabs.active().session;
  assert.deepEqual(session.terminalSize, { columns: 80, rows: 24 });
  assert.equal(setTerminalDimensions(session, 118, 37), true);
  assert.deepEqual(session.terminalSize, { columns: 118, rows: 37 });
  assert.equal(setTerminalDimensions(session, 0, 37), false);
  assert.deepEqual(session.terminalSize, { columns: 118, rows: 37 });
});

test("switching the interface locale updates existing and future terminal sessions", () => {
  const tabs = createTerminalTabManager({ locale: "ru" });
  const first = tabs.active();
  const second = tabs.add();

  assert.equal(first.session.locale, "ru");
  assert.equal(second.session.env.LANG, "ru_RU.UTF-8");
  tabs.setLocale("en");
  assert.equal(first.session.locale, "en");
  assert.equal(first.session.env.LANG, "en_US.UTF-8");
  assert.equal(second.session.locale, "en");
  assert.equal(second.session.env.LANG, "en_US.UTF-8");
  assert.equal(tabs.add().session.locale, "en");
});
