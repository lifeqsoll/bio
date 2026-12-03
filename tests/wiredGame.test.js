import test from "node:test";
import assert from "node:assert/strict";
import { WIRED_STORY } from "../src/wired/story.js";
import { createWiredState } from "../src/wired/wiredState.js";

function memoryStorage() {
  const values = new Map();
  return {
    getItem(key) { return values.get(key) ?? null; },
    setItem(key, value) { values.set(key, String(value)); },
    removeItem(key) { values.delete(key); },
    values,
  };
}

function fakeVfs() {
  const files = new Map();
  return {
    files,
    stat(path) { return files.has(path) ? { type: "file", userCreated: true } : null; },
    writeFile(path, content, options) { files.set(path, { content, options }); },
  };
}

test("WIRED story contains seven sequential, answerable stages with localized text", () => {
  assert.equal(WIRED_STORY.levels.length, 7);
  assert.equal(new Set(WIRED_STORY.levels.map((level) => level.id)).size, 7);
  for (const level of WIRED_STORY.levels) {
    assert.ok(level.answers.length > 0, `${level.id} has accepted answers`);
    assert.ok(level.prompt.en && level.prompt.ru, `${level.id} has localized prompt`);
    assert.ok(level.narrative.en && level.narrative.ru, `${level.id} has localized narrative`);
    assert.ok(level.hintPath.startsWith("/home/emosensei/.wired/"));
  }
});

test("only current answer advances, with normalized inputs and a visible file reward", () => {
  const storage = memoryStorage();
  const vfs = fakeVfs();
  const game = createWiredState({ storage, vfs });
  assert.equal(game.connect().status, "connected");
  const first = WIRED_STORY.levels[0];
  assert.equal(game.submitAnswer(WIRED_STORY.levels[1].id, first.answers[0]).status, "out-of-sequence");
  assert.equal(game.getProgress().currentLevelId, first.id);
  assert.equal(game.submitAnswer(first.id, "not-the-signal").status, "incorrect");
  assert.equal(game.getProgress().currentLevelId, first.id);
  const accepted = game.submitAnswer(first.id, `  ${first.answers[0].toLowerCase()}  `);
  assert.equal(accepted.status, "correct");
  assert.equal(game.getProgress().currentLevelId, WIRED_STORY.levels[1].id);
  assert.ok(vfs.files.has(`/home/emosensei/Documents/${first.fragment.fileName}`));
});

test("progress reloads from local storage without persisting answer text", () => {
  const storage = memoryStorage();
  const vfs = fakeVfs();
  const game = createWiredState({ storage, vfs });
  game.connect();
  const first = WIRED_STORY.levels[0];
  game.submitAnswer(first.id, first.answers[0]);
  game.discoverProjectClue("pentagra");

  const raw = storage.values.get("copland-wired-progress-v1");
  assert.deepEqual(Object.keys(JSON.parse(raw)), ["version", "connected", "solvedIds", "discoveredClues", "secretEndingSeen"]);
  const reloaded = createWiredState({ storage, vfs });
  assert.deepEqual(reloaded.getProgress().solvedIds, [first.id]);
  assert.deepEqual(reloaded.getDiscoveredClues(), ["pentagra"]);
  assert.equal(reloaded.getProgress().currentLevelId, WIRED_STORY.levels[1].id);
});

test("project clues are unique and the separate secret ending requires completion and all clues", () => {
  const storage = memoryStorage();
  const vfs = fakeVfs();
  const game = createWiredState({ storage, vfs });
  const projectIds = ["sysspectogram", "pentagra", "gavel", "rustcraft"];
  game.discoverProjectClue(projectIds[0]);
  game.discoverProjectClue(projectIds[0]);
  assert.deepEqual(game.getDiscoveredClues(), [projectIds[0]]);
  assert.equal(game.getProgress().secretEndingAvailable, false);
  game.connect();
  for (const level of WIRED_STORY.levels) assert.equal(game.submitAnswer(level.id, level.answers[0]).status, "correct");
  assert.equal(game.getProgress().complete, true);
  assert.equal(game.getProgress().secretEndingAvailable, false);
  for (const id of projectIds.slice(1)) game.discoverProjectClue(id);
  assert.equal(game.getProgress().secretEndingAvailable, true);
  assert.equal(game.openSecretEnding().status, "opened");
  assert.equal(game.getProgress().secretEndingSeen, true);
  const reloaded = createWiredState({ storage, vfs });
  assert.equal(reloaded.getProgress().secretEndingSeen, true);
});

test("restart clears WIRED state only and preserves VFS files", () => {
  const storage = memoryStorage();
  const vfs = fakeVfs();
  vfs.files.set("/home/emosensei/Documents/notes.txt", { content: "keep me" });
  const game = createWiredState({ storage, vfs });
  game.connect();
  const first = WIRED_STORY.levels[0];
  game.submitAnswer(first.id, first.answers[0]);
  game.discoverProjectClue("gavel");
  game.restart();
  assert.equal(game.getProgress().connected, false);
  assert.deepEqual(game.getProgress().solvedIds, []);
  assert.deepEqual(game.getDiscoveredClues(), []);
  assert.equal(vfs.files.get("/home/emosensei/Documents/notes.txt").content, "keep me");
});
