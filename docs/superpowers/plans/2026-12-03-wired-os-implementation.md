# WIRED OS Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a deployable React/Vite portfolio that works as a browser-only virtual OS with a real terminal, four truthful project demos, and a seven-stage local story game.

**Architecture:** One hash-routed React app with shared shell, original Canvas background, a safe command registry and in-memory filesystem, local project demonstration data, and a persisted puzzle state machine. Canvas/SVG/native browser APIs avoid heavyweight dependencies.

**Tech Stack:** React 19, Vite, Fontsource IBM Plex Mono/Manrope/Unbounded, JavaScript modules, Node `node:test`, GitHub Pages Actions.

**Spec:** `docs/superpowers/specs/2026-12-03-wired-os-design.md`

## Global Constraints

- GitHub Pages base path is `/bio/`; client navigation uses hash routes.
- The browser runs no host shell, system command, security scan, external target scan, or backend inference.
- Do not transmit user input, pointer movement, or demo state to third parties.
- All synthetic metrics, incidents, scores, infrastructure records, and voxel terrain are labeled as demonstration data.
- Preserve the existing dark blue palette, Canvas spectrogram interaction, and all three current font families.
- Provide full EN and RU text, mobile layouts, keyboard access, reduced-motion support, and visibility-aware animation.
- Do not publish, push, or overwrite the live portfolio.

## Review Focus

- A direct refresh on a project/game hash under `/bio/` must load the same view: test hash parsing for `#/projects/gavel` and `#/wired`.
- localStorage may throw or be unavailable: test boot and game state fallbacks without breaking initial navigation.
- Shell input may contain spaces, quotes, unknown flags, or traversal paths: test tokenization, completion, and filesystem boundary errors.
- Reduced-motion and hidden-tab users must not run continuous canvas work: test the animation scheduler's stop/resume decision.
- Narrow mobile view must keep a reachable terminal input and usable controls: verify with a 390px browser viewport.

---

### Task 1: App bootstrap, routing, and shell

**Files:**
- Create: `package.json`, `package-lock.json`, `index.html`, `vite.config.js`, `src/main.jsx`, `src/App.jsx`
- Create: `src/components/AppShell.jsx`, `src/components/Navigation.jsx`, `src/components/ProjectHeader.jsx`
- Create: `.github/workflows/deploy-pages.yml`, `.gitignore`
- Test: `tests/routing.test.js`

**Interfaces:**
- Produces `parseRoute(hash: string): { page: string; project?: string }` and `routeFor(page: string, project?: string): string`.
- Shell consumes route and locale state; app pages are mounted by route key.

- [ ] Add a Node test that `parseRoute("#/projects/gavel")` returns `{page:"project",project:"gavel"}` and `parseRoute("#/wired")` returns `{page:"wired"}`.
- [ ] Run `npm test` and confirm the routing test fails before the parser exists.
- [ ] Implement the route helpers, React/Vite bootstrap, `/bio/` base, responsive shell, and Pages artifact workflow without adding runtime libraries.
- [ ] Run the routing test and `npm run build`; verify generated `dist/index.html` references `/bio/` assets correctly.
- [ ] Commit the bootstrap and shell.

### Task 2: Canvas signal field and virtual boot

**Files:**
- Create: `src/components/Spectrogram.jsx`, `src/components/SignalReadout.jsx`
- Create: `src/boot/BootSequence.jsx`, `src/boot/bootState.js`
- Create: `src/field.js`
- Test: `tests/boot-state.test.js`, `tests/animation-policy.test.js`

**Interfaces:**
- `shouldShowBoot(storage, reducedMotion): boolean`, `markBootComplete(storage): void`, `getAnimationPolicy({visible,reducedMotion}): "continuous" | "static" | "paused"`.
- `Spectrogram` consumes active/boot state and renders the inherited `sample`/`pointerBoost` field.

- [ ] Test first/repeat-visit boot state, storage exceptions, explicit reboot, and animation policy for hidden/reduced-motion states.
- [ ] Run `npm test` and confirm the new tests fail before implementation.
- [ ] Port the current `src/Spectrogram.jsx` and `src/field.js` algorithms from the bio repository, retain blue palette, 36×16/64×26 responsive resolution, cursor boost, and decaying trail; add visibility and reduced-motion handling.
- [ ] Implement timed status lines, skip, virtual-environment label, and storage-safe completion.
- [ ] Run tests and inspect one first-visit and one returning-visit boot in browser.
- [ ] Commit boot and canvas work.

