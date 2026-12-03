import test from "node:test";
import assert from "node:assert/strict";
import { createVirtualFileSystem } from "../src/filesystem/vfs.js";
import { createShell } from "../src/terminal/shell/runtime.js";
import { createShellSession } from "../src/terminal/shell/session.js";
import { createShellUtilityCommands } from "../src/terminal/shell/commands/shell.js";
import { createInformationCommands } from "../src/terminal/shell/commands/information.js";
import { createPortfolioCommands } from "../src/terminal/shell/commands/portfolio.js";
import { createPackageCommands } from "../src/terminal/shell/commands/packages.js";
import { createFilesystemCommands } from "../src/terminal/shell/commands/filesystem.js";
import { createTextCommands } from "../src/terminal/shell/commands/text.js";
import { stripAnsi, terminalCellWidth } from "../src/terminal/rendering.js";

function fixture(locale = "en") {
  const values = new Map();
  const vfs = createVirtualFileSystem({ storage: { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) } });
  const registry = [
    ...createShellUtilityCommands(), ...createInformationCommands(), ...createPortfolioCommands(),
    ...createPackageCommands(), ...createFilesystemCommands(), ...createTextCommands(),
  ];
  const shell = createShell({ registry, services: { vfs, now: () => new Date("2026-12-03T10:00:00.000Z"), performance: { memory: null } } });
  const session = createShellSession({ locale });
  session.startedAt = Date.parse("2026-12-03T09:55:00.000Z");
  return { vfs, shell, session };
}

