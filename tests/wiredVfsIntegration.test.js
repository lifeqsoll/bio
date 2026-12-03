import test from "node:test";
import assert from "node:assert/strict";
import { createVirtualFileSystem } from "../src/filesystem/vfs.js";
import { WIRED_STORY } from "../src/wired/story.js";
import { createWiredState } from "../src/wired/wiredState.js";

function memoryStorage() {
  const values = new Map();
  return {
    getItem(key) { return values.get(key) ?? null; },
    setItem(key, value) { values.set(key, String(value)); },
    removeItem(key) { values.delete(key); },
  };
}

test("solved fragments appear in the regular Documents listing and hidden hints stay in .wired", () => {
  const storage = memoryStorage();
  const vfs = createVirtualFileSystem({ storage });
  const game = createWiredState({ storage, vfs });
  const first = WIRED_STORY.levels[0];
  const hint = vfs.readFile(first.hintPath);
  assert.ok(hint.length > 0);
  assert.ok(vfs.list("~/Documents").every((entry) => !entry.name.startsWith(".")));

  game.connect();
  game.submitAnswer(first.id, first.answers[0]);
  const listing = vfs.list("/home/emosensei/Documents");
  assert.ok(listing.some((entry) => entry.name === first.fragment.fileName && entry.type === "file"));
  assert.match(vfs.readFile(`/home/emosensei/Documents/${first.fragment.fileName}`), /.+/);
});

test("restart keeps unrelated files and visible unlocked fragments in shared VFS storage", () => {
  const storage = memoryStorage();
  const vfs = createVirtualFileSystem({ storage });
  vfs.writeFile("~/Documents/notes.txt", "user notes");
  const game = createWiredState({ storage, vfs });
  const first = WIRED_STORY.levels[0];
  game.connect();
  game.submitAnswer(first.id, first.answers[0]);
  game.restart();
  assert.equal(vfs.readFile("~/Documents/notes.txt"), "user notes");
  assert.ok(vfs.list("~/Documents").some((entry) => entry.name === first.fragment.fileName));
});
