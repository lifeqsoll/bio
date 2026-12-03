# Copland Profile, Project Content, and Typography Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Centralize confirmed profile/project facts and make desktop Copland typography readable while preserving the current mobile composition.

**Architecture:** Add plain-data profile and project registries, consume them from existing app and VFS seed paths, then style the desktop through scoped CSS variables. Keep language strings in the existing locale-aware presentation layer and keep mobile typography/geometry in the current media queries.

**Tech Stack:** React 19, Vite 7, CSS, Node `node:test`, Fontsource packages.

**Spec:** `docs/superpowers/specs/2026-12-03-copland-quality-pass-design.md`

## Global Constraints

- Profile facts include age 17; Arch Linux; Python and Rust; Visual Studio Code; Kitty; Hyprland; Caelestia; English and Russian; no institution or location.
- Keep achievements, research interests, contact links, and existing project descriptions consistent across EN/RU surfaces.
- Distinguish owner-provided development environment from Copland OS Enterprise browser simulation in `fastfetch` and `neofetch`.
- Keep implemented project features separate from current work, goals, and limitations.
- Desktop graphical labels target 16–20 px, graph nodes 13–16 px, app/window names 14–16 px, normal content 14–16 px, username 18–22 px, metadata 11–13 px, terminal 14–16 px, and clock 18–22 px.
- Do not globally zoom. Retain mobile current scale and breakpoints.
- Do not change the existing palette or introduce generic cards/glass styling.

## Review Focus

- Unset personal fields must not render as blank/placeholder rows — tested in `profileData.test.js`.
- `fastfetch`/`neofetch` must never present Copland as the real host environment — tested in `profileRendering.test.js` and browser review.
- RustCraft target mechanics must not appear under implemented features — tested in `projectRegistry.test.js`.
- Project terminal/VFS/app summaries must derive from one record — tested in `projectContentParity.test.js`.
- Desktop font growth must not leak into mobile CSS — checked by CSS regression assertions and narrow-screen browser review.

---

### Task 1: Centralize the confirmed personal profile

**Files:**
- Create: `src/data/profile.js`
- Test: `tests/profileData.test.js`
- Test: `tests/profileRendering.test.js`

**Interfaces:**
- Produces: frozen `PROFILE` data with `identity`, `education`, `role`, `developmentEnvironment`, `spokenLanguages`, `focusAreas`, `achievements`, `currentWorkProjectIds`, and `contacts`; presentation text has EN/RU forms; optional personal fields are omitted or `null`.
- Profile values: nickname `emosensei`, username `lifeqsoll`, age `17`, education `High school student`, role `AI & ML Developer`, OS `Arch Linux`, main languages `Python`, `Rust`, editor `Visual Studio Code`, terminal `Kitty`, compositor `Hyprland`, desktop shell `Caelestia`, spoken languages `English`, `Russian`.

- [ ] **Step 1: Write failing profile tests.** Assert all confirmed fields, existing ROAI 2026 and International AI Challenge achievements, all focus areas, contact URLs, and omitted institution/location.
- [ ] **Step 2: Run `node --test tests/profileData.test.js` and confirm the missing-module or failed-assertion result.**
- [ ] **Step 3: Implement `PROFILE` in `src/data/profile.js`.** Keep confirmed facts as data with EN/RU display strings, set `currentWorkProjectIds` to `rustcraft` and `pentagra`, and do not add browser host detection.
- [ ] **Step 4: Write profile-format tests for omission and actual-vs-virtual labels.** Assert that owner-provided Arch/Hyprland/Caelestia values appear in the development-environment section while Copland is labeled a browser simulation.
- [ ] **Step 5: Run `node --test tests/profileData.test.js tests/profileRendering.test.js` and confirm PASS.**

### Task 2: Create a factual shared project registry

**Files:**
- Create: `src/data/projects.js`
- Test: `tests/projectRegistry.test.js`

**Interfaces:**
- Produces: `PROJECTS` keyed by `sysspectogram`, `pentagra`, `gavel`, `rustcraft`, and `getProject(id)`; user-facing descriptions have EN/RU forms.
- Each record contains `name`, `purpose`, `status`, `currentWork`, `implemented`, `architecture`, `technologies`, `decisions`, `limitations`, `goals`, `documents`, `repository`, `release`, and `demo` where applicable.