test("whoami is a structured bilingual profile and --short preserves classic output", async () => {
  const { shell, session } = fixture("en");
  const full = await shell.execute("whoami", session);
  const short = await shell.execute("whoami --short", session);

  assert.equal(short.stdout, "emosensei\n");
  const plain = stripAnsi(full.stdout);
  assert.match(plain, /PROFILE/);
  assert.match(plain, /lifeqsoll/);
  assert.match(plain, /Age:\s+17/);
  assert.match(plain, /Arch Linux/);
  assert.match(plain, /Hyprland.*Caelestia/);
  assert.match(plain, /ACHIEVEMENTS/);
  assert.match(plain, /ROAI 2026/);
  assert.match(plain, /RustCraft-PSP/);
  assert.match(plain, /PENTAGRA/);
  assert.match(plain, /█████/);
  assert.match(full.stdout, /\u001b\[38;2;/);
});

test("fastfetch and neofetch separate the owner's Arch environment from Copland", async () => {
  const { shell, session } = fixture("en");
  const fast = await shell.execute("fastfetch", session);
  const neo = await shell.execute("neofetch", session);

  for (const output of [stripAnsi(fast.stdout), stripAnsi(neo.stdout)]) {
    assert.match(output, /OWNER DEVELOPMENT ENVIRONMENT/);
    assert.match(output, /Arch Linux/);
    assert.match(output, /Python.*Rust/);
    assert.match(output, /Visual Studio Code/);
    assert.match(output, /Kitty/);
    assert.match(output, /Hyprland.*Caelestia/);
    assert.match(output, /COPLAND OS/);
    assert.match(output, /Copland OS Enterprise/);
    assert.doesNotMatch(output, /Browser session/);
    assert.match(output, /RustCraft-PSP,[\s\S]*PENTAGRA/);
    assert.match(output, /TTY-1/);
    assert.match(output, /Theme/);
    assert.match(output, /not exposed in this session/);
  }
});

test("fastfetch keeps the Copland emblem and profile visible in a narrow terminal", async () => {
  const { shell, session } = fixture("ru");
  session.terminalSize.columns = 40;
  const result = await shell.execute("fastfetch", session);

  const plain = stripAnsi(result.stdout);
  assert.ok(plain.startsWith("  .-====-."));
  assert.ok(plain.includes("COPLAND"));
  assert.match(plain, /Arch Linux/);
  assert.match(plain, /Visual Studio Code/);
  assert.match(plain, /COPLAND OS/);
  assert.doesNotMatch(plain, /Сессия браузера/);
  assert.doesNotMatch(plain, /xterm-kitty compatible/);
});

test("fastfetch uses a compact one-screen summary at a mobile TTY width", async () => {
  const { shell, session } = fixture("en");
  session.terminalSize = { columns: 43, rows: 25 };
  const result = await shell.execute("fastfetch", session);
  const plain = stripAnsi(result.stdout);

  assert.ok(plain.split("\n").filter(Boolean).length <= 24);
  assert.match(plain, /Copland OS Enterprise/);
  assert.match(plain, /TTY-1/);
  assert.match(plain, /Arch Linux.*Hyprland.*Caelestia/);
  assert.match(plain, /Visual Studio Code.*Kitty/);
  assert.match(plain, /Python.*Rust/);
  assert.match(plain, /RustCraft-PSP.*PENTAGRA/);
});

test("shell aliases, language overrides, environment, history and VFS test predicates are session local", async () => {
  const { shell, session } = fixture("ru");
  const second = createShellSession({ id: "tty-2", locale: "en" });

  assert.equal((await shell.execute("alias greet='echo hello local'", session)).exitCode, 0);
  assert.equal((await shell.execute("greet", session)).stdout, "hello local\n");
  await shell.execute("export LANG=en_US.UTF-8 MODE=demo", session);
  assert.match((await shell.execute("help", session)).stdout, /filesystem|commands|shell/i);
  assert.equal((await shell.execute("printenv MODE", session)).stdout, "demo\n");
  assert.equal((await shell.execute("test -f ~/Documents/about.md", session)).exitCode, 0);
  assert.equal((await shell.execute("test -w ~/Documents/about.md", session)).exitCode, 1);
  assert.equal((await shell.execute("test -e ~/Documents/not-here", session)).exitCode, 1);
  assert.match((await shell.execute("history", session)).stdout, /greet/);
  assert.equal(second.env.LANG, "en_US.UTF-8");
  assert.equal(second.aliases.greet, undefined);
  assert.equal((await shell.execute("unalias greet", session)).exitCode, 0);
  assert.match((await shell.execute("greet", session)).stderr, /not found/i);
});

test("date and uptime use the browser clock and current virtual session duration", async () => {
  const { shell, session } = fixture("en");
  const date = await shell.execute("date -u", session);
  const uptime = await shell.execute("uptime", session);
  const free = await shell.execute("free -h", session);

  assert.match(date.stdout, /2026/);
  assert.match(uptime.stdout, /00:05:00/);
  assert.match(free.stdout, /unavailable|not exposed/i);
});

test("seq and yes stay within their per-command output caps", async () => {
  const { shell, session } = fixture();
  const seq = await shell.execute("seq 1 500", session);
  const yes = await shell.execute("yes WIRED", session);

  assert.equal(seq.stdout.trim().split("\n").length, 100);
  assert.equal(yes.stdout.trim().split("\n").length, 100);
  assert.match(seq.stderr, /limit|100/i);
  assert.match(yes.stderr, /limit|100/i);
});

test("whoami localizes section headings and environment fields", async () => {
  const { shell, session } = fixture("ru");
  const result = await shell.execute("whoami", session);
  const plain = stripAnsi(result.stdout);
  assert.match(plain, /ПРОФИЛЬ/);
  assert.match(plain, /СРЕДА РАЗРАБОТКИ/);
  assert.match(plain, /Языки общения/);
});

test("fetch and profile output wrap to the actual terminal width in both locales", async () => {
  for (const locale of ["en", "ru"]) {
    for (const columns of [40, 80, 120]) {
      const { shell, session } = fixture(locale);
      session.terminalSize.columns = columns;
      for (const command of ["whoami", "fastfetch", "neofetch"]) {
        const output = await shell.execute(command, session);
        const widest = output.stdout.split("\n").reduce((maximum, line) => Math.max(maximum, terminalCellWidth(line)), 0);
        assert.ok(widest <= columns, `${command} (${locale}, ${columns} columns) emitted a ${widest}-cell row`);
      }
    }
  }
});

test("sleep is cancellable and bounded", async () => {
  const { shell, session } = fixture();
  const controller = new AbortController();
  const running = shell.execute("sleep 5", session, controller.signal);
  setTimeout(() => controller.abort(), 10);
  assert.equal((await running).exitCode, 130);
  const tooLong = await shell.execute("sleep 999", session);
  assert.notEqual(tooLong.exitCode, 0);
  assert.match(tooLong.stderr, /between 0 and 30/i);
});
