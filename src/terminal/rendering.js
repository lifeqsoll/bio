export const ANSI = Object.freeze({
  reset: "\u001b[0m",
  strong: "\u001b[1m",
  name: "\u001b[38;2;171;211;226m",
  field: "\u001b[38;2;137;184;203m",
  value: "\u001b[38;2;213;226;232m",
  muted: "\u001b[38;2;105;132;144m",
  error: "\u001b[38;2;211;147;150m",
  success: "\u001b[38;2;159;195;181m",
  logo: "\u001b[38;2;151;190;205m",
});

export const COPLAND_LOGO = Object.freeze([
  "           ·········           ",
  "       ··  ▓▓▓▓▓▓▓▓▓  ··       ",
  "     ·· ░░           ░░ ··     ",
  "    · ▓                 ▓ ·    ",
  "  ··▓▓ ██ ──       ── ██ ▓▓··  ",
  "  · ▓ █  │  ▒▒   ▒▒  │  █ ▓ ·  ",
  " ··▓▓ █ │ ▒▒ █████ ▒▒ │ █ ▓▓·· ",
  " · ░ █  │ ▒ ███████ ▒ │  █ ░ · ",
  " ··▓▓ █ │ ▒▒ █████ ▒▒ │ █ ▓▓·· ",
  "  · ▓ █  │  ▒▒   ▒▒  │  █ ▓ ·  ",
  "  ··▓▓ ██ ──       ── ██ ▓▓··  ",
  "    · ▓  ██         ██  ▓ ·    ",
  "     ·· ░░  ███████  ░░ ··     ",
  "       ··  ▓▓▓▓▓▓▓▓▓  ··       ",
  "           ·········           ",
  "         C O P L A N D         ",
  "            N A V I            ",
]);

export const COPLAND_COMPACT_LOGO = Object.freeze([
  "  .-====-.",
  " /▓▒ -- ▒▓\\",
  "| ▒(◉)▒ |",
  " \\▓▒ -- ▒▓/",
  "  COPLAND",
  "    NAVI",
]);