### Task 3: Content, localization, and virtual filesystem

**Files:**
- Create: `src/data/profile.js`, `src/data/projects.js`, `src/i18n/en.js`, `src/i18n/ru.js`, `src/i18n/index.js`
- Create: `src/filesystem/tree.js`, `src/filesystem/paths.js`
- Test: `tests/filesystem.test.js`, `tests/i18n.test.js`

**Interfaces:**
- `resolvePath(cwd: string, input: string): string`, `getNode(path: string): VfsNode | null`, `listDirectory(path: string): VfsEntry[]`.
- Translation lookup: `t(locale, key, params?): string`; all shipped keys exist in both locales.

- [ ] Test relative/absolute path resolution, `.`/`..`, hidden `.wired` files, missing paths, and rejection above `/home/emosensei`.
- [ ] Test that every declared UI key exists in EN and RU.
- [ ] Run `npm test` and confirm those tests fail before implementation.
- [ ] Add verified bio/project facts and EN/RU copy; generate `/home/emosensei` files and project directories from the same data.
- [ ] Run tests and review file contents against the current GitHub profile/project READMEs.
- [ ] Commit profile, localization, and VFS.

### Task 4: Command registry and interactive terminal

**Files:**
- Create: `src/terminal/tokenize.js`, `src/terminal/registry.js`, `src/terminal/execute.js`, `src/terminal/completion.js`, `src/terminal/Terminal.jsx`
- Create: `src/terminal/commands/{core,projects,system}.js`
- Test: `tests/terminal.test.js`

**Interfaces:**
- `tokenize(input: string): {tokens: string[]; error?: string}`.
- `executeCommand(input, context): Promise<CommandResult>`; context includes `cwd`, `locale`, route callback, VFS, and reboot callback.
- Registry entry shape: `{name, aliases?, summaryKey, usageKey, run(args, context)}`.

- [ ] Test tokenization with quoted arguments, safe `cat`/`cd`/`ls`, command help and `--help`, project routes, unknown command errors, and traversal rejection.
- [ ] Test history/completion helpers for up/down and Tab candidates.
- [ ] Run `npm test` and confirm failures before the registry/engine exists.
- [ ] Implement the requested command list, argument checks, `help`, VFS browsing, links, command history, Tab completion, Ctrl+L, Ctrl+C, auto-scroll, mobile text entry, and clickable command suggestions.
- [ ] Run terminal tests, then exercise every command and project alias in browser.
- [ ] Commit the terminal engine.

### Task 5: Portfolio landing and navigation

**Files:**
- Create: `src/pages/HomePage.jsx`, `src/pages/AboutPage.jsx`, `src/pages/ContactPage.jsx`, `src/components/ProjectLauncher.jsx`
- Modify: `src/App.jsx`, `src/components/Navigation.jsx`
- Test: `tests/profile-content.test.js`

- [ ] Test that all four project records contain repository URL, state, technologies, implemented summary, and planned/unfinished separation.
- [ ] Implement responsive landing/about/contact content, compact navigation, direct project buttons, language switch, and obvious terminal access.
- [ ] Run tests and review EN/RU text against verified sources.
- [ ] Commit portfolio navigation/content.

### Task 6: SysSpectogram and PENTAGRA local demo apps

**Files:**
- Create: `src/projects/sysspectogram/{SysSpectogramApp.jsx,data.js,charts.js}`
- Create: `src/projects/pentagra/{PentagraApp.jsx,data.js,GraphView.jsx}`
- Create: `src/components/MiniChart.jsx`
- Test: `tests/demo-data.test.js`

**Interfaces:**
- `makeTelemetry(scenario: "normal" | "anomaly", sampleCount: number): TelemetrySample[]` uses a fixed seed and returns local samples.
- PENTAGRA demo exports `nodes`, `edges`, `findings`, `audits`, each with `demo: true`; graph selection returns the chosen local object and linked evidence.

