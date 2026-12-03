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

The Vite build uses `base: "/bio/"` and outputs to `dist/`. `.github/workflows/deploy-pages.yml` is manual-only; pushing `wired/os` does not publish the site. GitHub only enables `workflow_dispatch` for workflows present on the default branch, so this branch's workflow must first be added to the default branch after the publishing change is approved.

To publish after reviewing the branch:

1. After approval, make the manual workflow available on the repository's default branch and set **Pages → Build and deployment → Source** to **GitHub Actions**.
2. Open **Actions → Deploy WIRED OS to GitHub Pages**, select branch `wired/os`, and run the workflow.
3. Wait for both the build and deploy jobs to finish. The site will be served at <https://lifeqsoll.github.io/bio/>.

The workflow runs `npm ci`, `npm test` and `npm run build` before publishing. It is triggered only with `workflow_dispatch`; no automatic deployment is configured for pushes. The current Pages site is not changed by this branch. Review the diff before merging anything into `main`.

## Кратко по-русски

Локальный запуск: `npm ci`, затем `npm run dev`; открыть <http://127.0.0.1:5173/bio/>. Проверки: `npm test`. Production-сборка: `npm run build`, результат появится в `dist/`.

Проектные приложения используют подготовленные демонстрационные данные. Терминал и файловая система работают только внутри браузера; системные команды хоста, реальные сетевые сканирования и inference моделей не запускаются. Музыкальный проигрыватель загружает официальный SoundCloud embed без автозапуска.

Публикация через GitHub Pages настроена только вручную. Перед запуском workflow нужно после отдельного согласования добавить его в ветку по умолчанию и выбрать `wired/os` в **Actions**. Обычный `git push` ничего не публикует; текущая опубликованная версия этим изменением не меняется.
