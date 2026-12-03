# WIRED OS — Personal Interface Design

## Intent

Turn the lifeqsoll portfolio into one local, browser-only environment that is memorable to explore while keeping the engineering portfolio easy to read. The command line is a first-class way in, but navigation and readable pages remain available to visitors who do not use commands.

## Goals

- Preserve the existing React/Vite stack, dark blue palette, IBM Plex Mono, Manrope, Unbounded, and the original Canvas spectrogram field and pointer-tail behavior from `lifeqsoll/bio` (`src/Spectrogram.jsx`, `src/field.js`).
- Add a first-visit, skippable 4–7 second virtual boot, a keyboard-friendly terminal, local virtual files, and EN/RU content.
- Make each of the four real projects a distinct browser application, with truthful architecture and a clearly marked local demonstration.
- Add a seven-step narrative WIRED game with actual answer validation and local progress.
- Keep all input and cursor effects local. Do not add backend requirements, API keys, external scans, or fabricated live inference.
- Build for GitHub Pages at `/bio/`, work at desktop and mobile sizes, and honor reduced motion.

## Non-goals and anti-goals

- No real OS boot, shell, filesystem, project inference, security scan, PSP binary, or external API is run in the browser.
- No claim that RustCraft already implements Minecraft gameplay parity, generated terrain, redstone, or its long-term roadmap.
- No claim that Gavel AI can prove image provenance; saved cases are labeled prepared examples.
- No green hacker-terminal look, heavy glow, glass-card UI, or decorative fake metrics.

## Verified source state informing the UI

- The portfolio source is React 19/Vite with the three requested Fontsource families. Its background is a fixed Canvas raster grid sampled from `field.js`; pointer proximity adds local signal and a decaying pointer trail. The production Vite build currently targets `docs/` with a relative base.
- SysSpectogram 1.6.0 describes Python as the canonical CSV/host-ML path. Its optional Rust agent provides integrity signals, eBPF probes with userspace fallback, and bounded shadow telemetry. Guard-core provides Rust rule/risk work over a Unix socket. The Tauri/Svelte Control Center and SSH/device-token Fleet Center are real project surfaces. ONNX is optional; without model artifacts it stays on metrics/rules/agent behavior. An official Pages demo exists.
- PENTAGRA is an active Go application with Cobra CLI, Bubble Tea TUI, scope/profile/orchestration modules, SQLite persistence/checkpoints, and an embedded loopback dashboard using Sigma.js/Graphology. The new WIRED OS view will use only local prepared records and must not execute its scanner or touch network targets.
- Gavel AI is a Python/Gradio prototype with a frozen OpenCLIP learned detector, anatomy/artifact/geometry layers, a non-voting lighting cue, Fusion A, and a typed EvidenceProtocol. Its outputs are signals for manual verification. Sample images and documented screenshot cases exist; the browser view will present saved examples, never imply that a browser inference ran.
- RustCraft-PSP is in bootstrap and platform/core qualification with partial chunk-backed synthetic scene/player-control work. It has not implemented complete Minecraft gameplay or a full world. The checked-out repository has no committed screenshots. The browser voxel view is an illustration of chunk concepts, not a PSP build.

## Approaches

1. **Recommended: React/Vite single-page WIRED OS.** Reuse the existing signal renderer and fonts, add a small hash router and focused React modules, keep demos in local data, and draw the interactive graph/voxel concepts with Canvas/SVG. This preserves the actual visual foundation and avoids new runtime dependencies.
2. **Keep the current portfolio and link to four standalone demos.** This is smaller, but breaks the requested shared OS experience and leaves the terminal/game behavior fragmented.
3. **Adopt a desktop-window/terminal framework and external project embeds.** This increases dependencies and makes GitHub Pages behavior, privacy, and honest offline demonstrations harder to guarantee.

Proceed with approach 1, as requested by the user.

## Architecture

- React/Vite app shell owns the current hash route, EN/RU locale, boot state, navigation, and the shared spectrogram background.
- `src/boot/` implements first-visit timing and skip/reboot. `src/terminal/` owns input/history/completion, a declarative safe command registry, and display output. `src/filesystem/` resolves paths against an in-memory tree whose Markdown content comes from the same verified data used by portfolio pages.
- `src/data/` is the source of personal/project facts and translation keys. `src/i18n/` owns full EN/RU UI copy.
- `src/projects/{sysspectogram,pentagra,gavel,rustcraft}/` each owns a distinct local demonstration and a shared concise project header/return action.
- `src/wired/` owns a seven-stage puzzle state machine, input validation, localStorage progress, restart and secret ending.
- Existing Canvas sampling stays a separate renderer. Visibility and reduced-motion checks limit animation work; no pointer samples leave the browser.
- Vite outputs `dist/`; a GitHub Actions Pages workflow publishes the artifact with base `/bio/`. Hash routing keeps app views refresh-safe on GitHub Pages.

## Implementation calls

- The empty workspace has no Git metadata or remote. Work begins in a local initial branch named `wired/os`; no push or publication is part of this work.
- Use browser-native Canvas/SVG and Node's built-in test runner. Do not add a router, chart, 3D, terminal, or game dependency.
- Telemetry curves, risk visualization, incidents, graph objects, and voxel terrain are deterministic synthetic demo data. Each view labels that status in its visible UI.
- The terminal command set is simulated and limited to registered handlers. Unknown commands and invalid paths return local errors; no command reaches the host.
- Image demo cases and SysSpectogram screenshots may be copied from their own repositories with attribution/links. RustCraft gets a generated concept illustration because its repository has no committed screenshots.

## Acceptance

- First visit shows an explicitly virtual boot; skip opens the terminal. Returning visit skips the wait. `reboot` reruns it.
- The original blue Canvas field remains, reacts to pointer movement with a local boost and fade trail, and pauses when appropriate.
- All requested terminal commands/help paths work with history, Tab, Ctrl+L, Ctrl+C, paths, mobile input, and understandable errors.
- EN/RU covers navigation, boot, terminal, portfolio, every project app, and WIRED game.
- Every project demo is interactive, project-specific, local-only, and visibly marked as demonstration data where applicable.
- WIRED has seven sequential validated levels, persisted progress, restart, wrong-answer feedback, and a secret ending.
- `npm run build`, automated unit tests, app smoke checks, and desktop/mobile visual checks pass. Deployment instructions do not publish until the owner chooses to.
