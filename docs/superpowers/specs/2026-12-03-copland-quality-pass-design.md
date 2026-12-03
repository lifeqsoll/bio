# Copland OS — Typography, Window Motion, and Local Shell Design

## Context

This is an incremental quality pass on the existing Copland OS Enterprise desktop on `wired/os`. The pale blue-gray desktop, mechanical eye, radial navigation, left rail, movable application windows, project applications, VFS, System Monitor, language switching, audio state, Wired game, and mobile composition remain the product foundation. This design fills the typography and window-motion gaps and replaces the current small hardcoded terminal command component with a local terminal emulator and a shared-state virtual shell.

The user selected **xterm.js with a browser-local shell**. The shell is a project-owned interpreter; xterm.js is only the terminal renderer/input surface. No command can access the host shell, visitor filesystem, arbitrary JavaScript, external tools, or arbitrary network destinations.

## Goals

- Make desktop text readable at the requested rendered CSS sizes and improve weight, contrast, angular labels, and line hierarchy without globally scaling the desktop.
- Preserve current mobile font scale, eye size, graph geometry, touch interactions, breakpoints, and window usability through explicit mobile overrides.
- Animate windows spatially from their actual launch origin and toward actual left-rail icons, preserving app state through minimize/restore and respecting reduced motion.
- Provide a useful Kitty-inspired terminal with tabs, shell editing, history, completion, ANSI output, scrollback, resize, and a modular local command registry.
- Make terminal, VFS, window manager, event log, System Monitor, media state, and project metadata reflect the same application state.
- Centralize profile/project facts so terminal output, project apps, and virtual documents cannot drift apart.
- Complete the requested project-specific interactive demos and the multi-level WIRED story using the shared app shell, verified facts, and browser-local data.
- Add automated coverage for parser/shell behavior and browser checks for visual and window interactions.

## Non-goals and truth constraints

- Do not redesign or restart the desktop, change its primary light palette, or reintroduce a default-open terminal.
- Do not claim full Bash, GNU, Linux, host hardware, or network compatibility. Unsupported options return explicit errors.
- Do not invent profile fields. Confirmed profile includes age 17, high-school student, Arch Linux, Python/Rust, Visual Studio Code, Kitty, Hyprland, Caelestia, and English/Russian. Institution and location remain omitted.
- Do not fabricate project features or run live scans/inference. Use the repository audit and source checkouts as the content source of truth. Project demos remain prepared, synthetic, and labeled.
- SysSpectogram browser telemetry is synthetic; its Python ML, optional Rust/eBPF agent and guard-core boundaries, optional model assets, Control Center and Fleet Center remain distinct as documented.
- PENTAGRA demo uses prepared local synthetic data only. Gavel shows prepared evidence and no browser inference. RustCraft distinguishes partial foundations from goals and labels the browser scene as a concept illustration.
- Preserve audio behavior as currently configured. No media URL is configured, so do not claim or imply playback until one is supplied.
- No publication, push, or replacement of the deployed site.

## Architecture

### 1. Typography and visual refinement

Add desktop-scoped CSS variables for interface, graph, profile, terminal, and clock sizes/weights. Use Rajdhani Medium/SemiBold for graphical labels, IBM Plex Mono for system data/logs, and Fira Code for the terminal; evaluate Barlow Condensed against Rajdhani in the actual desktop before choosing. Load only the selected font weights. Increase label containers, icons, hit areas, and graph stroke thickness together so labels remain physically attached to their existing anchors. Keep secondary markings intentionally smaller but legible.

At existing mobile breakpoints, explicitly restore the current type scale and preserve the current graph/app geometry. No transform/zoom-based scaling. Validate at desktop and narrow mobile widths for overflow and overlap.

### 2. Window lifecycle and spatial animation

Window manager actions carry transition metadata: launch origin (dock icon, graph leaf, or neutral fallback), destination dock icon, and an action generation token. `SystemRail` and graph launch controls expose DOM refs/data hooks so `WindowManager` can measure `getBoundingClientRect()` at the time of transition. `ApplicationWindow` owns a DOM ref and runs Web Animations API keyframes against the current window bounds.

- Open: transform/clip from launch point to the final rect, 250–400 ms, then reveal body content with a short stagger.
- Minimize: keep the window and its app subtree mounted; approximate the left-oriented Genie using a changing clip polygon plus scale/translation toward the measured icon bounds. Hide/mark minimized only when the animation finishes.
- Restore: reverse the transition from the dock icon to the stored window rect.
- Close: spatially collapse toward the icon or retained launch origin, then remove the window.
- Maximize/restore: animate between the saved rect and the current safe viewport rect.