- [ ] **Step 1: Write failing tests** for repository links/source revisions and the status/implemented/goals boundaries of all four projects.
- [ ] **Step 2: Run `node --test tests/projectRegistry.test.js` and confirm it fails.**
- [ ] **Step 3: Implement `PROJECTS` from `docs/repository-audit.md`.** PENTAGRA current work may state authorized Go infrastructure assessment, automation, and knowledge graphs; do not turn prepared browser data into a real audit. RustCraft current work may state the Minecraft 1.5.2 PSP target, while gameplay parity, redstone, and virtually infinite procedural worlds stay in `goals`; current partial foundations and non-playable status stay explicit.
- [ ] **Step 4: Run `node --test tests/projectRegistry.test.js` and confirm PASS.**

### Task 3: Make apps and VFS consume shared content

**Files:**
- Create: `src/data/projectDocuments.js`
- Create: `src/data/profileDocuments.js`
- Modify: `src/windows/ApplicationContent.jsx`
- Modify: `src/windows/apps.js`
- Modify: `src/filesystem/seed.js`
- Test: `tests/projectContentParity.test.js`
- Test: `tests/profileContentParity.test.js`

**Interfaces:**
- Consumes: `PROFILE`, `PROJECTS`, and existing `APP_REGISTRY`.
- Produces: `getProjectDocuments(projectId)` and `getProfileDocuments()` returning named text/JSON/app-shortcut documents generated from shared records, with bilingual Markdown/JSON values where human-readable.

- [ ] **Step 1: Write failing parity tests.** Assert project names, implemented/current-work/goals/limitations and links agree across registry documents and application metadata; assert profile facts are rendered from `PROFILE` rather than duplicate literals.
- [ ] **Step 2: Run the two parity test files and confirm failure against current duplicated content.**
- [ ] **Step 3: Implement `getProjectDocuments(projectId)` and `getProfileDocuments()` and replace duplicated content in `ApplicationContent.jsx`, `apps.js`, and `seed.js`.** Add useful profile/about/development-environment/skills/research/achievements/contact docs plus project README, architecture, features, technology, roadmap/status, links, and launch files supported by shared records.
- [ ] **Step 4: Replace Profile and DATA app content with locale-aware sections driven by `PROFILE` and `PROJECTS`; resolve `currentWorkProjectIds` through project records so descriptions are not duplicated. Show the confirmed development environment, languages spoken, current work, contacts, and achievements.**
- [ ] **Step 5: Ensure each virtual profile/project document includes both EN/RU text without duplicating factual sources.** Profile docs include age 17 and the confirmed Arch/Hyprland/Caelestia + editor/terminal/languages environment and resolve current-work descriptions from `PROJECTS`.
- [ ] **Step 6: Run both parity test files and `node --test tests/vfs.test.js`; confirm PASS and unchanged read-only built-in behavior.**

### Task 4: Load chosen font families and establish desktop/mobile typography tokens

**Files:**
- Modify: `package.json`
- Modify: `src/main.jsx`
- Modify: `src/styles/base.css`
- Modify: `src/styles/apps.css`
- Test: `tests/typography-scope.test.js`

**Interfaces:**
- Produces: desktop CSS custom properties for graphical labels, app title/body, profile, metadata, terminal, and clock; mobile overrides are scoped inside the existing breakpoints.

- [ ] **Step 1: Write failing CSS-token tests.** Assert desktop variables exist at the requested ranges and mobile overrides remain at/below the current declared scale for radial labels, nodes, and clock.
- [ ] **Step 2: Run `node --test tests/typography-scope.test.js` and confirm failure.**
- [ ] **Step 3: Add Rajdhani Medium/SemiBold and Fira Code Fontsource packages; import only the needed weights.** Compare Rajdhani with Barlow Condensed in the rendered desktop and record the chosen family in CSS.
- [ ] **Step 4: Update desktop graphical/system/app selectors using scoped variables.** Increase text weight, label containers, icon sizes, hit areas, and graph strokes together. Keep IBM Plex Mono for system information and logs; use Fira Code for terminal.
- [ ] **Step 5: Add explicit mobile token overrides inside existing media queries without changing eye size or branch geometry.**
- [ ] **Step 6: Run `node --test tests/typography-scope.test.js`, `npm test`, and `npm run build`; confirm PASS.**
- [ ] **Step 7: Browser-check 1440×900 and 390×844.** Confirm label readability, no horizontal overflow, mobile scale/eye/graph preserved, and EN/RU text does not clip.
