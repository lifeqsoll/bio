import test from "node:test";
import assert from "node:assert/strict";
import { createVirtualFileSystem, VfsError } from "../src/filesystem/vfs.js";
import { VFS_SCHEMA_VERSION, VFS_STORAGE_KEY } from "../src/filesystem/seed.js";

function memoryStorage(initial = null) {
  const values = new Map(initial ? [[VFS_STORAGE_KEY, JSON.stringify(initial)]] : []);
  return {
    getItem(key) { return values.get(key) ?? null; },
    setItem(key, value) { values.set(key, String(value)); },
    removeItem(key) { values.delete(key); },
    readJson(key) { return JSON.parse(values.get(key)); },
  };
}

test("relative and absolute symbolic links read their virtual targets", () => {
  const fs = createVirtualFileSystem({ storage: memoryStorage() });
  fs.writeFile("~/Documents/notes.txt", "local note");
  fs.symlink("notes.txt", "~/Documents/relative.txt");
  fs.symlink("/home/emosensei/Documents/notes.txt", "~/Documents/absolute.txt");

  assert.equal(fs.readlink("~/Documents/relative.txt"), "notes.txt");
  assert.equal(fs.readFile("~/Documents/relative.txt"), "local note");
  assert.equal(fs.readFile("~/Documents/absolute.txt"), "local note");
  assert.equal(fs.realpath("~/Documents/relative.txt"), "/home/emosensei/Documents/notes.txt");
  assert.equal(fs.stat("~/Documents/relative.txt").type, "file");
});

test("broken symbolic links report their target without pretending it exists", () => {
  const fs = createVirtualFileSystem({ storage: memoryStorage() });
  fs.symlink("missing.txt", "~/Documents/broken.txt");

  assert.equal(fs.readlink("~/Documents/broken.txt"), "missing.txt");
  assert.equal(fs.stat("~/Documents/broken.txt"), null);
  assert.throws(() => fs.readFile("~/Documents/broken.txt"), { code: "NO_SUCH_FILE" });
});

test("symbolic link loops stop with a virtual ELOOP error", () => {
  const fs = createVirtualFileSystem({ storage: memoryStorage() });
  fs.symlink("loop-b", "~/Documents/loop-a");
  fs.symlink("loop-a", "~/Documents/loop-b");

  assert.throws(() => fs.readFile("~/Documents/loop-a"), { code: "ELOOP" });
});

test("symbolic links cannot escape the virtual filesystem root", () => {
  const fs = createVirtualFileSystem({ storage: memoryStorage() });
  fs.symlink("../../../../etc/hostname", "~/Documents/root-link");

  assert.equal(fs.realpath("~/Documents/root-link"), "/etc/hostname");
  assert.equal(fs.readFile("~/Documents/root-link"), "wired\n");
  assert.throws(() => fs.symlink("../../outside", "/home/emosensei/Documents/bad/escape"), { code: "NO_SUCH_FILE" });
});

test("symbolic links and permissions survive a VFS reload", () => {
  const storage = memoryStorage();
  const first = createVirtualFileSystem({ storage });
  first.writeFile("~/Documents/private.txt", "private");
  first.chmod("~/Documents/private.txt", "600");
  first.symlink("private.txt", "~/Documents/private-link");

  const second = createVirtualFileSystem({ storage });
  assert.equal(second.readFile("~/Documents/private-link"), "private");
  assert.equal(second.stat("~/Documents/private.txt").mode, 0o600);
});

test("writes follow symbolic links while removing a link preserves its target", () => {
  const fs = createVirtualFileSystem({ storage: memoryStorage() });
  fs.writeFile("~/Documents/target.txt", "before");
  fs.symlink("target.txt", "~/Documents/current.txt");

  fs.writeFile("~/Documents/current.txt", "after");
  assert.equal(fs.readFile("~/Documents/target.txt"), "after");
  assert.equal(fs.readlink("~/Documents/current.txt"), "target.txt");
  fs.remove("~/Documents/current.txt");
  assert.equal(fs.stat("~/Documents/current.txt"), null);
  assert.equal(fs.readFile("~/Documents/target.txt"), "after");
});

