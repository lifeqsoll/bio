# NAVI OS — WIRED Personal Interface Design

## Intent

Create a browser-based personal computer interface inspired by the supplied NAVI/Copland OS reference: a cold, pale LCD desktop with a mechanical eye, radial controls, thin network geometry, and functional movable application windows. The portfolio remains readable and professional inside the environment. The user requested a visual preview of the desktop before substantial work on all project demonstrations; implementation pauses after that preview for visual feedback.

## Product identity

- Display name: `NAVI OS`
- Hostname: `wired`
- Username: `emosensei`
- Public identity: `lifeqsoll`
- Prompt: `emosensei@wired:~$`
- Store identity values in one central config module.

## Goals

- Preserve React/Vite, GitHub Pages `/bio/`, EN/RU, the original three font families, safe virtual terminal, virtual filesystem, four honest project demos, WIRED story, and no backend.
- Make the full viewport a light, quiet NAVI desktop, not a scrolling portfolio and not a full-screen terminal.
- Draw a recognizable mechanical circular eye from layered SVG parts. Animate rings independently and support radial navigation with connected technical lines.
- Implement a local window manager: open several apps, drag, resize, focus, minimize/restore, maximize/restore, close, and mobile full-screen behavior.
- Build and show the desktop preview first. After the user evaluates that visible preview, continue the remaining modules.
- Keep input and cursor motion local. Synthetic system values and project data are visibly identified as virtual/demo state.

## Visual direction

- Use the attached image as the main composition reference: cold near-white/blue-gray surface, dark precise eye, chamfered labels, fine connection paths, left vertical rail, compact identity block, small top indicators and a sparse network mesh.
- Starting colors: background `#DFE9EB`, cool white `#F0F4F3`, muted blue `#8EAEBF`, steel `#547A91`, dark `#19303C`, text `#253239`, eye `#080D10`, technical line `#71868E`.
- Use thin/condensed labels and monospaced system data. Retain IBM Plex Mono, Manrope, Unbounded where appropriate; no large marketing hero, green hacker style, SaaS cards, glass, excessive glow, neon, purple gradients, or rounded pill buttons.
- Construct all important elements from React, CSS, SVG and Canvas; do not use the supplied image as a background or copy image pixels into an asset.
- The global desktop uses a subdued SVG/Canvas network mesh. The original pointer-reactive spectrogram is not global; it is mounted only inside SysSpectogram.

## Desktop and navigation

- Fixed left rail: NAVI emblem, vertical `NAVI OS` label, session marker, small controls.
- Upper-left identity panel: live public GitHub avatar URL with fallback, EMOSENSEI / LIFEQSOLL, AI / ML Developer, virtual connection and session status. Click opens Profile.
- Upper system strip: small virtual status indicators; simulated values are labeled as such.
- Upper right: browser-local date/time, elapsed session uptime, interface status and language.
- Mechanical eye is the visual center. Independent outer ticks, segmented rings, inner tracks/iris and pupil move at low speed; cursor subtly steers pupil. Radial labels: MENU, DATA, MAIL, NETWORK CONNECT, TERMINAL. Clicking opens an app window after a short signal-line animation.
- Bottom strip: compact system bar and integrated media player. Player source is a configurable value, unset by default. If unset, the player honestly reports unavailable media; if configured later, native audio provides play/pause/seek/volume/mute/loop. Music starts only after the user presses play, survives app-window changes, and volume/mute persist locally. Do not download or redistribute Duvet or any other copyrighted track.
- Applications: Menu, Profile, Data, Mail, Network, Settings, Terminal, SysSpectogram, PENTAGRA, Gavel AI, RustCraft-PSP, WIRED.
- Windows open concurrently, keep component state while minimized, have title-bar drag, pointer resizing, focus ordering, minimize/restore, maximize/restore, close, and a launcher/taskbar. Small screens use a fullscreen/stacked app sheet.
- Network app graph supports local node selection, dragging, pan/zoom and reset. No graph service or network scan is called.

## Boot and settings

- First visit: brief dark virtual Arch-style messages, then an animated light NAVI assembly (scan line, pupil, rings, connection paths, labels, identity, mesh, bottom player). Keep total onboarding about 4–7 seconds, with skip; returning visit opens the desktop immediately. `reboot` replays the sequence. Reduced motion collapses the assembly to a short static transition.
- Settings: EN/RU, volume, mute, optional SFX, reduced motion, scanline intensity, boot toggle/replay, desktop layout reset, and game progress reset. Persist only user choices locally. Never auto-switch to dark based on OS theme.

