import test from "node:test";
import assert from "node:assert/strict";
import { createShell } from "../src/terminal/shell/runtime.js";
import { createShellSession } from "../src/terminal/shell/session.js";
import { createPackageCommands } from "../src/terminal/shell/commands/packages.js";

test("package query commands read the installed Copland registry", async () => {
  const shell = createShell({ registry: createPackageCommands() });
  const session = createShellSession();
  const list = await shell.execute("pacman -Q", session);
  const info = await shell.execute("pacman -Qi sys.spectogram", session);
  const search = await shell.execute("copland-pkg search rust", session);

  assert.match(list.stdout, /copland-os/);
  assert.match(info.stdout, /SysSpectogram/);
  assert.match(search.stdout, /RustCraft-PSP/);
  assert.notEqual((await shell.execute("pacman -S something", session)).exitCode, 0);
});