const PALETTE = ["#1d2b33", "#314650", "#45616f", "#58798a", "#7398a8", "#a4c1cf"];
const ANSI_PATTERN = /\u001b\[[0-?]*[ -/]*[@-~]/g;

export function stripAnsi(value) {
  return String(value ?? "").replace(ANSI_PATTERN, "");
}

function isWide(codepoint) {
  return codepoint >= 0x1100 && (
    codepoint <= 0x115f || codepoint === 0x2329 || codepoint === 0x232a
    || (codepoint >= 0x2e80 && codepoint <= 0xa4cf && codepoint !== 0x303f)
    || (codepoint >= 0xac00 && codepoint <= 0xd7a3)
    || (codepoint >= 0xf900 && codepoint <= 0xfaff)
    || (codepoint >= 0xfe10 && codepoint <= 0xfe19)
    || (codepoint >= 0xfe30 && codepoint <= 0xfe6f)
    || (codepoint >= 0xff00 && codepoint <= 0xff60)
    || (codepoint >= 0xffe0 && codepoint <= 0xffe6)
    || (codepoint >= 0x1f300 && codepoint <= 0x1faff)
    || (codepoint >= 0x20000 && codepoint <= 0x3fffd)
  );
}

export function terminalCellWidth(value) {
  let width = 0;
  for (const char of stripAnsi(value)) {
    if (/\p{Mark}/u.test(char) || char === "\u200d" || (char >= "\ufe00" && char <= "\ufe0f")) continue;
    width += isWide(char.codePointAt(0)) ? 2 : 1;
  }
  return width;
}

function padCells(value, width) {
  return String(value ?? "") + " ".repeat(Math.max(0, width - terminalCellWidth(value)));
}

function wrapAnsiCells(value, width) {
  const lines = [];
  let line = "";
  let cells = 0;
  let activeSgr = [];
  const tokens = [];
  const source = String(value ?? "");
  for (let offset = 0; offset < source.length;) {
    const escape = source.slice(offset).match(/^\u001b\[[0-?]*[ -/]*[@-~]/);
    if (escape) {
      tokens.push(escape[0]);
      offset += escape[0].length;
    } else {
      const point = String.fromCodePoint(source.codePointAt(offset));
      tokens.push(point);
      offset += point.length;
    }
  }
  for (const token of tokens) {
    if (token.startsWith("\u001b[")) {
      line += token;
      if (token.endsWith("m")) {
        if (token === "\u001b[0m" || token === "\u001b[m") activeSgr = [];
        else activeSgr.push(token);
      }
      continue;
    }
    if (token === "\n") {
      lines.push(line);
      line = "";
      cells = 0;
      continue;
    }
    const tokenCells = terminalCellWidth(token);
    if (cells > 0 && cells + tokenCells > width) {
      const breakAt = line.lastIndexOf(" ");
      if (breakAt > 0) {
        const head = line.slice(0, breakAt);
        const tail = line.slice(breakAt + 1);
        lines.push(`${head}${activeSgr.length ? ANSI.reset : ""}`);
        line = `${activeSgr.join("")}${tail}`;
        cells = terminalCellWidth(tail);
      } else {
        lines.push(`${line}${activeSgr.length ? ANSI.reset : ""}`);
        line = activeSgr.join("");
        cells = 0;
      }
    }
    line += token;
    cells += tokenCells;
  }
  lines.push(line);
  return lines;
}

export function color(value, role = "value", { strong = false } = {}) {
  return `${strong ? ANSI.strong : ""}${ANSI[role] ?? ""}${value}${ANSI.reset}`;
}

export function paletteLine() {
  return PALETTE.map((hex) => {
    const [r, g, b] = hex.match(/[a-f\d]{2}/gi).map((part) => Number.parseInt(part, 16));
    return `\u001b[48;2;${r};${g};${b}m  \u001b[0m`;
  }).join(" ");
}

export function layoutWithCoplandLogo(infoLines, columns = 80) {
  const safeColumns = Math.max(16, Number(columns) || 80);
  const compact = columns < 76;
  const logo = compact ? COPLAND_COMPACT_LOGO : COPLAND_LOGO;
  const renderedLogo = logo.map((line) => color(line, "logo"));
  if (compact) return [...renderedLogo, "", ...infoLines.flatMap((line) => wrapAnsiCells(line, safeColumns))].join("\n");

  const logoWidth = Math.max(...logo.map(terminalCellWidth));
  const gap = 3;
  const infoWidth = Math.max(16, safeColumns - logoWidth - gap);
  const wrappedInfo = infoLines.flatMap((line) => wrapAnsiCells(line, infoWidth));
  const rowCount = Math.max(renderedLogo.length, wrappedInfo.length);
  return Array.from({ length: rowCount }, (_, index) => {
    const art = renderedLogo[index] ?? "";
    const info = wrappedInfo[index] ?? "";
    return `${art}${" ".repeat(logoWidth - terminalCellWidth(art) + gap)}${info}`;
  }).join("\n");
}

export function terminalField(label, value, labelWidth = 14) {
  return `  ${color(padCells(`${label}:`, labelWidth), "field", { strong: true })} ${color(value, "value")}`;
}

export function terminalSection(title, width = 43) {
  const prefix = `── ${title} `;
  const dashes = "─".repeat(Math.max(3, width - terminalCellWidth(prefix)));
  return color(`${prefix}${dashes}`, "field", { strong: true });
}

export function terminalHeading(nickname, hostname = "wired") {
  return color(`${nickname}@${hostname}`, "name", { strong: true });
}

export function terminalRule(width = 42) {
  return color("─".repeat(width), "muted");
}

export function formatDuration(milliseconds) {
  const seconds = Math.max(0, Math.floor(milliseconds / 1000));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}
