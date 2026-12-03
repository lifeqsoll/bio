import test from "node:test";
import assert from "node:assert/strict";
import { getProfileDocuments } from "../src/data/profileDocuments.js";
import { PROFILE } from "../src/data/profile.js";
import { PROJECTS } from "../src/data/projects.js";
import { BUILTIN_NODES } from "../src/filesystem/seed.js";

test("profile documents contain the confirmed environment and current work in both languages", () => {
  const documents = getProfileDocuments();
  const about = documents.find((item) => item.name === "about.md").content;
  const environment = documents.find((item) => item.name === "development-environment.md").content;

  for (const value of ["Arch Linux", "Visual Studio Code", "Kitty", "Hyprland", "Caelestia", "English", "Russian"]) {
    assert.ok(environment.includes(value), `missing environment fact: ${value}`);
  }
  assert.ok(about.includes("Age: 17"));
  for (const id of PROFILE.currentWorkProjectIds) {
    assert.ok(about.includes(PROJECTS[id].currentWork.en));
    assert.ok(about.includes(PROJECTS[id].currentWork.ru));
  }
  assert.match(about, /## English/);
  assert.match(about, /## Русский/);
  assert.equal(about.includes("Institution:"), false);
  assert.equal(about.includes("Location:"), false);
});

test("profile virtual files are generated from the shared records", () => {
  const documents = getProfileDocuments();
  for (const item of documents) {
    assert.equal(BUILTIN_NODES[`/home/emosensei/Documents/${item.name}`].content, item.content);
  }
  assert.ok(documents.some((item) => item.name === "achievements.md" && item.content.includes(PROFILE.achievements[0].en)));
});