An interrupted transition is cancelled before the next one starts. Geometry is remeasured on resize. If Web Animations or valid bounds are unavailable, use a short transform fallback; `prefers-reduced-motion` skips spatial motion and completes state changes immediately or with a brief opacity transition. App state and previous dimensions survive minimize/restore.

### 3. Central portfolio data

Add a profile module for confirmed public fields: nickname `emosensei`, GitHub `lifeqsoll`, age 17, high-school student, AI & ML Developer, Arch Linux, main languages Python and Rust, editor Visual Studio Code, terminal Kitty, Wayland compositor Hyprland, desktop shell Caelestia, spoken languages English and Russian, focus areas, achievements, current work, and contacts. Institution and location remain unset. `fastfetch`/`neofetch` must distinguish these owner-provided development-environment details from the virtual Copland OS/browser runtime; do not infer the visitor's host environment. Add one project registry containing purpose, current status, current work, implemented capabilities, architecture/components, technology, decisions, limitations, goals, documentation, releases, repositories, and existing demo links. For RustCraft, current work may describe the target of a full Minecraft 1.5.2 Rust port for Sony PSP, including gameplay parity, redstone, and virtually infinite procedural worlds, but those target features must remain separate from the repository's currently implemented foundations. PENTAGRA's current work may be described as a Go-based framework for authorized penetration testing, infrastructure intelligence, security assessment automation, and interactive knowledge graphs, with claims bounded by the checked source. Expose profile/project information through `whoami`, `about`, `fastfetch`, `neofetch`, Profile and DATA apps, and VFS documents. Keep factual values in shared records; provide localized EN/RU presentation strings for UI and shell output, and bilingual built-in documents. Remove duplicated project fact strings from application components as they are migrated.

Use the checked-in audit at `docs/repository-audit.md` and the recorded source revisions as the factual baseline. Keep claims that can change (status/releases) attributable to those checked revisions and avoid presenting the audit date as live status.

### 4. Terminal emulator and shell boundary

Create a terminal module with:

- xterm.js plus its fit addon as the character-cell renderer, with Fira Code and IBM Plex Mono fallback.
- Multiple terminal tabs; each tab owns cwd, environment, aliases, history, jobs, exit status, and editor state. Tabs share the same VFS, system log, virtual services, and window manager.
- A bounded parser/executor: quote-aware tokenization, command separators (`;`, `&&`, `||`), pipelines, redirection (`<`, `>`, `>>`), variable/home expansion, and glob matching. Limits apply to pipeline length, command count, output bytes, file size, recursion and virtual waits. `Ctrl+C` cancels a running virtual command/job; no infinite unbounded output.
- A command registry grouped by filesystem, text processing, shell utilities, system information, processes, services/logs, simulated network, packages, portfolio, and terminal apps. Each entry supplies usage, supported flags, examples, and an explicit compatibility note. Shared parsing helpers are used; unsupported flags are errors.
- Completion for commands, paths, and registered command arguments; history navigation and search; cursor editing; selection and clipboard; terminal resize; mobile keyboard/input handling.
- Interactive `nano`, a documented limited modal `vim`, `less`, virtual `htop`/`btop`, and keyboard-driven `ranger`. These use terminal state and share VFS/process/window services, rather than printing descriptions.

The shell imports only local application services. Filesystem commands call VFS APIs; process commands operate on registered virtual applications/jobs; service/log commands derive from shared registries; package data derives from `APP_REGISTRY` and project metadata; network commands return labeled simulated local state. `kill` on an app PID dispatches the same window-manager close action used by the GUI. Project commands without subcommands open the project window; info/architecture/features/demo/status/roadmap render the shared facts and prepared demo state.

The command compatibility document lists implemented commands, accepted flags, intentionally restricted features, and unsupported behavior. There is no `eval`, native process spawn, host filesystem access, raw `fetch`, real network discovery, or invocation of project CLI tools.

### 5. Project apps and WIRED story

The existing project app entry points will become distinct interactive apps under the same Copland window frame and data model:

