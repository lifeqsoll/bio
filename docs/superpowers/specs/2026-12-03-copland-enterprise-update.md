# Copland OS Enterprise — Incremental Update

This update is additive to the existing desktop implementation. It supersedes earlier names and interaction requirements wherever they conflict. Preserve the working pale desktop, mechanical eye, network mesh, angular window frames, movable windows, language switch, mobile behavior, and project entry points.

## Identity and presentation

- Operating system: **Copland OS Enterprise**. NAVI is the virtual personal computer; Wired is the fictional network; `emosensei@wired` is the shell identity; `lifeqsoll` is the public developer identity.
- Centralize brand, host, version, prompt and application identifiers in `src/config/navi.js`.
- Remove Arch Linux and NAVI OS branding from system presentation. The boot text must clearly say it is a browser simulation, not an actual device boot.
- Keep the pale blue-gray desktop and rotating eye. Its labels expand graph branches from their own anchors. A leaf opens the selected application.
- Integrate the dock and running-app controls into the existing left rail. The rail expands over the desktop on hover/focus or explicit touch, supports pinning and auto-hide, and shows active/minimized applications. Do not add a bottom taskbar.
- The desktop opens with no terminal window. Terminal is opened from a dock, menu, project link or command.
- Keep application windows in the same angular Copland frame. Use lightweight, reduced-motion-aware opening, closing, minimizing and restoring transitions that originate at the selected eye label or dock icon.

## Boot and system log

- First visit presents a 5–8 second staged virtual startup: runtime/configuration, virtual filesystem, input/display/audio, application registry, simulated Wired link, then eye/desktop assembly.
- Each line carries relative time, virtual PID, channel and status. Logs describe only browser capabilities or actual local initialization. Never claim physical hardware checks or external network activity.
- Reuse one bounded local event log for boot, applications, window manager, VFS, media, settings and Wired game. Expose it to `/var/log` and System Monitor.
- Skip, replay/reboot, returning-visitor behavior and `prefers-reduced-motion` remain functional. Verbose boot reveals additional truthful checks. A module that fails should be reported and left unavailable without blocking the desktop.

## Shared browser-local VFS

- A single service owns `/`, built-in documents, project records, application shortcuts, virtual logs, and user-created files. Terminal, File Navigator, viewers, project apps and Wired game use this service.
- Normalize paths and prevent traversal above `/`. Built-in portfolio/system records are read-only. User changes are persisted in localStorage (with graceful memory-only fallback), versioned, observable by subscribers, and resettable.
- Browser virtual operations never execute host commands or read the real filesystem. A file picker may import a user-selected file only when the visitor explicitly selects it.
- Include useful factual home documents, project directories, `bin`, `etc`, `proc`, and `var/log`; do not seed empty filler files.
- File Navigator is a normal movable application window with history, parent/home, editable path and breadcrumbs, icon/list modes, search, sorting, hidden items, selection, context actions and file previews. CRUD is limited to user-owned nodes and destructive actions are confirmed.
- View text/Markdown, JSON, logs, selected images, app shortcuts and media references through appropriate local viewers.

## Terminal

- Use a terminal emulator rendering layer such as xterm.js with a project-owned command interpreter. Never use `eval`, the host shell, system tools, external scans or remote APIs.
- Support ANSI, Unicode, scrollback, selection/copy/paste, resize, tabs with independent session state, optional split panes, history, reverse search, completion, cursor editing, Ctrl+C, Ctrl+L, Ctrl+A/E, virtual paths, quoting, pipes and basic redirection.
- The prompt is `emosensei@wired:<cwd>$`. Keep the dark terminal interior within the light Copland window. Offer IBM Plex Mono and optional Fira Code/JetBrains Mono fallbacks.
- Implement the listed filesystem, shell, system, desktop, portfolio and Wired commands with meaningful output and realistic unsupported-argument errors. Every filesystem command reads/writes the shared VFS only. `open <path>` launches the shared viewer or shortcut target.

## System Monitor and windows

- Monitor reads window/session state, virtual PIDs, process durations, VFS summaries, shared logs, media/Wired state, browser-supported memory and measured animation frame timing.
- Clearly distinguish browser measurements, virtual state and simulated labels. Never invent CPU/RAM percentages.
- Processes can be focused/closed; storage can be inspected/reset; logs filter by channel/severity/time; communication channels derive from actual local application state.
- Window open/close/minimize/restore/maximize transitions preserve state, z-order and viewport bounds. Reduced motion uses a short fade.

## Existing project promises

- Preserve the SysSpectogram-only Canvas spectrogram, its cursor response and trail. Other screens do not mount it.
- Preserve project-specific, factual demos, the Wired story, localization, audio integration and `/bio/` GitHub Pages base. Audio remains unset until a valid configured source is supplied; do not claim media is playable while unset.
- All demonstrations run on prepared browser-local data and state their limits. No backend or mandatory keys.
- Do not publish or push without the user's confirmation.

## Shared application integration

Application identifiers, window state, event logs and VFS mutations each have one owner. The dock and System Monitor consume the window manager state; Terminal and File Navigator consume the same VFS and log service. Project links launch through that same window manager. Avoid parallel mock stores.