## Applications and factual constraints

- Profile/Data/Mail/Network expose verified public facts, interests, achievements, project links, and graph relationships.
- Terminal is a dark app inside a light NAVI frame, with the previous requested command registry, argument parsing, history, completion, VFS, Ctrl+L/C, and no host command execution.
- SysSpectogram owns the original blue Canvas spectrogram and cursor trail, synthetic monitoring scenario, architecture, and official live-demo link. Project README/source describes Python as the canonical CSV/host-ML path; Rust agent provides optional integrity/eBPF and bounded shadow telemetry; guard-core handles Rust rule/risk work; Control Center is Tauri/Svelte; Fleet uses SSH/device token; ONNX is optional with a metrics/rules fallback when artifacts are absent.
- PENTAGRA is an active Go workspace with CLI, Bubble Tea TUI, scoped orchestration, SQLite persistence/checkpoints, embedded Sigma.js/Graphology dashboard and research notes. Its new browser demo uses prepared local data only and never executes real scan behavior.
- Gavel AI is a Python/Gradio prototype with frozen OpenCLIP learned signal, anatomy/artifact/geometry layers, a non-voting light/physics cue, Fusion A and EvidenceProtocol. Prepared browser cases are not new inference and are signals for manual review, not proof.
- RustCraft-PSP is a Rust 1.5.2 port project in bootstrap/platform qualification with partial synthetic chunk-backed scene/player work; it is not complete gameplay or a generated Minecraft world. The audited repository has no committed screenshots; browser scene remains a concept illustration.
- WIRED retains an original sequential seven-level puzzle narrative, safe local hints, progress storage, restart and secret ending.
- QuickDesk was inspected as requested; the accessible checkout contains only a short README and no graph implementation or usable visual reference code. Implement the specified graph interaction directly without copying.

## Approaches

1. **Chosen: React/Vite SVG-first desktop.** Build eye and precision lines with SVG, a small local network mesh, and a reducer-based window manager. This matches the supplied reference, preserves the current runtime, and avoids heavyweight 3D/graph dependencies.
2. **Keep a static portfolio and add one terminal panel.** This would conflict with the user's final instruction that the graphical environment is the primary interface.
3. **Use a full 3D scene or embedded desktop framework.** This adds weight and makes responsive, accessible, static-hosted windows harder without improving this 2D reference.

Proceed with approach 1, as specified by the user.

## Technical architecture

- `src/config/navi.js`: all system identity and configurable media source.
- `src/desktop/`: desktop shell, eye, rail, status, radial controls, network backdrop.
- `src/windows/`: reducer/window manager, frame, taskbar and app registry.
- `src/audio/`: global audio provider and media player that remains mounted across windows.
- `src/applications/{profile,data,mail,network,settings,terminal}/`: first-party apps. `src/projects/*` holds the four project applications.
- `src/boot/`: two-stage virtual boot and persisted first-visit state.
- `src/filesystem/`, `src/terminal/`, `src/wired/`, `src/i18n/`, `src/data/`: local command/files/story/content systems.
- `src/projects/sysspectogram/` is the sole route that mounts `Spectrogram`; its effects are cleaned up on window close.
- Use Node `node:test` for pure state and data modules, then browser tests for interaction and visual layout.
- GitHub Pages build remains `/bio/`, output `dist/`, and deploy workflow is manual only. No publication is part of the work.

## Review checkpoint and acceptance

First deliver a functioning preview with the light desktop composition, mechanical eye, interactive radial labels, responsive network mesh, real identity panel, live clock/status, draggable/resizable multi-window manager, basic app launcher, and bottom media player with the truthful no-source state. Preview controls must work; no dead decorative controls. Include terminal/profile/network/settings windows in a usable baseline.

After the preview is shown and the user evaluates it, continue full localization, VFS/command behavior, all project-specific demos, WIRED, and final production documentation/verification.

Final acceptance: project apps remain truthful/local, original spectrogram runs only in SysSpectogram, no real scanning or inference is fabricated, all terminal/game requirements work, mobile and keyboard are usable, reduced-motion and hidden-tab behavior are correct, and production builds at `/bio/`.
