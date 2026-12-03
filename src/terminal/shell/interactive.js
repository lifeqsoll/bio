function readText(context) {
  if (!context.path || !context.vfs.stat(context.path, context.session.cwd)) return "";
  try { return context.vfs.readFile(context.path, context.session.cwd); } catch { return ""; }
}

function writeScreen(terminal, title, body, footer) {
  terminal.write("\x1b[2J\x1b[H");
  terminal.write(`COPLAND ${title}\r\n`);
  terminal.write("─".repeat(Math.max(10, Math.min(terminal.cols || 80, 80))) + "\r\n");
  terminal.write(`${body}\r\n`);
  terminal.write("\r\n");
  terminal.write(footer);
}

function editBuffer(lines, cursor, data) {
  if (data === "\x1b[A") cursor.row = Math.max(0, cursor.row - 1);
  else if (data === "\x1b[B") cursor.row = Math.min(lines.length - 1, cursor.row + 1);
  else if (data === "\x1b[C") cursor.col = Math.min(lines[cursor.row].length, cursor.col + 1);
  else if (data === "\x1b[D") cursor.col = Math.max(0, cursor.col - 1);
  else if (data === "\r" || data === "\n") {
    const before = lines[cursor.row].slice(0, cursor.col);
    const after = lines[cursor.row].slice(cursor.col);
    lines.splice(cursor.row, 1, before, after);
    cursor.row += 1; cursor.col = 0;
  } else if (data === "\x7f" || data === "\b") {
    if (cursor.col > 0) { lines[cursor.row] = lines[cursor.row].slice(0, cursor.col - 1) + lines[cursor.row].slice(cursor.col); cursor.col -= 1; }
    else if (cursor.row > 0) { cursor.col = lines[cursor.row - 1].length; lines[cursor.row - 1] += lines[cursor.row]; lines.splice(cursor.row, 1); cursor.row -= 1; }
  } else if (data === "\x1b[3~") {
    lines[cursor.row] = lines[cursor.row].slice(0, cursor.col) + lines[cursor.row].slice(cursor.col + 1);
  } else if (!data.startsWith("\x1b") && !/[\x00-\x1f\x7f]/.test(data)) {
    lines[cursor.row] = lines[cursor.row].slice(0, cursor.col) + data + lines[cursor.row].slice(cursor.col);
    cursor.col += data.length;
  }
}

function saveBuffer(context, lines) {
  if (!context.path) return { ok: false, error: "No file path was supplied." };
  try {
    context.vfs.writeFile(context.path, lines.join("\n"), { cwd: context.session.cwd });
    return { ok: true };
  } catch (error) { return { ok: false, error: error.message }; }
}

export function createNanoApp(context) {
  const lines = readText(context).split("\n");
  const cursor = { row: 0, col: 0 };
  const state = { lines, cursor, modified: false, mode: "insert", message: "" };
  return {
    state,
    render(terminal) {
      const height = Math.max(5, (terminal.rows || 24) - 5);
      const visible = lines.slice(0, height).map((line, index) => `${String(index + 1).padStart(3)} ${line}`).join("\r\n");
      const name = context.path ?? "[No Name]";
      const mark = state.modified ? " [+]" : "";
      writeScreen(terminal, `NANO · ${name}${mark}`, visible, `${state.message || "^O Write Out   ^X Exit   arrows move"}\r\n`);
      terminal.write(`\x1b[${Math.min(cursor.row + 3, height + 2)};${cursor.col + 5}H`);
    },
    handleInput(data) {
      if (state.mode === "confirm-exit") {
        if (data.toLowerCase() === "y") { const saved = saveBuffer(context, lines); state.mode = "done"; context.onExit?.(saved); }
        else if (data.toLowerCase() === "n") { state.mode = "done"; context.onExit?.({ ok: true, discarded: true }); }
        else if (data === "\x1b") state.mode = "insert";
        return state;
      }
      if (data === "\x0f") { const saved = saveBuffer(context, lines); state.message = saved.ok ? "Wrote changes to virtual file." : saved.error; if (saved.ok) state.modified = false; return state; }
      if (data === "\x18") { if (state.modified) { state.mode = "confirm-exit"; state.message = "Save modified buffer? (y/n/ESC)"; } else { state.mode = "done"; context.onExit?.({ ok: true }); } return state; }
      editBuffer(lines, cursor, data);
      if (!data.startsWith("\x1b") && data !== "\x7f" && data !== "\b") state.modified = true;
      else if (["\x7f", "\b", "\r", "\n", "\x1b[3~"].includes(data)) state.modified = true;
      return state;
    },
    dispose() {},
  };
}

