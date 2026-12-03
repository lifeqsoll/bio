# Copland Application Window Motion Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give Copland windows origin-aware spatial open, minimize, restore, close, and maximize transitions while preserving application state.

**Architecture:** Capture launch and dock anchor rectangles at interaction time, keep the window manager as the sole lifecycle owner, and animate actual window nodes with the Web Animations API. Use a pure geometry/keyframe module for unit tests, then verify layout-dependent behavior in the browser.

**Tech Stack:** React, Web Animations API, CSS clip-path/transforms, Node `node:test`, CUA browser verification.

**Spec:** `docs/superpowers/specs/2026-12-03-copland-quality-pass-design.md`

## Global Constraints

- Preserve existing window sizes, move/resize behavior, z-order, routes, and application state.
- Launch origins come from the clicked radial leaf or dock icon. Route-restored windows use a centered fallback.
- Minimize motion is left-oriented toward the actual corresponding rail icon; restore reverses from that icon.
- Transitions last 250–400 ms with a technical easing curve; do not replace spatial movement with opacity-only animation.
- Keep application subtrees mounted during minimize and preserve the stored rectangle.
- Honor `prefers-reduced-motion`; remeasure bounds after resize and cancel interrupted animations safely.
- Do not alter the desktop composition or create a bottom taskbar.

## Review Focus

- Rapid minimize/restore/close must not commit stale async state — tested with animation-token tests and browser interaction.
- Resizing during an animation must not leave the window off-screen — tested by rect clamping and browser resize.
- Unpinned/running apps still need a measured minimize destination — tested with rail anchor mapping.
- Reduced motion must complete state changes without awaiting a long animation — tested in pure helper and browser preference mode.
- Mobile windows use their real fixed viewport bounds without overlapping the reveal strip — checked in mobile browser verification.

---

### Task 1: Add pure transition geometry and keyframe descriptions

**Files:**
- Create: `src/windows/windowMotion.js`
- Test: `tests/window-motion.test.js`

**Interfaces:**
- Produces: `getWindowMotion({ kind, fromRect, toRect, reducedMotion = false })` returning `{ keyframes, timing }` with `kind` in `open|minimize|restore|close|maximize`.
- Produces: `rectToViewport(rect, viewportRect)` and `getWindowMotionDuration(reducedMotion)` for deterministic geometry and timing.

- [ ] **Step 1: Write failing tests** for origin/target translation and scale, left-dock clip narrowing, reversed restore geometry, maximize endpoint, 250–400 ms duration, and reduced-motion timing.
- [ ] **Step 2: Run `node --test tests/window-motion.test.js` and confirm failure.**
- [ ] **Step 3: Implement pure finite-number geometry and WAAPI keyframes in `src/windows/windowMotion.js`.** Use translation/scale plus an interpolated polygon clip to approximate the left-oriented Genie; retain the angular Copland frame and avoid blur/glass effects.
- [ ] **Step 4: Run `node --test tests/window-motion.test.js` and confirm PASS.**

### Task 2: Capture launch and destination bounds

**Files:**
- Modify: `src/desktop/NaviDesktop.jsx`
- Modify: `src/desktop/RadialNavigation.jsx`
- Modify: `src/desktop/SystemRail.jsx`
- Modify: `src/windows/WindowManager.jsx`
- Test: `tests/window-origin.test.js`

**Interfaces:**
- Consumes: `getWindowMotion` helpers from Task 1.
- Produces: `open(appId, { payload, originRect })`; rail buttons expose `data-rail-app` and a ref callback; each window's stored `launchOrigin` is a plain rectangle or `null`.

- [ ] **Step 1: Write failing origin tests** for app-id-to-rail-anchor lookup and missing-origin fallback.
- [ ] **Step 2: Run `node --test tests/window-origin.test.js` and confirm failure.**
- [ ] **Step 3: Capture the radial leaf's `getBoundingClientRect()` before collapse and pass its values through `NaviDesktop.open`.** Preserve the delayed network-connect visual while carrying origin geometry through the delay.
- [ ] **Step 4: Capture the clicked dock button rect before opening/focusing; register pinned and running-app buttons by app/window id.**
- [ ] **Step 5: Store launch origin in new window state and make route-restored windows use `null`.**
- [ ] **Step 6: Run origin tests and existing `tests/window-state.test.js`; confirm PASS.**

### Task 3: Animate the window manager lifecycle without unmounting apps

**Files:**
- Modify: `src/windows/WindowManager.jsx`
- Modify: `src/windows/ApplicationWindow.jsx`
- Modify: `src/windows/windowState.js`
- Modify: `src/styles/apps.css`
- Test: `tests/window-state.test.js`

**Interfaces:**
- Consumes: `getWindowMotion`, launch origins, destination rail refs.
- Produces: ref registration for each window and one `transitionWindow(action)` path for minimize, restore, close, maximize, and maximize restore.

- [ ] **Step 1: Extend reducer tests** to assert window rect and app payload survive minimize/restore and maximize toggles restore the exact prior rect.
- [ ] **Step 2: Run `node --test tests/window-state.test.js` and confirm new cases fail if existing behavior loses state.**
- [ ] **Step 3: Keep minimized windows mounted and make them non-interactive/hidden with visibility, inertness, and pointer-event state rather than `display:none`; keep app subtree mounted.**
- [ ] **Step 4: Implement cancellable WAAPI transitions.** Capture current source/target rects, cancel previous animation for that window, use a monotonically increasing token to reject stale completions, then dispatch lifecycle state only at the appropriate animation boundary.
- [ ] **Step 5: Add open, maximize, close, minimize, and reverse restore keyframes.** Use a short transform fallback if WAAPI or rects are unavailable. Reduced-motion path performs the same reducer action without spatial delay.
- [ ] **Step 6: Run window state and motion tests; run `npm run build`; confirm PASS.**

### Task 4: Verify lifecycle motion in desktop and mobile browsers

**Files:**
- Modify if needed: `src/styles/apps.css`, `src/windows/WindowManager.jsx`, `src/windows/ApplicationWindow.jsx`
- Test: `tests/window-state.test.js`

- [ ] **Step 1: Open a project from a radial leaf and verify expansion begins at that leaf; open another app from the dock and verify its dock origin.**
- [ ] **Step 2: Minimize each window and verify it compresses toward its own left-rail icon; restore and verify it emerges from that icon with its previous dimensions and app state.**
- [ ] **Step 3: Verify close and maximize/restore transitions, including interruption by rapid repeated clicks.**
- [ ] **Step 4: Capture desktop screenshots of open/minimize/restore and mobile screenshots at 390×844; record a short motion preview if the browser tooling supports it.**
- [ ] **Step 5: Repeat at 390×844 and with reduced motion enabled; verify no overflow, invisible-but-focused window, or stuck transition.**
- [ ] **Step 6: Run `npm test` and `npm run build`; record any platform limitations without claiming untested behavior.**