- SysSpectogram keeps the existing Canvas spectrogram inside this app only. It renders cursor response and a decaying trail, synthetic CPU/RAM/network series, normal/anomalous prepared scenarios, a synthetic risk score, event timeline/incidents, and an accurate Python/Rust/guard-core/ONNX/Control Center/Fleet architecture view. Synthetic UI visualizations never claim project ML inference or host collection. Keep the official demo link.
- PENTAGRA uses fixed local synthetic assets, services, findings, evidence, reports and audit history. It provides a navigable infrastructure graph and keyboard interaction; there are no external target fields, tool execution, or scanning actions.
- Gavel AI lets the visitor select multiple local sample images and inspect pre-authored evidence records for global OpenCLIP, anatomy, artifact, geometry, and physics/light layers. Every result is labeled prepared; there is no browser inference or authenticity verdict.
- RustCraft-PSP shows an interactive deterministic browser voxel concept scene with camera controls and chunk boundaries. It explains PSP constraints, current code foundations, roadmap goals and available repository screenshots; it states that the scene is not a PSP build or Minecraft-compatible world.
- WIRED is a sequential 5–7-stage story with original connected narrative, binary/ASCII/HEX and simple cipher/logic challenges, animated text, wrong/right responses, local progress, restart, a secret ending, clues in hidden VFS files, and optional Easter-egg fragments discovered in project apps. Unlocks update the same VFS seen by File Navigator. Normal portfolio navigation remains available without game progress.

All apps use shared project records for descriptions/status/architecture, local prepared data for their demos, EN/RU strings, and the normal window manager for open/focus/minimize/close. The Wired story persists only its own local progress and unlocked-file state. No app demo reaches a backend or generates fabricated live inference/audit/host results.

### 6. Virtual filesystem and metadata

Extend the existing VFS with virtual metadata and safe operations needed by the shell: permissions/ownership metadata for `chmod`/`chown`, links/readlink/realpath, copy/move/remove semantics, glob/find traversal, and generated `/etc`, `/proc`, `/var/log` views where appropriate. Built-in profile/project documents remain read-only; user files remain browser-local and persisted through the existing storage adapter. VFS notifications keep File Navigator, viewers, editors, usage reports and terminal output synchronized. Permission checks affect virtual commands only.

Seed project README, architecture, features, technology, roadmap, links, and launch documents only when content is useful and supported. Terminal `cat` and File Navigator preview read the same VFS node. `nano`/`vim` save through VFS so open viewers and navigator refresh.

### 7. Shared profile, project commands, processes and services

`whoami` defaults to a formatted ANSI profile with emblem, aligned fields, development environment, spoken languages, achievements, current work, active projects and contacts; `whoami --short` returns `emosensei`. Optional personal facts are omitted when unset. `about`, `skills`, `research`, `achievements`, `contact`, `fastfetch` and `neofetch` render substantive shared data. `fastfetch`/`neofetch` visibly separate the owner-provided Arch Linux / Hyprland / Caelestia development environment from Copland OS Enterprise, which is a browser simulation. Project app summaries, Profile/DATA apps, commands, launcher summaries, and VFS project files all consume the same project records.

System commands label virtual Copland properties separately from browser-provided measurements. For example, uptime is this virtual session's elapsed time; memory is reported only if the browser exposes a supported JavaScript heap measurement and is never described as total physical RAM; local date uses the browser-provided clock; simulated network values are labeled. Never infer or transmit extra host details.

The virtual process/service registries derive app entries from open/minimized windows and shell sessions, and expose browser performance fields only when the browser supports them. System Monitor and terminal read the same process snapshot and event log. `systemctl`, `service`, `journalctl`, `dmesg`, `ps`, `kill`, jobs and related commands are restricted to those registries. `reboot` calls the existing virtual boot/reset path; `shutdown` exits the virtual session or reports the supported simulated action, without affecting the visitor's device.

### 8. Tests and acceptance

Automated tests cover parser quoting and operators, command dispatch and exit codes, pipe/redirection behavior, bounded execution, path/glob operations, virtual permission enforcement, links, file operations, editor save parity, command completion, history/session isolation, process/window synchronization, service/log parity, package registry parity, and profile/project fact consistency. Project-app tests check stable local datasets, synthetic-result labels, project architecture/status consistency, Gavel evidence layer behavior, and RustCraft camera/chunk bounds. WIRED tests check sequential unlocks, wrong answers, restart, clue/VFS visibility synchronization, persistence, and secret ending.

Build and browser verification cover desktop readability and hierarchy, mobile scale and overflow, graph/dock launch origins, open/minimize/restore/maximize/close transitions, state retention, reduced motion, terminal typing/history/completion/ANSI/scrollback/resize, representative commands from each command family, VFS parity with File Navigator, and console/network behavior. Existing desktop, project, audio, and Wired interactions are regression-checked. No real audio source is present, so the configured/unconfigured media state itself is verified without claiming playback.

## Delivery boundary

Work stays on local `wired/os`. First produce an implementation plan after this design is accepted. Implement in test-first increments, run the requested automated and browser checks, and update startup/deployment documentation. A production build may be generated locally; do not push or publish.
