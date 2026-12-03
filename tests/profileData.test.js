import test from "node:test";
import assert from "node:assert/strict";
import { PROFILE } from "../src/data/profile.js";

test("profile data keeps every confirmed public fact in one record", () => {
  assert.deepEqual(PROFILE.identity, { nickname: "emosensei", username: "lifeqsoll", age: 17 });
  assert.deepEqual(PROFILE.education, { en: "High school student", ru: "Старшеклассник" });
  assert.deepEqual(PROFILE.role, { en: "AI & ML Developer", ru: "Разработчик AI и ML" });
  assert.deepEqual(PROFILE.developmentEnvironment, {
    operatingSystem: "Arch Linux",
    mainLanguages: ["Python", "Rust"],
    editor: "Visual Studio Code",
    terminal: "Kitty",
    compositor: "Hyprland",
    desktopShell: "Caelestia",
  });
  assert.deepEqual(PROFILE.spokenLanguages, ["English", "Russian"]);
  assert.deepEqual(PROFILE.currentWorkProjectIds, ["rustcraft", "pentagra"]);
  assert.deepEqual(PROFILE.focusAreas.map((item) => item.en), [
    "Deep Learning",
    "Computer Vision",
    "Multimodal Learning",
    "OpenCLIP / Vision-Language Models",
    "Linux Security",
    "Security Automation",
    "Systems Engineering",
    "Rust and low-level development",
  ]);
  assert.deepEqual(PROFILE.achievements.map((item) => item.id), ["roai-2026", "international-ai-challenge"]);
  assert.match(PROFILE.achievements[0].en, /74th of 43,023/);
  assert.match(PROFILE.achievements[1].en, /main-stage participant/i);
  assert.deepEqual(PROFILE.contacts.map((item) => item.href), [
    "https://github.com/lifeqsoll",
    "https://t.me/emosensei",
    "https://x.com/lifeqsoll",
    "mailto:lifeqsoll@gmail.com",
  ]);
  assert.equal("institution" in PROFILE, false);
  assert.equal("location" in PROFILE, false);
  assert.ok(Object.isFrozen(PROFILE));
  assert.ok(Object.isFrozen(PROFILE.developmentEnvironment.mainLanguages));
});
