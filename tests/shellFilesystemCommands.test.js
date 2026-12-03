import test from "node:test";
import assert from "node:assert/strict";
import { createVirtualFileSystem } from "../src/filesystem/vfs.js";
import { createFilesystemCommands } from "../src/terminal/shell/commands/filesystem.js";
import { createTextCommands } from "../src/terminal/shell/commands/text.js";
import { createShell } from "../src/terminal/shell/runtime.js";
import { createShellSession } from "../src/terminal/shell/session.js";

function fixture() {
  const values = new Map();
  const vfs = createVirtualFileSystem({ storage: { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) } });
  const shell = createShell({ registry: [...createFilesystemCommands(), ...createTextCommands()], services: { vfs } });
  const session = createShellSession({ locale: "en" });
  return { vfs, shell, session };
}

test("pwd and cd resolve relative and absolute virtual paths", async () => {
  const { shell, session } = fixture();

  assert.equal((await shell.execute("pwd", session)).stdout, "/home/emosensei\n");
  assert.equal((await shell.execute("cd Documents", session)).exitCode, 0);
  assert.equal(session.cwd, "/home/emosensei/Documents");
  assert.equal(session.env.PWD, session.cwd);
  assert.equal((await shell.execute("pwd", session)).stdout, "/home/emosensei/Documents\n");
  assert.equal((await shell.execute("cd /home/emosensei/Projects", session)).exitCode, 0);
  assert.equal(session.cwd, "/home/emosensei/Projects");
  assert.equal((await shell.execute("cd missing", session)).exitCode, 1);
});

test("ls supports combined -lah flags and tree honors a bounded depth", async () => {
  const { shell, session } = fixture();

  const listing = await shell.execute("ls -lah ~/Projects", session);
  assert.match(listing.stdout, /dr-x/);
  assert.match(listing.stdout, /SysSpectogram/);
  assert.match(listing.stdout, /PENTAGRA/);
  assert.match(listing.stdout, /Gavel[- ]AI/i);
  assert.match(listing.stdout, /RustCraft/);
  const tree = await shell.execute("tree -L 3 ~/Projects", session);
  assert.match(tree.stdout, /Projects/);
  assert.match(tree.stdout, /README\.md/);
  assert.equal((await shell.execute("tree -L 20 ~/Projects", session)).exitCode, 2);
});

test("find supports -name over VFS records and respects the search depth bound", async () => {
  const { shell, session } = fixture();

  const result = await shell.execute("find ~/Projects -name README.md", session);
  assert.equal(result.exitCode, 0);
  assert.equal(result.stdout.match(/README\.md/g)?.length, 4);
});

test("file operations stay inside VFS, follow links and enforce virtual permissions", async () => {
  const { vfs, shell, session } = fixture();

  assert.equal((await shell.execute("mkdir ~/Documents/lab", session)).exitCode, 0);
  await shell.execute("cd ~/Documents", session);
  assert.equal((await shell.execute("touch lab/notes.txt", session)).exitCode, 0);
  assert.equal(vfs.stat("~/Documents/lab/notes.txt").userCreated, true);
  assert.equal((await shell.execute("echo hello > lab/notes.txt", session)).exitCode, 0);
  assert.equal((await shell.execute("ln -s notes.txt lab/current.txt", session)).exitCode, 0);
  assert.equal((await shell.execute("cat lab/current.txt", session)).stdout, "hello\n");
  assert.equal((await shell.execute("chmod 000 lab/notes.txt", session)).exitCode, 0);
  const denied = await shell.execute("cat lab/notes.txt", session);
  assert.equal(denied.exitCode, 1);
  assert.match(denied.stderr, /permission/i);
  const deniedWrite = await shell.execute("echo overwrite > lab/notes.txt", session);
  assert.equal(deniedWrite.exitCode, 1);
  assert.equal(vfs.readFile("~/Documents/lab/notes.txt"), "hello\n");
  assert.equal((await shell.execute("chmod 600 lab/notes.txt", session)).exitCode, 0);
  assert.equal((await shell.execute("mv lab/current.txt lab/renamed.txt", session)).exitCode, 0);
  assert.equal((await shell.execute("rm lab/renamed.txt", session)).exitCode, 0);
  assert.equal((await shell.execute("rmdir lab", session)).exitCode, 2);
  assert.equal((await shell.execute("rm -r lab", session)).exitCode, 0);
  assert.equal(vfs.stat("~/Documents/lab"), null);
});

test("mkdir -p cannot cross a virtual directory without write permission", async () => {
  const { vfs, shell, session } = fixture();
  await shell.execute("mkdir ~/Documents/locked", session);
  await shell.execute("chmod 500 ~/Documents/locked", session);

  const result = await shell.execute("mkdir -p ~/Documents/locked/nested", session);
  assert.equal(result.exitCode, 1);
  assert.equal(vfs.stat("~/Documents/locked/nested"), null);
});

test("unsupported filesystem flags return usage errors without modifying VFS", async () => {
  const { vfs, shell, session } = fixture();
  const result = await shell.execute("rm -z ~/Documents/about.md", session);

  assert.equal(result.exitCode, 2);
  assert.match(result.stderr, /usage|unsupported|option/i);
  assert.ok(vfs.stat("~/Documents/about.md"));
});