test("VFS migrates version 1 user files and assigns virtual ownership and modes", () => {
  const storage = memoryStorage({
    version: 1,
    entries: [["/home/emosensei/Documents/legacy.txt", {
      type: "file", content: "keep me", mimeType: "text/plain", userCreated: true,
      createdAt: "2026-01-01T00:00:00.000Z", modifiedAt: "2026-01-02T00:00:00.000Z",
    }]],
  });
  const fs = createVirtualFileSystem({ storage });
  const legacy = fs.stat("~/Documents/legacy.txt");

  assert.equal(fs.readFile("~/Documents/legacy.txt"), "keep me");
  assert.equal(legacy.uid, "emosensei");
  assert.equal(legacy.gid, "users");
  assert.equal(legacy.mode, 0o644);
  assert.equal(storage.readJson(VFS_STORAGE_KEY).version, VFS_SCHEMA_VERSION);
});

test("chmod accepts octal and symbolic modes but rejects protected files", () => {
  const fs = createVirtualFileSystem({ storage: memoryStorage() });
  fs.writeFile("~/Documents/permissions.txt", "permissions");

  assert.equal(fs.chmod("~/Documents/permissions.txt", "600").mode, 0o600);
  fs.chmod("~/Documents/permissions.txt", "644");
  assert.equal(fs.chmod("~/Documents/permissions.txt", "u+x,g-w,o=").mode, 0o740);
  assert.throws(() => fs.chmod("~/Documents/about.md", "600"), { code: "READ_ONLY" });
  assert.throws(() => fs.chmod("~/Documents/permissions.txt", "999"), { code: "INVALID_MODE" });
});

test("virtual chown updates ownership and access checks honor owner, group and mode bits", () => {
  const fs = createVirtualFileSystem({ storage: memoryStorage() });
  fs.writeFile("~/Documents/owner.txt", "owner");
  fs.chmod("~/Documents/owner.txt", "640");
  const changed = fs.chown("~/Documents/owner.txt", "guest:reviewers");

  assert.equal(changed.uid, "guest");
  assert.equal(changed.gid, "reviewers");
  assert.equal(fs.access("~/Documents/owner.txt", { read: true }, "~/Documents", { uid: "guest", gid: "reviewers" }), true);
  assert.equal(fs.access("~/Documents/owner.txt", { write: true }, "~/Documents", { uid: "guest", gid: "reviewers" }), true);
  assert.equal(fs.access("~/Documents/owner.txt", { read: true }, "~/Documents", { uid: "other", gid: "reviewers" }), true);
  assert.equal(fs.access("~/Documents/owner.txt", { write: true }, "~/Documents", { uid: "other", gid: "reviewers" }), false);
  assert.equal(fs.access("~/Documents/about.md", { read: true }), true);
  assert.equal(fs.access("~/Documents/about.md", { write: true }), false);
  assert.throws(() => fs.chown("~/Documents/about.md", "guest"), { code: "READ_ONLY" });
});

test("built-in VFS nodes remain immutable and unowned by the browser user", () => {
  const fs = createVirtualFileSystem({ storage: memoryStorage() });
  const systemFile = fs.stat("/etc/os-release");

  assert.equal(systemFile.uid, "root");
  assert.equal(systemFile.gid, "root");
  assert.equal(fs.access("/etc/os-release", { read: true }, "/", { uid: "emosensei", gid: "users" }), true);
  assert.equal(fs.access("/etc/os-release", { write: true }, "/", { uid: "emosensei", gid: "users" }), false);
  assert.throws(() => fs.chmod("/etc/os-release", "777"), { code: "READ_ONLY" });
  assert.throws(() => fs.chown("/etc/os-release", "emosensei"), { code: "READ_ONLY" });
});
