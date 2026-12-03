import test from "node:test";
import assert from "node:assert/strict";
import { createVirtualFileSystem, normalizePath } from "../src/filesystem/vfs.js";

function memoryStorage() {
  const values = new Map();
  return {
    getItem(key) { return values.get(key) ?? null; },
    setItem(key, value) { values.set(key, String(value)); },
    removeItem(key) { values.delete(key); },
  };
}

test("normalizes absolute, relative and home paths without escaping the virtual root", () => {
  assert.equal(normalizePath("~/Documents/../Projects", "/"), "/home/emosensei/Projects");
  assert.equal(normalizePath("../skills.md", "/home/emosensei/Documents"), "/home/emosensei/skills.md");
  assert.equal(normalizePath("../../../../etc/hostname", "/home/emosensei"), "/etc/hostname");
  assert.equal(normalizePath("/../../../../etc/hostname", "/home/emosensei"), "/etc/hostname");
});

test("built-in portfolio and project records are useful and read-only", () => {
  const fs = createVirtualFileSystem({ storage: memoryStorage() });
  assert.match(fs.readFile("~/Documents/about.md"), /emosensei/i);
  assert.match(fs.readFile("~/Projects/SysSpectogram/README.md"), /Python|ONNX/i);
  assert.equal(fs.stat("/home/emosensei/Projects/PENTAGRA").type, "directory");
  assert.throws(() => fs.writeFile("~/Documents/about.md", "changed"), { code: "READ_ONLY" });
  assert.throws(() => fs.remove("~/Documents/about.md"), { code: "READ_ONLY" });
});

test("user-created files are shared, persistent and observable across VFS instances", () => {
  const storage = memoryStorage();
  const first = createVirtualFileSystem({ storage });
  const events = [];
  const unsubscribe = first.subscribe((event) => events.push(event));
  first.mkdir("~/Documents/Research");
  first.writeFile("~/Documents/Research/notes.md", "local note");
  assert.equal(first.readFile("/home/emosensei/Documents/Research/notes.md"), "local note");
  assert.ok(events.some((event) => event.type === "create" && event.paths.some((path) => path.endsWith("notes.md"))));
  unsubscribe();

  const second = createVirtualFileSystem({ storage });
  assert.equal(second.readFile("~/Documents/Research/notes.md"), "local note");
  assert.deepEqual(second.list("~/Documents/Research").map((node) => node.name), ["notes.md"]);
});

test("copy, move, rename and delete affect only user-owned nodes", () => {
  const fs = createVirtualFileSystem({ storage: memoryStorage() });
  fs.writeFile("~/Documents/a.txt", "A");
  fs.copy("~/Documents/a.txt", "~/Documents/b.txt");
  fs.rename("~/Documents/b.txt", "~/Documents/c.txt");
  fs.move("~/Documents/c.txt", "~/Downloads/c.txt");
  assert.equal(fs.readFile("~/Downloads/c.txt"), "A");
  fs.remove("~/Downloads/c.txt");
  assert.equal(fs.stat("~/Downloads/c.txt"), null);
  assert.throws(() => fs.rename("~/Documents/skills.md", "~/Documents/new.md"), { code: "READ_ONLY" });
});

test("reset removes user data while preserving protected content", () => {
  const fs = createVirtualFileSystem({ storage: memoryStorage() });
  fs.writeFile("~/Documents/temp.txt", "discard me");
  fs.reset();
  assert.equal(fs.stat("~/Documents/temp.txt"), null);
  assert.match(fs.readFile("~/Documents/about.md"), /emosensei/i);
});

test("storage failures fall back to memory without pretending data persisted", () => {
  const blockedStorage = { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); } };
  const fs = createVirtualFileSystem({ storage: blockedStorage });
  fs.writeFile("~/Documents/session.txt", "memory only");
  assert.equal(fs.readFile("~/Documents/session.txt"), "memory only");
  assert.equal(fs.memoryOnly, true);
  assert.equal(fs.getStorageSummary().persistent, false);
});
