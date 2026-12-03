# Copland OS Enterprise — Personal Interface

An interactive portfolio presented as a browser desktop inspired by the Copland/NAVI visual direction. The desktop, Kitty-inspired terminal, applications, file navigator and WIRED story all run client-side.

## Run locally

Requirements: Node.js 22.12 or newer and npm.

```sh
npm ci
npm run dev
```

Open <http://127.0.0.1:5173/bio/>. Vite serves the project with the same `/bio/` base path used by GitHub Pages.

Useful commands:

```sh
npm test          # node:test suite
npm run build     # production files in dist/
npm run preview   # serve the production build locally
```

## What is included

- Responsive Copland desktop with radial navigation, a left application dock, draggable windows and shared SVG icons.
- Browser-only Kitty-inspired shell with ANSI output, shell history, tabs, virtual filesystem, profile commands and local interactive utilities.
- Startup, screensaver, lock, virtual shutdown and restart states. System sounds are synthesized locally; browser autoplay rules still apply.
- One shared bilingual profile and project registry used by the profile views, terminal and virtual documents.
- Four project applications with their own interactions. Telemetry, security workspace objects and image-analysis evidence are prepared examples; RustCraft's browser scene is a concept illustration. These are labeled in the interfaces and do not run host tools or real scans/inference.
- WIRED story progress and user-created virtual files are stored in browser local storage.
- SoundCloud's official embedded player provides Bôa's “Duvet”. Playback requires an explicit user action and depends on SoundCloud being reachable. The adjacent CAVA-style bars are decorative and do not analyze audio.

The site does not run commands on the visitor's computer or transmit terminal input or pointer movement. The optional SoundCloud player loads its third-party embed in the visitor's browser.

## Project structure

- `src/data/profile.js` — confirmed personal details and localization labels.
- `src/data/projects.js` — project descriptions, implementation status and references.
- `src/desktop/`, `src/windows/`, `src/components/icons/` — desktop, window manager and icon system.
- `src/terminal/`, `src/filesystem/` — terminal engine and browser virtual filesystem.
- `src/projects/` — independent project demonstrations.
- `src/system/`, `src/audio/`, `src/wired/` — lifecycle, local system sounds, music embed and story state.
- `docs/repository-audit.md` — source-based audit notes for the four project repositories.

## GitHub Pages

The Vite build uses `base: "/bio/"` and outputs to `dist/`. GitHub Pages uses the GitHub Actions publishing source. `.github/workflows/deploy-pages.yml` builds and deploys `dist/` when commits are pushed to `wired/os`; pushes to `main` do not publish this site. The workflow also supports manual dispatch after its first successful run.

To publish an update, push it to `wired/os` and check **Actions → Deploy WIRED OS to GitHub Pages**. The workflow runs `npm ci`, `npm test` and `npm run build` before deploying the artifact.

The published URL is <https://lifeqsoll.github.io/bio/>. The repository's default branch remains `main`; its source files are not used for Pages publishing. To return Pages to the old source, change **Settings → Pages → Build and deployment → Source** back to branch `main` and `/docs`.

## Кратко по-русски

Локальный запуск: `npm ci`, затем `npm run dev`; открыть <http://127.0.0.1:5173/bio/>. Проверки: `npm test`. Production-сборка: `npm run build`, результат появится в `dist/`.

Проектные приложения используют подготовленные демонстрационные данные. Терминал и файловая система работают только внутри браузера; системные команды хоста, реальные сетевые сканирования и inference моделей не запускаются. Музыкальный проигрыватель загружает официальный SoundCloud embed без автозапуска.

GitHub Pages публикует сборку из `wired/os`: push в эту ветку запускает проверку, production-сборку и деплой. Push в `main` публикацию не запускает; ветка по умолчанию остаётся `main`.
