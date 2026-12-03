# Copland Project Applications and WIRED Game Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the current project summary windows into distinct truthful interactive demos and complete WIRED as a local multi-level story.

**Architecture:** Each app is a lazy, project-specific component in the existing Copland window shell. Factual labels come from the shared project registry; deterministic prepared data drives demos; the existing VFS and local storage hold unlocked story artifacts and WIRED progress.

**Tech Stack:** React 19, Canvas 2D/SVG, existing project registry/VFS, Node `node:test`, CUA browser verification.

**Spec:** `docs/superpowers/specs/2026-12-03-copland-quality-pass-design.md`

## Global Constraints

- Every demo is browser-local and visibly labeled `DEMONSTRATION / SYNTHETIC DATA` or the relevant concept/prepared-result label.
- No live host telemetry, real security scan/tool execution, browser ML inference, external API, or arbitrary network request.
- Project status/implemented features/goals come from `PROJECTS`; never promote roadmap goals into completed features.
- Keep the current Copland window frame, light blue-gray system design, keyboard/touch support, EN/RU language switch, and mobile layout.
- The old Canvas spectrogram is used only inside SysSpectogram, not as a desktop background. Scope it to its app container; use the pointer-relative local signal and fading cursor trail, pause when hidden/unmounted, and honor reduced motion.
- Preserve the official SysSpectogram demo/repository links and all existing project links.
- WIRED progress and unlocked files are local to the browser. Normal apps remain accessible regardless of game progress.

## Review Focus

- Fixed demo datasets must be deterministic and labeled synthetic — tested by project demo data tests.
- Project UI must match shared status/implemented/goals facts — tested by project registry parity.
- Canvas pointer/animation must be scoped to SysSpectogram and stop outside it — checked by component tests and browser review.
- Gavel sample results must be pre-authored and non-verdict — tested by result fixtures and visible disclosure.
- WIRED progress must survive reload but restart cleanly, and its unlocked file must appear in the shared VFS — tested in `wiredGame.test.js` and `wiredVfsIntegration.test.js`.

---

### Task 1: Add shared demo framing and project-detail layout

**Files:**
- Create: `src/projects/shared/DemoDisclosure.jsx`
- Create: `src/projects/shared/ProjectDetails.jsx`
- Modify: `src/windows/ApplicationContent.jsx`
- Test: `tests/projectAppRouting.test.js`

**Interfaces:**
- Consumes: `PROJECTS`, `getProject(id)`, current `onOpen`, `lang`, and the existing window content contract.
- Produces: project app router mapping project IDs to distinct lazy components and a reusable disclosure/details view that renders project purpose, status, architecture, implemented features, limitations, goals, repo/docs/demo links. Each project exposes one optional, keyboard-accessible WIRED clue action that does not block normal project use.

- [ ] **Step 1: Write failing tests** for app ID routing and assertion that each project maps to its own component rather than one generic summary.
- [ ] **Step 2: Run `node --test tests/projectAppRouting.test.js` and confirm failure.**
- [ ] **Step 3: Add `DemoDisclosure` and `ProjectDetails` using registry content in EN/RU.** Keep angular Copland separators and compact sections rather than generic card grids. Add one optional clue affordance per project app wired to the shared WIRED state.
- [ ] **Step 4: Replace generic project summary selection with the project app router; lazy-load each project module.**
- [ ] **Step 5: Run routing tests and `npm run build`; confirm PASS.**

### Task 2: Build SysSpectogram's synthetic Linux monitoring demo

**Files:**
- Create: `src/projects/sysspectogram/SysSpectogramApp.jsx`
- Create: `src/projects/sysspectogram/telemetry.js`
- Modify: `src/components/Spectrogram.jsx`
- Modify: `src/styles/apps.css`
- Test: `tests/sysspectogramDemo.test.js`

**Interfaces:**
- Produces: `createTelemetryScenario(kind, seed)` for `normal|anomaly`, returning deterministic CPU/RAM/network series, event timeline, incident records, synthetic score inputs, and model-layer display values.
- Spectrogram accepts a measured local container and uses local pointer coordinates, not the viewport/document pointer position.