export function createVimApp(context) {
  const lines = readText(context).split("\n");
  const cursor = { row: 0, col: 0 };
  const state = { lines, cursor, mode: "normal", command: "", modified: false, message: "" };
  const quit = (discard = false) => { state.mode = "done"; context.onExit?.({ ok: true, discarded: discard }); };
  const executeCommand = () => {
    const command = state.command; state.command = "";
    if (["w", "wq"].includes(command)) {
      const saved = saveBuffer(context, lines);
      state.message = saved.ok ? "written" : saved.error;
      if (saved.ok) state.modified = false;
      if (command === "wq" && saved.ok) quit();
    } else if (command === "q") {
      if (state.modified) state.message = "No write since last change (:q! is not enabled).";
      else quit();
    } else state.message = `Not an enabled editor command: :${command}`;
  };
  return {
    state,
    render(terminal) {
      const body = lines.slice(0, Math.max(1, (terminal.rows || 24) - 3)).map((line, index) => `${index + 1 === cursor.row + 1 ? "▸" : " "} ${line}`).join("\r\n");
      const footer = `${state.message || `${state.mode.toUpperCase()} · i insert · :w save · :q quit`}\r\n${state.mode === "command" ? `:${state.command}` : state.modified ? "[+]" : ""}`;
      writeScreen(terminal, `VIM · ${context.path ?? "[No Name]"}`, body, footer);
      if (state.mode === "insert") terminal.write(`\x1b[${Math.min(cursor.row + 3, (terminal.rows || 24) - 1)};${cursor.col + 3}H`);
    },
    handleInput(data) {
      if (state.mode === "command") {
        if (data === "\r") executeCommand();
        else if (data === "\x1b") { state.mode = "normal"; state.command = ""; }
        else if (data === "\x7f") state.command = state.command.slice(0, -1);
        else if (!data.startsWith("\x1b")) state.command += data;
        return state;
      }
      if (state.mode === "insert") {
        if (data === "\x1b") state.mode = "normal";
        else { editBuffer(lines, cursor, data); state.modified = true; }
        return state;
      }
      if (data === "i") state.mode = "insert";
      else if (data === ":") { state.mode = "command"; state.command = ""; }
      else if (data === "q") quit();
      else if (data === "j" || data === "\x1b[B") cursor.row = Math.min(lines.length - 1, cursor.row + 1);
      else if (data === "k" || data === "\x1b[A") cursor.row = Math.max(0, cursor.row - 1);
      else if (data === "h" || data === "\x1b[D") cursor.col = Math.max(0, cursor.col - 1);
      else if (data === "l" || data === "\x1b[C") cursor.col = Math.min(lines[cursor.row].length, cursor.col + 1);
      return state;
    },
    dispose() {},
  };
}

export function createLessApp(context, { pageSize = 20 } = {}) {
  const lines = readText(context).split("\n");
  const state = { lines, offset: 0, pageSize, mode: "view" };
  return {
    state,
    render(terminal) {
      const size = Math.min(state.pageSize, Math.max(1, (terminal.rows || 24) - 2));
      const body = lines.slice(state.offset, state.offset + size).join("\r\n");
      writeScreen(terminal, `LESS · ${context.path ?? "[input]"}`, body, `lines ${state.offset + 1}-${Math.min(lines.length, state.offset + size)} of ${lines.length} · q quit · arrows/PageUp/PageDown`);
    },
    handleInput(data, terminal) {
      const size = Math.min(state.pageSize, Math.max(1, (terminal?.rows || 24) - 2));
      if (data === "q" || data === "Q") { state.mode = "done"; context.onExit?.({ ok: true }); }
      else if (data === "\x1b[B" || data === "\x1b[6~" || data === " ") state.offset = Math.min(Math.max(0, lines.length - 1), state.offset + size);
      else if (data === "\x1b[A" || data === "\x1b[5~" || data === "b") state.offset = Math.max(0, state.offset - size);
      else if (data === "g") state.offset = 0;
      else if (data === "G") state.offset = Math.max(0, lines.length - size);
      return state;
    },
    dispose() {},
  };
}

