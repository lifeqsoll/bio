import test from "node:test";
import assert from "node:assert/strict";
import { getProfilePresentation } from "../src/data/profile.js";

test("profile presentation separates the owner's development environment from virtual Copland", () => {
  const view = getProfilePresentation("en");
  const environment = view.sections.find((section) => section.id === "environment");
  const system = view.runtime;

  assert.equal(environment.title, "DEVELOPMENT ENVIRONMENT");
  assert.deepEqual(environment.fields.map(({ key, value }) => [key, value]), [
    ["operatingSystem", "Arch Linux"],
    ["mainLanguages", "Python, Rust"],
    ["editor", "Visual Studio Code"],
    ["terminal", "Kitty"],
    ["compositor", "Hyprland"],
    ["desktopShell", "Caelestia"],
  ]);
  assert.equal(system.name, "Copland OS Enterprise");
  assert.equal(system.description, "Browser simulation");
  assert.equal(view.sections.some((section) => section.fields?.some(({ key }) => ["institution", "location"].includes(key))), false);
});

test("profile presentation localizes section labels and runtime description to Russian", () => {
  const view = getProfilePresentation("ru");
  const environment = view.sections.find((section) => section.id === "environment");

  assert.equal(environment.title, "СРЕДА РАЗРАБОТКИ");
  assert.equal(environment.fields[0].label, "Операционная система");
  assert.equal(view.runtime.description, "Браузерная симуляция");
});