- [ ] **Step 1: Write failing tests** for deterministic normal/anomaly datasets, bounded values, explicit synthetic labels, scenario event ordering, and model values marked prepared rather than inferred.
- [ ] **Step 2: Run `node --test tests/sysspectogramDemo.test.js` and confirm failure.**
- [ ] **Step 3: Implement deterministic telemetry fixtures and the app view.** Show CPU/RAM/network plots, scenario controls, synthetic risk score, timeline/incidents, CNN/Isolation Forest stages, and the audited Python/Rust agent/guard-core/ONNX/Control Center/Fleet architecture.
- [ ] **Step 4: Refactor `Spectrogram.jsx` to measure its own container, translate pointer coordinates to that canvas, retain local signal enhancement/decaying trail, and stop its animation when the app is hidden or unmounted.** Do not mount it in `NaviDesktop`.
- [ ] **Step 5: Add links to repository and official live demo plus a clear synthetic-data notice.**
- [ ] **Step 6: Run demo tests, `npm test`, and `npm run build`; confirm PASS.**

### Task 3: Build PENTAGRA's prepared local graph workspace

**Files:**
- Create: `src/projects/pentagra/demoData.js`
- Create: `src/projects/pentagra/PentagraApp.jsx`
- Create: `src/projects/pentagra/graphLayout.js`
- Modify: `src/styles/apps.css`
- Test: `tests/pentagraDemo.test.js`

**Interfaces:**
- Produces: fixed local `assets`, `services`, `findings`, `evidence`, `auditHistory`, and `reports`; `getRelationships(nodeId)` returns graph edges within this prepared dataset.

- [ ] **Step 1: Write failing tests** for deterministic IDs/relationships, evidence provenance, all audit items marked synthetic, and no scan/tool/target execution path.
- [ ] **Step 2: Run `node --test tests/pentagraDemo.test.js` and confirm failure.**
- [ ] **Step 3: Implement a navigable local workspace with asset/service/finding lists, selectable graph nodes, relationship/evidence detail, audit history and report view.** Add keyboard navigation and visible selected-node state.
- [ ] **Step 4: Explain Go CLI, Bubble Tea TUI, bounded scoped orchestration, SQLite persistence, graph dashboard and evidence provenance from the audited project facts.**
- [ ] **Step 5: Run PENTAGRA demo tests and browser-check keyboard, touch, graph selection and local-only behavior.**

### Task 4: Build Gavel's prepared image-evidence viewer

**Files:**
- Create: `src/projects/gavel/GavelApp.jsx`
- Create: `src/projects/gavel/cases.js`
- Create: `src/projects/gavel/assets/sample-01.svg`
- Create: `src/projects/gavel/assets/sample-02.svg`
- Create: `src/projects/gavel/assets/sample-03.svg`
- Modify: `src/styles/apps.css`
- Test: `tests/gavelCases.test.js`

**Interfaces:**
- Produces: prepared cases containing `sampleAsset`, a non-verdict summary, layer records (`globalOpenClip`, `anatomy`, `artifact`, `geometry`, `physicsLight`), fusion explanation, and evidence JSON.

- [ ] **Step 1: Write failing tests** for all sample asset imports, prepared-result labels, optional/skipped layer reasons, Fusion A constraints, and “signals are not an authenticity verdict” copy.
- [ ] **Step 2: Run `node --test tests/gavelCases.test.js` and confirm failure.**
- [ ] **Step 3: Add three local illustrative sample images and fixed case data.** Do not calculate signal scores from images or call a model in the browser.
- [ ] **Step 4: Implement sample selection, selected image preview, layer visualization, fusion explanation, and evidence JSON panel in the Copland window.**
- [ ] **Step 5: Add audited Python/Gradio + frozen OpenCLIP ViT-L/14 + symbolic-layer architecture, limitations, repository link, and prepared-result disclosure.**
- [ ] **Step 6: Run Gavel case tests and browser-check selection and evidence view in EN/RU.**

### Task 5: Build RustCraft's interactive PSP concept viewer

**Files:**
- Create: `src/projects/rustcraft/RustCraftApp.jsx`
- Create: `src/projects/rustcraft/world.js`
- Create: `src/projects/rustcraft/ChunkCanvas.jsx`
- Modify: `src/styles/apps.css`
- Test: `tests/rustcraftScene.test.js`