export const createMoreApp = createLessApp;

export function createRangerApp(context) {
  let initialPath = context.path ?? context.session.cwd;
  try { initialPath = context.vfs.realpath(initialPath, context.session.cwd); } catch { initialPath = context.session.cwd; }
  const state = { path: initialPath, entries: [], selected: 0, mode: "browse" };
  const refresh = () => {
    const info = context.vfs.stat(state.path, context.session.cwd);
    if (info?.type === "directory") state.entries = context.vfs.list(state.path, { all: false });
    else state.entries = [];
    state.selected = Math.min(state.selected, Math.max(0, state.entries.length - 1));
  };
  refresh();
  return {
    state,
    render(terminal) {
      const body = state.entries.map((entry, index) => `${index === state.selected ? "▸" : " "} ${entry.type === "directory" ? "[DIR] " : "       "}${entry.name}`).join("\r\n");
      writeScreen(terminal, `RANGER · ${state.path}`, body, "j/k move · Enter open · h parent · q quit");
    },
    handleInput(data) {
      if (data === "q") { state.mode = "done"; context.onExit?.({ ok: true }); }
      else if (data === "j" || data === "\x1b[B") state.selected = Math.min(state.entries.length - 1, state.selected + 1);
      else if (data === "k" || data === "\x1b[A") state.selected = Math.max(0, state.selected - 1);
      else if (data === "h" || data === "\x1b[D" || data === "\x7f") {
        const index = state.path.lastIndexOf("/"); state.path = index <= 0 ? "/" : state.path.slice(0, index); state.selected = 0; refresh();
      } else if (data === "\r" || data === "\n") {
        const entry = state.entries[state.selected];
        if (!entry) return state;
        if (entry.type === "directory") { state.path = entry.path; state.selected = 0; refresh(); }
        else context.openFile?.(entry.path);
      }
      return state;
    },
    dispose() {},
  };
}

export function createProcessApp(context) {
  const state = { processes: context.getProcesses?.() ?? [], selected: 0, mode: "view" };
  return {
    state,
    render(terminal) {
      state.processes = context.getProcesses?.() ?? state.processes;
      state.selected = Math.min(state.selected, Math.max(0, state.processes.length - 1));
      const body = state.processes.map((process, index) => `${index === state.selected ? "▸" : " "} ${String(process.pid).padEnd(5)} ${process.name} · ${process.status}`).join("\r\n");
      writeScreen(terminal, "PROCESS VIEW", body, "j/k select · x close Copland window · r refresh · q quit");
    },
    handleInput(data) {
      if (data === "q") { state.mode = "done"; context.onExit?.({ ok: true }); }
      else if (data === "j" || data === "\x1b[B") state.selected = Math.min(state.processes.length - 1, state.selected + 1);
      else if (data === "k" || data === "\x1b[A") state.selected = Math.max(0, state.selected - 1);
      else if (data === "r") state.processes = context.getProcesses?.() ?? [];
      else if (data === "x") { const item = state.processes[state.selected]; if (item) context.closeProcess?.(item.windowId); state.processes = context.getProcesses?.() ?? []; state.selected = Math.min(state.selected, Math.max(0, state.processes.length - 1)); }
      return state;
    },
    dispose() {},
  };
}

export function createInteractiveApp(name, context) {
  if (["nano"].includes(name)) return createNanoApp(context);
  if (["vim", "vi"].includes(name)) return createVimApp(context);
  if (["less", "more"].includes(name)) return createLessApp(context);
  if (name === "ranger") return createRangerApp(context);
  if (["top", "htop", "btop"].includes(name)) return createProcessApp(context);
  return null;
}
