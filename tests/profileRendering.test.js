import test from "node:test";
import assert from "node:assert/strict";
import { getProfilePresentation } from "../src/data/profile.js";

test("profile presentation shows the owner's development environment", () => {
  const view = getProfilePresentation("en");
  const environment = view.sections.find((section) => section.id === "environment");

  assert.equal(environment.title, "DEVELOPMENT ENVIRONMENT");
  assert.deepEqual(environment.fields.map(({ key, value }) => [key, value]), [
    ["operatingSystem", "Arch Linux"],
    ["mainLanguages", "Python, Rust"],
    ["editor", "Visual Studio Code"],
    ["terminal", "Kitty"],
    ["compositor", "Hyprland"],
    ["desktopShell", "Caelestia"],
  ]);
  assert.equal("runtime" in view, false);
  assert.equal(view.sections.some((section) => section.fields?.some(({ key }) => ["institution", "location"].includes(key))), false);
});

test("profile presentation localizes section labels to Russian", () => {
  const view = getProfilePresentation("ru");
  const environment = view.sections.find((section) => section.id === "environment");

  assert.equal(environment.title, "СРЕДА РАЗРАБОТКИ");
  assert.equal(environment.fields[0].label, "Операционная система");
  assert.equal("runtime" in view, false);
});
