function commonPrefix(values) {
  if (!values.length) return "";
  let prefix = values[0];
  for (const value of values.slice(1)) while (prefix && !value.startsWith(prefix)) prefix = prefix.slice(0, -1);
  return prefix;
}

export function createLineEditor({ onSubmit, onCancel, onClear, onComplete, getHistory = () => [], onHistorySearch } = {}) {
  const state = { value: "", cursor: 0, historyIndex: 0, draft: "", search: "", searching: false };
  const setValue = (value) => { state.value = value; state.cursor = value.length; };
  const handle = (data) => {
    if (state.searching) {
      if (data === "\x1b") { state.searching = false; setValue(state.draft); return { type: "search-cancel" }; }
      if (data === "\r" || data === "\x1b[C") { state.searching = false; return { type: "search-accept", value: state.value }; }
      if (data === "\x12") {
        const history = getHistory();
        const current = history.findIndex((item) => item === state.value);
        const match = history.slice(0, current < 0 ? history.length : current).reverse().find((item) => item.toLowerCase().includes(state.search.toLowerCase()));
        if (match) setValue(match);
        return { type: "search", value: state.search, match: match ?? "" };
      }
      if (data === "\x7f") state.search = state.search.slice(0, -1);
      else if (!data.startsWith("\x1b") && !/[\x00-\x1f\x7f]/.test(data)) state.search += data;
      const match = getHistory().slice().reverse().find((item) => item.toLowerCase().includes(state.search.toLowerCase()));
      if (match) setValue(match);
      onHistorySearch?.(state.search, match ?? "");
      return { type: "search", value: state.search, match: match ?? "" };
    }
    if (data === "\r" || data === "\n") {
      const submitted = state.value;
      state.value = ""; state.cursor = 0; state.historyIndex = 0; state.draft = ""; state.search = "";
      onSubmit?.(submitted);
      return { type: "submit", value: submitted };
    }
    if (data === "\x03") { const canceled = state.value; state.value = ""; state.cursor = 0; state.historyIndex = 0; onCancel?.(canceled); return { type: "cancel", value: canceled }; }
    if (data === "\x0c") { onClear?.(); return { type: "clear" }; }
    if (data === "\x01" || data === "\x1b[H" || data === "\x1b[1~") state.cursor = 0;
    else if (data === "\x05" || data === "\x1b[F" || data === "\x1b[4~") state.cursor = state.value.length;
    else if (data === "\x15") { state.value = state.value.slice(state.cursor); state.cursor = 0; }
    else if (data === "\x0b") state.value = state.value.slice(0, state.cursor);
    else if (data === "\x17") {
      const before = state.value.slice(0, state.cursor);
      const match = /\s*\S+\s*$/.exec(before);
      if (match) { state.value = state.value.slice(0, state.cursor - match[0].length) + state.value.slice(state.cursor); state.cursor -= match[0].length; }
    } else if (data === "\x12") {
      state.draft = state.value;
      state.search = "";
      state.searching = true;
      const match = getHistory().at(-1) ?? "";
      if (match) setValue(match);
      onHistorySearch?.(state.search, match);
      return { type: "search", value: state.search, match };
    } else if (data === "\x1b[A") {
      const history = getHistory();
      if (!state.historyIndex) state.draft = state.value;
      if (state.historyIndex < history.length) { state.historyIndex += 1; setValue(history[history.length - state.historyIndex]); }
    } else if (data === "\x1b[B") {
      const history = getHistory();
      if (state.historyIndex > 1) { state.historyIndex -= 1; setValue(history[history.length - state.historyIndex]); }
      else if (state.historyIndex === 1) { state.historyIndex = 0; setValue(state.draft); }
    } else if (data === "\x1b[C") state.cursor = Math.min(state.value.length, state.cursor + 1);
    else if (data === "\x1b[D") state.cursor = Math.max(0, state.cursor - 1);
    else if (data === "\x7f" || data === "\b") {
      if (state.cursor > 0) { state.value = state.value.slice(0, state.cursor - 1) + state.value.slice(state.cursor); state.cursor -= 1; }
    } else if (data === "\x1b[3~") {
      if (state.cursor < state.value.length) state.value = state.value.slice(0, state.cursor) + state.value.slice(state.cursor + 1);
    } else if (data === "\t") {
      const matches = onComplete?.(state.value, state.cursor) ?? [];
      if (matches.length === 1) setValue(matches[0]);
      else if (matches.length > 1) {
        const prefix = commonPrefix(matches);
        if (prefix.length > state.value.length) setValue(prefix);
        return { type: "completions", matches };
      }
      return { type: "complete", matches };
    } else if (!data.startsWith("\x1b") && !/[\x00-\x1f\x7f]/.test(data)) {
      state.value = state.value.slice(0, state.cursor) + data + state.value.slice(state.cursor);
      state.cursor += data.length;
    }
    return { type: "edit", value: state.value, cursor: state.cursor };
  };
  return { state, handle, setValue };
}
