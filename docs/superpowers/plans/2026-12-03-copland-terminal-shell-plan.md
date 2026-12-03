# Copland xterm.js and Browser-local Shell Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the hardcoded terminal demo with a readable xterm.js terminal and a substantial, bounded shell that shares Copland's VFS, window manager, logs, profile, and project data.

**Architecture:** xterm.js renders terminal cells and keyboard/selection/scrollback behavior; a project-owned parser, runtime, and grouped command registry execute against injected browser-local services. Each terminal tab has its own shell session while tabs share VFS and desktop services. Command output, help, and errors localize to the selected Copland EN/RU language; user documents expose bilingual content.

**Tech Stack:** React 19, `@xterm/xterm`, `@xterm/addon-fit`, `@xterm/addon-web-links`, JavaScript modules, Node `node:test`, existing VFS/window manager/event log, CUA browser verification.

**Spec:** `docs/superpowers/specs/2026-12-03-copland-quality-pass-design.md`

## Global Constraints

- Install and import xterm from `@xterm/xterm`, and fit support from `@xterm/addon-fit`; use `Terminal.loadAddon(fitAddon)` and call `fitAddon.fit()` after the terminal element has dimensions. See the [official xterm.js addon guide](https://xtermjs.org/docs/guides/using-addons/).
- The shell is browser-local only. No `eval`, native process execution, host filesystem, real process access, arbitrary network discovery, or running project CLIs/tools.
- Preserve command safety bounds: maximum 64 commands per input, pipeline depth 16, output 256 KiB per execution, file write 2 MiB (existing VFS limit), find/tree depth 16, `yes` output 100 lines per run, and virtual timed operations cancellable by Ctrl+C.
- Pipelines pass text; redirection and every file command use the shared VFS. Built-in files are read-only; user files persist through the existing storage layer.
- All claims read `PROFILE`, `PROJECTS`, `APP_REGISTRY`, window state, event log, media state, and VFS rather than creating disconnected copies.
- `fastfetch`/`neofetch` show the configured owner environment and clearly label the virtual Copland/browser system separately.
- Profile/project prose, shell help, errors, and common output support both English and Russian; use the desktop-selected language as the session default and honor a session `LANG` override.
- Keep terminal hidden on initial desktop; launching it opens the normal Copland window.
- Do not claim full Bash/GNU/Linux compatibility. Every command's supported options and limits appear in `docs/terminal-compatibility.md` and `man` output.

## Review Focus

- Quotes/operators must not let input escape the local parser — tested in `shellParser.test.js`.
- Symlinks, path traversal, and permission failures must stay inside VFS semantics — tested in `vfsLinksPermissions.test.js`.
- `&&`, `||`, pipelines and redirection must preserve exit codes/data order — tested in `shellRuntime.test.js`.
- Bounded output/jobs must stop on Ctrl+C without freezing the desktop — tested in `shellBounds.test.js` and browser checks.
- Virtual `kill`, service control and reboot must affect only registered Copland state — tested in `shellDesktopIntegration.test.js`.

---

### Task 1: Extend VFS with links and virtual metadata

**Files:**
- Modify: `src/filesystem/vfs.js`
- Modify: `src/filesystem/seed.js`
- Test: `tests/vfsLinksPermissions.test.js`

**Interfaces:**
- Produces: `vfs.symlink(target, path, cwd)`, `vfs.readlink(path, cwd)`, `vfs.realpath(path, cwd)`, `vfs.chmod(path, mode, cwd)`, `vfs.chown(path, owner, cwd)`, and permission-aware `vfs.stat(path, cwd)`.
- Produces: `vfs.access(path, { read, write, execute }, cwd, user)` for virtual shell permission checks.
- User-created symbolic links resolve only inside `/`; detect loops and stop after 32 hops. Virtual ownership defaults to `emosensei:users`; built-in nodes remain read-only. `ln -s` is supported; hard links are explicitly unsupported.

- [ ] **Step 1: Write failing tests** for relative/absolute links, broken links, loops, root traversal prevention, chmod octal/symbolic modes, chown virtual owner, persistence reload, and read-only built-in rejection.
- [ ] **Step 2: Run `node --test tests/vfsLinksPermissions.test.js` and confirm failure.**
- [ ] **Step 3: Add schema migration from stored VFS v1 entries to metadata-bearing v2 nodes without dropping user files.**
- [ ] **Step 4: Implement the new VFS methods and link-aware resolution in `src/filesystem/vfs.js`; keep writes within user-owned directories and publish existing VFS change events.**
- [ ] **Step 5: Run link/permission tests and `node --test tests/vfs.test.js`; confirm PASS.**

### Task 2: Define shell syntax and tokenizer

**Files:**
- Create: `src/terminal/shell/parser.js`
- Test: `tests/shellParser.test.js`

**Interfaces:**
- Produces: `parseShell(input, { env, cwd, aliases }) -> { chains, error }`.
- AST shape: command nodes hold `argv`, per-token quote/glob metadata, optional `stdinPath`, optional `stdoutPath`, `append`, and chain/pipeline operators. Expand `~`, `$NAME`, `${NAME}`, and only unquoted shell globs after quote-aware tokenization; a quoted `"*.md"` remains available as a literal pattern for `find -name`.

- [ ] **Step 1: Write failing cases** for single/double quotes, escaped spaces, semicolon, `&&`, `||`, `|`, `<`, `>`, `>>`, home/env expansion, quoted and unquoted glob tokens, and malformed/unclosed syntax.
- [ ] **Step 2: Run `node --test tests/shellParser.test.js` and confirm failure.**
- [ ] **Step 3: Implement a bounded tokenizer/parser without `eval` or regular-expression-based splitting of quoted operators.** Reject unsupported command substitution, backticks, subshells, and malformed syntax with a clear parse error.
- [ ] **Step 4: Run parser tests and confirm PASS.**

### Task 3: Implement shell session and bounded executor

**Files:**
- Create: `src/terminal/shell/session.js`
- Create: `src/terminal/shell/runtime.js`
- Test: `tests/shellRuntime.test.js`
- Test: `tests/shellBounds.test.js`

**Interfaces:**
- Produces: `createShellSession({ id, cwd, env, locale, terminalSize })` with defaults for `HOME`, `PWD`, `USER`, `SHELL`, `PATH`, `TERM`, `LANG`, plus `aliases`, `history`, `jobs`, `lastExitCode`, `locale`, and `terminalSize`.
- Produces: `createShell({ registry, services, limits }).execute(input, session, signal) -> Promise<{ stdout, stderr, exitCode }>` and `.complete(line, cursor, session) -> completion[]`.
- Command contract: `{ name, group, usage, help, flags, run({ args, stdin, session, services, signal }) -> { stdout, stderr, exitCode } }`.

- [ ] **Step 1: Write failing runtime tests** for pipeline order, stdin/stdout flow, redirection writes, append, exit-code short-circuiting for `&&`/`||`, semicolon execution, and per-command errors.
- [ ] **Step 2: Run runtime tests and confirm failure.**
- [ ] **Step 3: Implement session construction and in-memory command registry dispatch.** Keep every session independent except the injected shared services.
- [ ] **Step 3a: Add shared EN/RU shell message helpers and resolve output locale from the desktop language, overridden by `LANG=en`, `en_US.UTF-8`, `ru`, or `ru_RU.UTF-8`; unknown values keep the desktop language.** Use these helpers for help and errors rather than duplicating message strings.
- [ ] **Step 4: Implement input redirection, pipes, output redirection, chaining and the fixed bounds from Global Constraints.**
- [ ] **Step 5: Add abort-aware execution, virtual jobs, bounded `sleep`/`watch`/`journalctl -f`, and cancellation tests for Ctrl+C.**
- [ ] **Step 6: Implement command/path/argument completion and test directories, filenames, project IDs and command names.**
- [ ] **Step 7: Run runtime and bounds tests; confirm PASS.**

### Task 4: Implement filesystem and text-processing command groups

**Files:**
- Create: `src/terminal/shell/commands/filesystem.js`
- Create: `src/terminal/shell/commands/text.js`
- Test: `tests/shellFilesystemCommands.test.js`
- Test: `tests/shellTextCommands.test.js`

**Interfaces:**
- Consumes: shell command contract, `vfs`, VFS glob/path helpers.
- Registers: `ls cd pwd tree touch mkdir rmdir cp mv rm ln readlink realpath basename dirname stat file find locate du df chmod chown` and `cat tac head tail less more grep wc sort uniq cut paste tr sed awk diff cmp tee echo printf strings xxd hexdump base64 sha256sum md5sum`.

- [ ] **Step 1: Write failing command tests** for flags/arguments, relative paths, errors, permission enforcement, `find -name`, `grep -in`, and `tree -L 3`.
- [ ] **Step 2: Run both command test files and confirm failure.**
- [ ] **Step 3: Implement filesystem commands through VFS methods only.** Match common options used in the spec (`ls -lah`, `tree -L`, `find -name`, basic `du`/`df` summaries); unsupported switches return usage errors.
- [ ] **Step 4: Implement text commands over supplied stdin or VFS file content.** `sed` supports line selection, `d`, `p`, and `s/old/new/[g]`; `awk` supports field separator, `NR`, `NF`, and only `$0`/`$N` print expressions. Document these restrictions.
- [ ] **Step 5: Implement UTF-8 base64, xxd/hexdump, Web Crypto SHA-256, and a local MD5 implementation with published test vectors.**
- [ ] **Step 6: Run filesystem/text tests, `tests/vfs.test.js`, and `tests/vfsLinksPermissions.test.js`; confirm PASS.**

### Task 5: Implement shell, information, profile, project, and package commands

**Files:**
- Create: `src/terminal/shell/commands/shell.js`
- Create: `src/terminal/shell/commands/information.js`
- Create: `src/terminal/shell/commands/portfolio.js`
- Create: `src/terminal/shell/commands/packages.js`
- Test: `tests/shellUtilityCommands.test.js`
- Test: `tests/shellPortfolioCommands.test.js`
- Test: `tests/shellPackageCommands.test.js`

**Interfaces:**
- Consumes: `PROFILE`, `PROJECTS`, `APP_REGISTRY`, `vfs`, session and shell command contracts.
- Registers: `help man apropos which whereis type alias unalias history env printenv export unset clear reset sleep watch date cal seq yes true false test read exit`; `whoami id groups hostname hostnamectl uname fastfetch neofetch uptime free arch locale tty stty getconf`; `projects skills achievements contact github about research`; `penta`, `sysspectogram`, `gavel`, `rustcraft`, `wired`; `pacman` and `copland-pkg`.

- [ ] **Step 1: Write failing tests** for EN/RU usage/help pages, alias/env/session isolation, `whoami` full and `--short`, profile env distinction, localized content, project `--help/info/architecture/features/demo/status/roadmap`, and package query/list/search.
- [ ] **Step 2: Run the three command test files and confirm failure.**
- [ ] **Step 3: Implement general shell utilities** with real VFS-backed `test` predicates, bounded `seq`/`yes`, deterministic shell history, and clear unsupported-feature errors.
- [ ] **Step 4: Implement profile and system output.** `fastfetch`/`neofetch` show configured user environment separately from Copland OS Enterprise (browser simulation); `uptime` uses this session's elapsed time, `date` uses the browser clock, and memory is reported only as a supported JS heap measurement or unavailable. Do not inspect unrelated visitor host values.
- [ ] **Step 5: Implement portfolio and project subcommands from shared registries.** Bare project commands call the injected `openApp(appId)` service; `demo` shows prepared local data and labels it synthetic.
- [ ] **Step 6: Implement `pacman -Q/-Qi/-Qs` and `copland-pkg list/info/search` from `APP_REGISTRY` and project versions; never install or execute packages.**
- [ ] **Step 7: Run the three command test files and profile/project parity tests; confirm PASS.**

### Task 6: Connect process, service, log, network, media, and reboot commands

**Files:**
- Create: `src/system/serviceState.js`
- Create: `src/terminal/shell/commands/processes.js`
- Create: `src/terminal/shell/commands/services.js`
- Create: `src/terminal/shell/commands/network.js`
- Modify: `src/system/processState.js`
- Modify: `src/system/eventLog.js`
- Modify: `src/windows/WindowManager.jsx`
- Test: `tests/shellDesktopIntegration.test.js`
- Test: `tests/virtualServices.test.js`

**Interfaces:**
- Produces: `createServiceRegistry({ windows, media, boot, systemLog })` with `listUnits()`, `status(name)`, `start(name)`, `stop(name)`, `restart(name)`, and `subscribe(listener)` for virtual services only.
- Process commands consume `getVirtualProcesses(windows, sessionJobs)` and an injected `dispatchWindowAction({ type: "CLOSE", id })`.
- Registers `media status` and `media volume <0..100>` against the existing shared audio/media state so terminal volume changes update the graphical player immediately.
- Registers: `ps top htop btop pstree pgrep kill jobs fg bg nice renice`; `dmesg journalctl systemctl service lsmod loginctl reboot shutdown`; simulated `ip addr/link/route`, `ss`, `hostname`, `networkctl`, and `wired status`.

- [ ] **Step 1: Write failing tests** for `ps aux`, `pgrep`, `pstree`, virtual `kill`, jobs/fg/bg, nice/renice bounds, service status/list/control, `journalctl -b/-u/-f`, `dmesg`, `lsmod`, `loginctl`, media volume parity, and log parity with `/var/log`.
- [ ] **Step 2: Run integration tests and confirm failure.**
- [ ] **Step 3: Implement a virtual service registry** for Copland desktop, Wired local channel, VFS, media, terminal, monitor and app services using current actual state. `lsmod` and `loginctl` report only named virtual modules and browser-local sessions.
- [ ] **Step 4: Implement process commands over windows and jobs only.** Killing a window PID closes through the shared manager; reject unknown host PIDs with an explicit virtual-process error.
- [ ] **Step 5: Implement system log commands using `systemLog.getRecords/query/subscribe`; implement follow mode as a cancellable subscription.**
- [ ] **Step 6: Implement simulated `ip addr/link/route`, `ss`, `networkctl`, and `wired status` output with an explicit simulation label and zero external requests.**
- [ ] **Step 7: Implement `media status` and `media volume` through the shared AudioProvider/media state; assert the GUI player and command observe the same value.**
- [ ] **Step 8: Route `reboot` through virtual boot restart; make `shutdown` a documented simulated session command that never affects the real device.**
- [ ] **Step 9: Run integration/service tests and existing system/log/media tests; confirm PASS.**

### Task 7: Add interactive terminal applications

**Files:**
- Create: `src/terminal/shell/interactive.js`
- Create: `src/terminal/shell/apps/NanoApp.js`
- Create: `src/terminal/shell/apps/VimApp.js`
- Create: `src/terminal/shell/apps/LessApp.js`
- Create: `src/terminal/shell/apps/ProcessApp.js`
- Create: `src/terminal/shell/apps/RangerApp.js`
- Test: `tests/terminalInteractiveApps.test.js`

**Interfaces:**
- Produces: interactive mode handlers `{ render(terminal, state), handleInput(data), dispose() }` mounted by the terminal controller.
- `nano` supports insert/edit, Ctrl+O save, Ctrl+X exit; `vim` supports normal/insert mode and `:w`, `:q`, `:wq`; `less`/`more` support arrows, PageUp/PageDown and `q`; `ranger` supports j/k, arrows, Enter and `q`; `top`/`htop`/`btop` display/refresh virtual processes with safe close actions only.

- [ ] **Step 1: Write failing state-machine tests** for save/cancel, modal transitions, scroll position, virtual process refresh, and VFS save notifications.
- [ ] **Step 2: Run `node --test tests/terminalInteractiveApps.test.js` and confirm failure.**
- [ ] **Step 3: Implement each small, explicitly limited terminal application using shared VFS/window/process state.**
- [ ] **Step 4: Run the interactive app tests and `tests/vfs.test.js`; confirm PASS.**

### Task 8: Integrate xterm.js, terminal tabs, line editing, and mobile input

**Files:**
- Modify: `package.json`
- Modify: `src/windows/ApplicationContent.jsx`
- Create: `src/terminal/TerminalApp.jsx`
- Create: `src/terminal/TerminalSession.js`
- Create: `src/terminal/lineEditor.js`
- Create: `src/terminal/terminal.css`
- Modify: `src/styles/apps.css`
- Test: `tests/terminalSession.test.js`
- Test: `tests/terminalLineEditor.test.js`

**Interfaces:**
- Consumes: `createShellSession`, `createShell`, interactive app handlers, and injected local desktop services.
- Produces: xterm sessions with independent cwd/env/aliases/history/jobs/exit state; tabs share VFS, event log, process/service state, media state, and window manager.

- [ ] **Step 1: Write failing tests** for cursor insertion/deletion, Ctrl+A/E/C/L/R, up/down history, tab completion, terminal tab isolation, and shell state persistence between tab switches.
- [ ] **Step 2: Run terminal session/editor tests and confirm failure.**
- [ ] **Step 3: Install `@xterm/xterm`, `@xterm/addon-fit`, and `@xterm/addon-web-links`; mount `Terminal` and `FitAddon` inside `TerminalApp`, load the addons, call `fitAddon.fit()` after layout and on ResizeObserver changes, and dispose terminal/addons on unmount.**
- [ ] **Step 3a: Add `@xterm/addon-web-links` for standard HTTP(S) links and a local link provider for explicit Copland command/path links.** Local links dispatch only through the safe shell parser or VFS viewer; reject unknown schemes.
- [ ] **Step 4: Implement input-line editing on xterm `onData` sequences.** Preserve cursor, history, completion, Unicode, paste, selection, clipboard, terminal resize, and mobile virtual-keyboard behavior.
- [ ] **Step 4a: Add terminal-width-aware table/column formatting using the active xterm column count; verify narrow/mobile output wraps without page-level horizontal overflow.**
- [ ] **Step 5: Add tabs with independent shell-session data, opening a new tab using a new virtual TTY, and localized tab controls/labels.**
- [ ] **Step 6: Connect command rendering, ANSI stdout/stderr, scrollback, clickable safe URLs/virtual command links, `open <path>`, project app launch, and Ctrl+C cancellation to existing app services.**
- [ ] **Step 7: Replace the old hardcoded `TerminalApp` in `ApplicationContent.jsx`; keep app registry ID and on-demand launch behavior unchanged.**
- [ ] **Step 8: Run session/line-editor tests, `npm test`, and `npm run build`; confirm PASS.**

### Task 9: Publish command compatibility and verify end-to-end parity

**Files:**
- Create: `docs/terminal-compatibility.md`
- Create or modify: `README.md`
- Test: `tests/terminalCompatibility.test.js`

- [ ] **Step 1: Write a failing manifest test** that compares each registered command's help metadata to the compatibility document.
- [ ] **Step 2: Create the compatibility document** listing all implemented filesystem/text/shell/system/process/service/network/package/portfolio commands, flags, supported restricted forms of `awk`/`sed`/`vim`, and unsupported shell syntax.
- [ ] **Step 3: Document `npm install`, `npm run dev`, `npm test`, `npm run build`, GitHub Pages base/deployment, profile configuration, and browser-only safety limits in README.**
- [ ] **Step 4: Run the compatibility test and confirm PASS.**
- [ ] **Step 5: In the browser, verify `ls -lah ~/Projects`, `tree -L 3 ~/Projects`, `grep -in "Rust" ~/Documents/skills.md`, `cat ~/Documents/about.md | wc -l`, `ps aux | grep copland`, `echo "Hello, Wired" > ~/Documents/test.txt`, File Navigator preview of that same file, `nano ~/Documents/test.txt`, `journalctl -b | tail -n 20`, `systemctl status media.service`, `fastfetch`, profile commands, project info commands, app PID close, media volume parity, clickable links, WIRED unlock visibility, and reboot.**
- [ ] **Step 6: Verify mobile terminal input, tabs, fit/resize, touch scrolling, keyboard navigation, and absence of horizontal page overflow.**
- [ ] **Step 7: Verify browser console and Network panel show no shell-generated external requests. Run `npm test` and `npm run build`; confirm PASS.**
