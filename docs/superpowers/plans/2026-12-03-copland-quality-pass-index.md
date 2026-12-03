# Copland OS Quality Pass — Plan Index

The approved design is implemented as four sequential plans. They share profile/project data, the existing VFS/window manager, and the current desktop layout; they are not separate app redesigns.

**Status:** All four plans and the final immersion/terminal typography updates are implemented. The complete regression/build and desktop/mobile browser pass are recorded in `2026-12-03-wired-os-implementation.md`.

1. [Profile, project content, and desktop typography](2026-12-03-copland-profile-typography-plan.md)
2. [Spatial application-window motion](2026-12-03-copland-window-motion-plan.md)
3. [Project applications and WIRED story](2026-12-03-copland-project-apps-game-plan.md)
4. [xterm.js and the browser-local shell](2026-12-03-copland-terminal-shell-plan.md)

## Execution order

- Complete profile and project data first; terminal output and VFS documents consume those shared records.
- Complete launch-origin and window lifecycle behavior second; shell project commands and process utilities use the same window manager.
- Complete each distinct prepared project app and the WIRED story third; these consume the factual registry and shared VFS.
- Complete VFS shell operations, parser/runtime, command groups, interactive apps, and xterm integration fourth.
- Run the combined regression and desktop/mobile browser pass after all four plans, including System Monitor process/log parity, existing media controls/configured-source state, WIRED persistence, no fresh console errors, and screenshot capture.

## Shared constraints

- Work only in `/home/emosensei/Documents/wiredos` on `wired/os`; preserve existing user changes. The user later explicitly requested a push to this branch; publication remains prohibited.
- Keep React/Vite, `base: /bio/`, existing hash routes, the eye, graph, left rail, apps, audio state, and WIRED game.
- Keep the default desktop free of an open terminal window.
- Preserve the current mobile scale, breakpoints, eye size, graph arrangement, touch behavior, and no-horizontal-overflow requirement.
- Use shared local state and the checked facts in `docs/repository-audit.md`; do not claim live host metrics, scans, inference, unconfigured audio, or unfinished project goals as implemented.
- Run `npm test` and `npm run build` after the complete work, then browser-check desktop, mobile, and reduced motion. Do not publish.