**Interfaces:**
- Produces: deterministic `createConceptWorld(seed, region)` and bounded `updateCamera(camera, input, bounds)`; canvas renders chunks and exposes keyboard/pointer controls.

- [ ] **Step 1: Write failing tests** for stable seed output, chunk boundaries, camera controls/clamps, and explicit non-PSP-build / non-Minecraft-world labels.
- [ ] **Step 2: Run `node --test tests/rustcraftScene.test.js` and confirm failure.**
- [ ] **Step 3: Implement a lightweight Canvas 2D voxel illustration with chunk boundaries, keyboard/pointer camera movement and deterministic visible regions.** Do not add a 3D dependency unless the implementation cannot meet these interactions otherwise.
- [ ] **Step 4: Show PSP hardware/memory constraints, project architecture, current partial foundations and separate roadmap goals; include real repository screenshots only if present in the inspected repository assets.**
- [ ] **Step 5: Run RustCraft tests and browser-check resize, camera input, reduced motion, and mobile controls.**

### Task 6: Complete the WIRED multi-level narrative and local progress

**Files:**
- Create: `src/wired/story.js`
- Create: `src/wired/wiredState.js`
- Create: `src/wired/WiredApp.jsx`
- Modify: `src/windows/ApplicationContent.jsx`
- Modify: `src/styles/apps.css`
- Test: `tests/wiredGame.test.js`
- Test: `tests/wiredVfsIntegration.test.js`

**Interfaces:**
- Produces: `createWiredState({ storage, vfs, story })` returning `subscribe()`, `getProgress()`, `submitAnswer(levelId, answer)`, `discoverProjectClue(projectId)`, `getDiscoveredClues()`, `unlockWiredFile(fragmentId)`, and `restart()` with 7 sequential levels and a separate secret ending.
- `unlockWiredFile(fragmentId)` calls the existing `vfs.writeFile()` API to create a user-local fragment under `/home/emosensei/Documents/`, visible in the normal File Navigator listing.

- [ ] **Step 1: Write failing tests** for the seven ordered stages, answer normalization, correct/wrong responses, no skipping, clue availability, secret ending, restart, localStorage reload, and unlocked-file visibility through the same VFS `list()` API.
- [ ] **Step 2: Run both WIRED test files and confirm failure.**
- [ ] **Step 3: Write an original connected narrative with binary/ASCII/HEX decoding, a simple substitution cipher and logic puzzles.** Store hints in hidden VFS files; reveal one normal user-visible fragment after the corresponding solve; make the optional project-page Easter eggs discoverable without gating the story.
- [ ] **Step 4: Implement answer/state transitions, accessible input/buttons, right/wrong feedback, typewriter animation with reduced-motion handling, restart and secret-ending route.**
- [ ] **Step 5: Persist only game state and unlocked/discovered clue identifiers in local storage; use VFS operations for visible clue files.** Verify clearing game progress does not reset other VFS/user data.
- [ ] **Step 6: Run WIRED and VFS tests; browser-check reload, level progression, hint discovery, restart, secret ending and continued access to normal projects.**

### Task 7: Verify all project apps as one Copland desktop

**Files:**
- Modify if needed: `src/projects/`, `src/windows/ApplicationContent.jsx`, `src/filesystem/seed.js`, `src/styles/apps.css`
- Test: `tests/projectAppRouting.test.js`, all `tests/*Demo*.test.js`, `tests/gavelCases.test.js`, `tests/rustcraftScene.test.js`, `tests/wiredGame.test.js`, `tests/wiredVfsIntegration.test.js`

- [ ] **Step 1: Verify each app opens from graph, launcher, and terminal; it uses the same window manager and closes/restores normally.**
- [ ] **Step 2: Check every project page against `PROJECTS` and VFS document parity; verify all demo and concept disclosures.**
- [ ] **Step 3: Confirm spectrogram is mounted only inside SysSpectogram; no audio/game/demo state is reset by switching apps.**
- [ ] **Step 4: Run all project/WIRED tests, `npm test`, and `npm run build`; confirm PASS.**