- [ ] Test deterministic telemetry, metric bounds, scenario differentiation, graph edge integrity, and that all records are marked demonstration data.
- [ ] Implement System-monitor-style SysSpectogram charts, spectrogram, scenario switch, synthetic risk/event/incident panels, true architecture summary, and official Live Demo link.
- [ ] Implement PENTAGRA synthetic assets/services/findings, interactive SVG graph, linked evidence, audit history/reports, local-only banner, and keyboard object navigation.
- [ ] Run data tests and interact with both demos without network calls.
- [ ] Commit these two apps.

### Task 7: Gavel AI prepared-case demo

**Files:**
- Create: `src/projects/gavel/GavelApp.jsx`, `cases.js`, `evidence.js`
- Create: `public/assets/gavel/` with attributed images copied from Gavel AI repository.
- Test: `tests/gavel-cases.test.js`

- [ ] Test that each case has an image, prepared-result label, decision explanation, layer statuses, and serializable evidence JSON.
- [ ] Add a small curated set based on repository README examples; label them “prepared example — no browser inference.” Use actual layer roles and preserve skipped/non-voting distinctions; never assign fresh scores.
- [ ] Implement case picker, image view, OpenCLIP/anatomy/artifact/geometry/physics explanation, Fusion A diagram, Evidence JSON viewer, uncertainty notice, and repository link.
- [ ] Run tests and manually inspect cases/JSON.
- [ ] Commit Gavel demo and assets.

### Task 8: RustCraft-PSP concept scene

**Files:**
- Create: `src/projects/rustcraft/{RustCraftApp.jsx,scene.js,render.js,roadmap.js}`
- Test: `tests/rustcraft-scene.test.js`

**Interfaces:**
- `buildConceptScene(seed: number): ConceptChunk[]` creates deterministic illustration-only chunks.
- `stepCamera(camera, input, delta): Camera` clamps navigation and zoom to the canvas view.

- [ ] Test deterministic chunks, bounded camera updates, and that every roadmap item has `status: "planned" | "partial" | "implemented"` with a source note.
- [ ] Implement camera controls, chunk coordinate/grid overlay, synthetic concept scene, PSP constraint facts, verified Rust workspace architecture, and an implemented/partial/planned roadmap based on STATUS/spec.
- [ ] Explicitly state no browser build or complete Minecraft gameplay is running. Use no source screenshot because none is committed in the audited repository.
- [ ] Run tests and interact with camera and chunk view.
- [ ] Commit RustCraft concept app.

### Task 9: WIRED Terminal story game

**Files:**
- Create: `src/wired/story.js`, `src/wired/progress.js`, `src/wired/WiredGame.jsx`
- Test: `tests/wired-game.test.js`

**Interfaces:**
- `getProgress(storage): {unlockedLevel:number; completed:boolean; secretEnding:boolean}`.
- `submitAnswer(progress, answer): {progress, result:"correct"|"incorrect"|"secret"}`; each level descriptor owns validation and story response.
- Seven levels are sequential and persisted under a versioned localStorage key; secret ending is reachable after final completion plus hidden phrase.

- [ ] Test ordered unlock, incorrect answer, persisted reload, storage exception, restart, and secret ending.
- [ ] Run `npm test` and confirm the new state-machine tests fail before implementation.
- [ ] Implement original narrative with binary, ASCII/HEX, simple substitution, logic, and VFS hint puzzles; typewriter output, real answer inputs, correct/wrong reactions, hidden local file clues, restart and secret ending.
- [ ] Run tests and play from level 1 through both endings in browser.
- [ ] Commit WIRED game.

### Task 10: Production packaging, documentation, and verification

**Files:**
- Modify: `README.md`, `.github/workflows/deploy-pages.yml`, `vite.config.js`
- Modify: responsive/accessibility CSS under `src/styles/`
- Test: full `npm test`, `npm run build`, browser desktop/mobile smoke checks.

- [ ] Document local setup, scripts, Pages configuration, source attribution, implemented features, testing evidence, and known demo limitations.
- [ ] Run `npm test` and `npm run build`; fix reported defects.
- [ ] Inspect console, direct hash refresh, boot/skip/reboot, terminal commands, all apps, game save/restart, and outbound links in desktop and 390px mobile view.
- [ ] Check that hidden-tab and reduced-motion modes do not schedule continuous Canvas animation, and inspect the production output under `/bio/`.
- [ ] Commit docs and final production configuration. Do not push or publish.
