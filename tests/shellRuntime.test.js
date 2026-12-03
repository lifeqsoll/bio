import test from "node:test";
import assert from "node:assert/strict";
import { createVirtualFileSystem } from "../src/filesystem/vfs.js";
import { createShell } from "../src/terminal/shell/runtime.js";
import { createShellSession } from "../src/terminal/shell/session.js";

function memoryStorage() {
  const values = new Map();
  return { getItem(key) { return values.get(key) ?? null; }, setItem(key, value) { values.set(key, value); } };
}

function command(name, run) {
  return { name, group: "test", usage: name, help: { en: name, ru: name }, flags: [], run };
}

function createTestRuntime(extra = {}) {
  const vfs = createVirtualFileSystem({ storage: memoryStorage() });
  const registry = [
    command("echo", ({ args }) => ({ stdout: `${args.join(" ")}\n`, exitCode: 0 })),
    command("upper", ({ stdin }) => ({ stdout: stdin.toUpperCase(), exitCode: 0 })),
    command("count", ({ stdin }) => ({ stdout: String(stdin.length), exitCode: 0 })),
    command("fail", () => ({ stderr: "failed\n", exitCode: 7 })),
    ...(extra.registry ?? []),
  ];
  return { vfs, shell: createShell({ registry, services: { vfs, ...extra.services }, limits: extra.limits }) };
}

test("pipeline stages receive the previous command's stdout in order", async () => {
  const { shell } = createTestRuntime();
  const result = await shell.execute("echo lower case | upper | count", createShellSession({ locale: "en" }));

  assert.equal(result.stdout, "11");
  assert.equal(result.stderr, "");
  assert.equal(result.exitCode, 0);
});

test("input redirection reads VFS data and output redirection creates then appends", async () => {
  const { vfs, shell } = createTestRuntime();
  vfs.writeFile("~/Documents/input.txt", "first\n");
  const session = createShellSession({ locale: "en" });

  const read = await shell.execute("count < ~/Documents/input.txt", session);
  assert.equal(read.stdout, "6");
  const write = await shell.execute("echo first > ~/Documents/output.txt", session);
  const append = await shell.execute("echo second >> ~/Documents/output.txt", session);
  assert.equal(write.exitCode, 0);
  assert.equal(append.exitCode, 0);
  assert.equal(vfs.readFile("~/Documents/output.txt"), "first\nsecond\n");
});

test("redirection on an early pipeline stage does not hide the final stage output", async () => {
  const { vfs, shell } = createTestRuntime();
  const result = await shell.execute("echo captured > ~/Documents/captured.txt | echo visible", createShellSession({ locale: "en" }));

  assert.equal(vfs.readFile("~/Documents/captured.txt"), "captured\n");
  assert.equal(result.stdout, "visible\n");
});

test("runtime expands only unquoted glob arguments through the VFS", async () => {
  const { vfs, shell } = createTestRuntime({ registry: [command("collect", ({ args }) => ({ stdout: `${args.join("|")}\n`, exitCode: 0 }))] });
  vfs.writeFile("~/Documents/glob-one.txt", "1");
  vfs.writeFile("~/Documents/glob-two.txt", "2");
  const session = createShellSession({ cwd: "/home/emosensei/Documents", locale: "en" });

  const expanded = await shell.execute("collect glob-*.txt", session);
  const quoted = await shell.execute('collect "glob-*.txt"', session);
  assert.equal(expanded.stdout, "glob-one.txt|glob-two.txt\n");
  assert.equal(quoted.stdout, "glob-*.txt\n");
});

test("conditional chains short-circuit and semicolon always runs the next command", async () => {
  let echoRuns = 0;
  const { shell } = createTestRuntime({ registry: [command("mark", ({ args }) => { echoRuns += 1; return { stdout: `${args[0]}\n`, exitCode: 0 }; })] });
  const session = createShellSession({ locale: "en" });

  const result = await shell.execute("fail && mark skipped || mark recovered; mark final", session);
  assert.equal(result.stdout, "recovered\nfinal\n");
  assert.equal(echoRuns, 2);
  assert.equal(result.exitCode, 0);
});

test("command errors preserve stderr and exit status while later semicolon commands run", async () => {
  const { shell } = createTestRuntime();
  const result = await shell.execute("missing-command; fail", createShellSession({ locale: "ru" }));

  assert.match(result.stderr, /не найд|unknown command/i);
  assert.match(result.stderr, /failed/);
  assert.equal(result.exitCode, 7);
});

test("sessions keep their own cwd, language, aliases, history and environment", () => {
  const first = createShellSession({ id: "tty-1", cwd: "/home/emosensei/Documents", locale: "ru" });
  const second = createShellSession({ id: "tty-2", locale: "en" });

  first.env.CUSTOM = "private";
  first.aliases.ll = "ls -lah";
  first.history.push("pwd");
  first.cwd = "/home/emosensei/Documents";
  first.env.PWD = first.cwd;

  assert.equal(first.env.HOME, "/home/emosensei");
  assert.equal(first.env.PWD, "/home/emosensei/Documents");
  assert.equal(first.env.TERM, "xterm-kitty");
  assert.equal(second.env.PWD, "/home/emosensei");
  assert.equal(second.env.CUSTOM, undefined);
  assert.equal(second.aliases.ll, undefined);
  assert.deepEqual(second.history, []);
  assert.equal(first.locale, "ru");
  assert.equal(second.locale, "en");
});

test("unknown LANG values keep the desktop locale while supported LANG values override it", async () => {
  const { shell } = createTestRuntime({ registry: [command("locale-name", ({ session, services }) => ({ stdout: `${services.outputLocale(session)}\n`, exitCode: 0 }))] });
  const session = createShellSession({ locale: "ru" });
  session.env.LANG = "unknown_LOCALE";
  const fallback = await shell.execute("locale-name", session);
  session.env.LANG = "en_US.UTF-8";
  const override = await shell.execute("locale-name", session);

  assert.equal(fallback.stdout, "ru\n");
  assert.equal(override.stdout, "en\n");
});

test("completion returns registered commands and matching virtual paths", () => {
  const { shell } = createTestRuntime();
  const session = createShellSession({ locale: "en" });

  assert.deepEqual(shell.complete("ec", 2, session), ["echo"]);
  assert.deepEqual(shell.complete("cat ~/Doc", 9, session), ["~/Documents/"]);
  assert.deepEqual(shell.complete("cat ~/Documents/ab", 18, session), ["~/Documents/about.md"]);
});
