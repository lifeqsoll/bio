import { defineCommand, fail, localeOf, textFor, checkAccess } from "./shared.js";

function commandError(session, services, en, ru) {
  return fail(textFor(localeOf(session, services), en, ru), 2);
}

function linesOf(text) {
  return text === "" ? [] : text.replace(/\n$/, "").split("\n");
}

function withTrailingNewline(lines, source) {
  if (!lines.length) return "";
  return `${lines.join("\n")}${source.endsWith("\n") ? "\n" : ""}`;
}

function readSources(args, stdin, vfs, session) {
  if (!args.length) return [{ name: "-", text: stdin }];
  return args.map((path) => {
    checkAccess(vfs, path, { read: true }, session);
    return { name: path, text: vfs.readFile(path, session.cwd) };
  });
}

function writeFile(vfs, path, content, append, session) {
  const existing = vfs.stat(path, session.cwd);
  const parent = vfs.normalize(path, session.cwd).replace(/\/[^/]+$/, "") || "/";
  if (existing) checkAccess(vfs, path, { write: true }, session);
  else checkAccess(vfs, parent, { write: true, execute: true }, session);
  const previous = append && existing?.type === "file" ? vfs.readFile(path, session.cwd) : "";
  vfs.writeFile(path, `${previous}${content}`, { cwd: session.cwd });
}

function expandClass(name) {
  if (name === "[:lower:]") return [..."abcdefghijklmnopqrstuvwxyz"];
  if (name === "[:upper:]") return [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
  if (name === "[:digit:]") return [..."0123456789"];
  if (name === "[:space:]") return [" ", "\t", "\n", "\r"];
  return [...name];
}

function parseTrSet(value) {
  const classes = value.match(/\[:(?:lower|upper|digit|space):\]/g) ?? [];
  let result = [...value];
  for (const klass of classes) {
    const replacement = expandClass(klass);
    const index = result.join("").indexOf(klass);
    if (index >= 0) result.splice(index, [...klass].length, ...replacement);
  }
  return result;
}

function parseSedSubstitution(script) {
  if (!script.startsWith("s/")) return null;
  const sections = [];
  let current = "";
  let escaped = false;
  for (let index = 2; index < script.length; index += 1) {
    const char = script[index];
    if (escaped) { current += char; escaped = false; }
    else if (char === "\\") escaped = true;
    else if (char === "/" && sections.length < 2) { sections.push(current); current = ""; }
    else current += char;
  }
  if (escaped) current += "\\";
  sections.push(current);
  if (sections.length !== 3 || !sections[2].match(/^[g0-9]*$/)) return null;
  const [search, replacement, flags] = sections;
  if (!search) return null;
  return { search, replacement, global: flags.includes("g") };
}

function runSed(source, script, silent) {
  const substitution = parseSedSubstitution(script);
  if (substitution) {
    const escaped = substitution.search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const matcher = new RegExp(escaped, substitution.global ? "g" : "");
    return source.replace(/\n?$/, "").split("\n").map((line) => line.replace(matcher, substitution.replacement)).join("\n") + (source.endsWith("\n") ? "\n" : "");
  }
  const selection = /^(?:(\d+)(?:,(\d+))?)?([dp])$/.exec(script);
  if (!selection) throw new Error("sed supports line selection, d, p and s/old/new/[g] only.");
  const start = selection[1] ? Number(selection[1]) : null;
  const end = selection[2] ? Number(selection[2]) : start;
  const action = selection[3];
  const lines = linesOf(source);
  const selected = (index) => start === null || (index + 1 >= start && index + 1 <= end);
  const kept = lines.filter((_, index) => action !== "d" || !selected(index));
  if (action === "d") return withTrailingNewline(silent ? [] : kept, source);
  const chosen = lines.filter((_, index) => selected(index));
  return silent ? withTrailingNewline(chosen, source) : `${withTrailingNewline(lines, source)}${withTrailingNewline(chosen, source)}`;
}

function runAwk(source, expression, separator) {
  const match = /^(?:NR\s*==\s*(\d+)\s*)?\{\s*print\s+((?:\$\d+|NR|NF)(?:\s*,\s*(?:\$\d+|NR|NF))*)\s*\}$/.exec(expression);
  if (!match) throw new Error("awk supports an optional NR == n filter and print of $0, $N, NR or NF only.");
  const requestedLine = match[1] ? Number(match[1]) : null;
  const fields = match[2].split(",").map((field) => field.trim());
  return linesOf(source).flatMap((line, index) => {
    const nr = index + 1;
    if (requestedLine !== null && requestedLine !== nr) return [];
    const parts = line.split(separator);
    const values = fields.map((field) => {
      if (field === "NR") return String(nr);
      if (field === "NF") return String(parts.length);
      if (field === "$0") return line;
      const fieldIndex = Number(field.slice(1)) - 1;
      if (!Number.isInteger(fieldIndex) || fieldIndex < 0) throw new Error(`Unsupported awk field: ${field}`);
      return parts[fieldIndex] ?? "";
    });
    return [values.join(" ")];
  }).join("\n") + (source.endsWith("\n") ? "\n" : "");
}

function bytesToBase64(bytes) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  let output = "";
  for (let index = 0; index < bytes.length; index += 3) {
    const a = bytes[index];
    const b = bytes[index + 1];
    const c = bytes[index + 2];
    output += alphabet[a >> 2];
    output += alphabet[((a & 0x03) << 4) | ((b ?? 0) >> 4)];
    output += b === undefined ? "=" : alphabet[((b & 0x0f) << 2) | ((c ?? 0) >> 6)];
    output += c === undefined ? "=" : alphabet[c & 0x3f];
  }
  return output;
}

function base64ToBytes(value) {
  const clean = value.replace(/\s/g, "");
  if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(clean)) throw new Error("Invalid base64 input.");
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  const bytes = [];
  for (let index = 0; index < clean.length; index += 4) {
    const a = alphabet.indexOf(clean[index]);
    const b = alphabet.indexOf(clean[index + 1]);
    const c = clean[index + 2] === "=" ? 0 : alphabet.indexOf(clean[index + 2]);
    const d = clean[index + 3] === "=" ? 0 : alphabet.indexOf(clean[index + 3]);
    bytes.push((a << 2) | (b >> 4));
    if (clean[index + 2] !== "=") bytes.push(((b & 0x0f) << 4) | (c >> 2));
    if (clean[index + 3] !== "=") bytes.push(((c & 0x03) << 6) | d);
  }
  return new Uint8Array(bytes);
}

function md5Hex(input) {
  const source = new TextEncoder().encode(input);
  const paddedLength = Math.ceil((source.length + 9) / 64) * 64;
  const bytes = new Uint8Array(paddedLength);
  bytes.set(source);
  bytes[source.length] = 0x80;
  const bitLength = source.length * 8;
  const view = new DataView(bytes.buffer);
  view.setUint32(paddedLength - 8, bitLength >>> 0, true);
  view.setUint32(paddedLength - 4, Math.floor(bitLength / 0x1_0000_0000), true);
  let a0 = 0x67452301;
  let b0 = 0xefcdab89;
  let c0 = 0x98badcfe;
  let d0 = 0x10325476;
  const shifts = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21];
  const constants = Array.from({ length: 64 }, (_, index) => Math.floor(Math.abs(Math.sin(index + 1)) * 0x1_0000_0000) >>> 0);
  for (let offset = 0; offset < paddedLength; offset += 64) {
    const words = Array.from({ length: 16 }, (_, index) => view.getUint32(offset + index * 4, true));
    let a = a0, b = b0, c = c0, d = d0;
    for (let index = 0; index < 64; index += 1) {
      let f, g, shift;
      if (index < 16) { f = (b & c) | (~b & d); g = index; shift = shifts[index % 4]; }
      else if (index < 32) { f = (d & b) | (~d & c); g = (5 * index + 1) % 16; shift = shifts[4 + index % 4]; }
      else if (index < 48) { f = b ^ c ^ d; g = (3 * index + 5) % 16; shift = shifts[8 + index % 4]; }
      else { f = c ^ (b | ~d); g = (7 * index) % 16; shift = shifts[12 + index % 4]; }
      const sum = (a + f + constants[index] + words[g]) >>> 0;
      const rotated = (sum << shift) | (sum >>> (32 - shift));
      a = d;
      d = c;
      c = b;
      b = (b + rotated) >>> 0;
    }
    a0 = (a0 + a) >>> 0;
    b0 = (b0 + b) >>> 0;
    c0 = (c0 + c) >>> 0;
    d0 = (d0 + d) >>> 0;
  }
  return [a0, b0, c0, d0].map((word) => [0, 8, 16, 24].map((shift) => ((word >>> shift) & 0xff).toString(16).padStart(2, "0")).join("")).join("");
}

function hexDump(text, plain = false) {
  const bytes = new TextEncoder().encode(text);
  if (plain) return `${[...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("")}\n`;
  const rows = [];
  for (let offset = 0; offset < bytes.length; offset += 16) {
    const row = bytes.slice(offset, offset + 16);
    const hex = [...row].map((byte) => byte.toString(16).padStart(2, "0")).join(" ").padEnd(47, " ");
    const ascii = [...row].map((byte) => byte >= 32 && byte <= 126 ? String.fromCharCode(byte) : ".").join("");
    rows.push(`${offset.toString(16).padStart(8, "0")}  ${hex}  |${ascii}|`);
  }
  return `${rows.join("\n")}${rows.length ? "\n" : ""}`;
}

function parseNumberOption(args, shortName, fallback = 10) {
  const index = args.findIndex((arg) => arg === shortName || arg.startsWith(`${shortName}`) && arg.length > shortName.length);
  if (index < 0) return { count: fallback, args };
  const arg = args[index];
  const value = arg.length > shortName.length ? arg.slice(shortName.length) : args[index + 1];
  const count = Number(value);
  if (!Number.isInteger(count) || count < 0 || count > 100_000) throw new Error(`Invalid line count: ${value}`);
  const cleaned = [...args];
  cleaned.splice(index, arg.length > shortName.length ? 1 : 2);
  return { count, args: cleaned };
}

export function createTextCommands() {
  const getSources = ({ args, stdin, session, services }) => readSources(args, stdin, services.vfs, session);
  return [
    defineCommand("cat", "text", { en: "cat [file...]", ru: "cat [файл...]" }, ({ args, stdin, session, services }) => {
      try { return { stdout: getSources({ args, stdin, session, services }).map((source) => source.text).join(""), exitCode: 0 }; }
      catch (error) { return fail(error.message); }
    }),
    defineCommand("tac", "text", { en: "tac [file...]", ru: "tac [файл...]" }, ({ args, stdin, session, services }) => {
      try {
        const text = getSources({ args, stdin, session, services }).map((source) => source.text).join("");
        return { stdout: withTrailingNewline(linesOf(text).reverse(), text), exitCode: 0 };
      } catch (error) { return fail(error.message); }
    }),
    defineCommand("head", "text", { en: "head [-n count] [file...]", ru: "head [-n число] [файл...]" }, ({ args, stdin, session, services }) => {
      try {
        const { count, args: paths } = parseNumberOption(args, "-n");
        if (paths.some((arg) => arg.startsWith("-"))) throw new Error("head: unsupported option");
        const text = getSources({ args: paths, stdin, session, services }).map((source) => source.text).join("");
        return { stdout: withTrailingNewline(linesOf(text).slice(0, count), text), exitCode: 0 };
      } catch (error) { return fail(error.message, error.message.startsWith("head:") ? 2 : 1); }
    }, { flags: ["-n"] }),
    defineCommand("tail", "text", { en: "tail [-n count] [file...]", ru: "tail [-n число] [файл...]" }, ({ args, stdin, session, services }) => {
      try {
        const { count, args: paths } = parseNumberOption(args, "-n");
        if (paths.some((arg) => arg.startsWith("-"))) throw new Error("tail: unsupported option");
        const text = getSources({ args: paths, stdin, session, services }).map((source) => source.text).join("");
        return { stdout: withTrailingNewline(count === 0 ? [] : linesOf(text).slice(-count), text), exitCode: 0 };
      } catch (error) { return fail(error.message, error.message.startsWith("tail:") ? 2 : 1); }
    }, { flags: ["-n"] }),
    defineCommand("less", "text", { en: "less [file]", ru: "less [файл]" }, ({ args, stdin, session, services }) => {
      try { return { stdout: getSources({ args, stdin, session, services }).map((source) => source.text).join(""), exitCode: 0 }; }
      catch (error) { return fail(error.message); }
    }),
    defineCommand("more", "text", { en: "more [file]", ru: "more [файл]" }, ({ args, stdin, session, services }) => {
      try { return { stdout: getSources({ args, stdin, session, services }).map((source) => source.text).join(""), exitCode: 0 }; }
      catch (error) { return fail(error.message); }
    }),
    defineCommand("grep", "text", { en: "grep [-invc] <text> [file...]", ru: "grep [-invc] <текст> [файл...]" }, ({ args, stdin, session, services }) => {
      const flags = { ignoreCase: false, lineNumbers: false, invert: false, count: false, filesOnly: false };
      const words = [];
      for (const arg of args) {
        if (arg.startsWith("-")) {
          if (arg === "--help") return { stdout: "Usage: grep [-invc] <literal> [file...]\n", exitCode: 0 };
          if (arg === "-F") continue;
          if (arg === "--color" || arg.startsWith("--color=")) continue;
          for (const flag of arg.slice(1)) {
            if (flag === "i") flags.ignoreCase = true;
            else if (flag === "n") flags.lineNumbers = true;
            else if (flag === "v") flags.invert = true;
            else if (flag === "c") flags.count = true;
            else if (flag === "l") flags.filesOnly = true;
            else return commandError(session, services, `grep: unsupported option -${flag}`, `grep: неподдерживаемый параметр -${flag}`);
          }
        } else words.push(arg);
      }
      if (!words.length) return commandError(session, services, "Usage: grep [-invc] <literal> [file...]", "Использование: grep [-invc] <текст> [файл...]");
      const pattern = flags.ignoreCase ? words[0].toLocaleLowerCase() : words[0];
      try {
        const sources = getSources({ args: words.slice(1), stdin, session, services });
        const output = [];
        let total = 0;
        for (const source of sources) {
          const lines = linesOf(source.text);
          const selected = lines.flatMap((line, index) => {
            const value = flags.ignoreCase ? line.toLocaleLowerCase() : line;
            const found = value.includes(pattern);
            if (flags.invert ? found : !found) return [];
            total += 1;
            if (flags.filesOnly) return [source.name];
            const prefix = sources.length > 1 ? `${source.name}:` : "";
            return [`${prefix}${flags.lineNumbers ? `${index + 1}:` : ""}${line}`];
          });
          output.push(...selected);
        }
        const result = flags.count ? `${total}\n` : output.length ? `${output.join("\n")}\n` : "";
        return { stdout: result, exitCode: total > 0 ? 0 : 1 };
      } catch (error) { return fail(error.message); }
    }, { flags: ["-i", "-n", "-v", "-c"] }),
    defineCommand("wc", "text", { en: "wc [-lwmc] [file...]", ru: "wc [-lwmc] [файл...]" }, ({ args, stdin, session, services }) => {
      const flags = { lines: false, words: false, bytes: false, chars: false };
      const paths = [];
      for (const arg of args) {
        if (arg.startsWith("-")) {
          if (arg === "--help") return { stdout: "Usage: wc [-lwmc] [file...]\n", exitCode: 0 };
          for (const flag of arg.slice(1)) {
            if (flag === "l") flags.lines = true;
            else if (flag === "w") flags.words = true;
            else if (flag === "c") flags.bytes = true;
            else if (flag === "m") flags.chars = true;
            else return commandError(session, services, `wc: unsupported option -${flag}`, `wc: неподдерживаемый параметр -${flag}`);
          }
        } else paths.push(arg);
      }
      if (!Object.values(flags).some(Boolean)) flags.lines = flags.words = flags.bytes = true;
      try {
        const text = getSources({ args: paths, stdin, session, services }).map((source) => source.text).join("");
        const counts = [];
        if (flags.lines) counts.push(String((text.match(/\n/g) ?? []).length));
        if (flags.words) counts.push(String((text.match(/\S+/g) ?? []).length));
        if (flags.bytes) counts.push(String(new TextEncoder().encode(text).byteLength));
        if (flags.chars) counts.push(String([...text].length));
        return { stdout: `${counts.join(" ")}\n`, exitCode: 0 };
      } catch (error) { return fail(error.message); }
    }),
    defineCommand("sort", "text", { en: "sort [-rnu] [-t delimiter] [-k field] [file...]", ru: "sort [-rnu] [-t разделитель] [-k поле] [файл...]" }, ({ args, stdin, session, services }) => {
      const flags = { reverse: false, numeric: false, unique: false, delimiter: null, key: 1 };
      const paths = [];
      for (let index = 0; index < args.length; index += 1) {
        const arg = args[index];
        if (arg === "-r") flags.reverse = true;
        else if (arg === "-n") flags.numeric = true;
        else if (arg === "-u") flags.unique = true;
        else if (arg.startsWith("-t") && arg.length > 2) flags.delimiter = arg.slice(2);
        else if (arg.startsWith("-k") && arg.length > 2) flags.key = Number(arg.slice(2).replace(/[^0-9].*$/, ""));
        else if (arg === "-t" || arg === "-k") {
          const value = args[++index];
          if (value === undefined) return commandError(session, services, `sort: ${arg} requires a value`, `sort: после ${arg} требуется значение`);
          if (arg === "-t") flags.delimiter = value;
          else flags.key = Number(value.replace(/[^0-9].*$/, ""));
        } else if (arg.startsWith("-")) return commandError(session, services, `sort: unsupported option ${arg}`, `sort: неподдерживаемый параметр ${arg}`);
        else paths.push(arg);
      }
      try {
        const text = getSources({ args: paths, stdin, session, services }).map((source) => source.text).join("");
        let lines = linesOf(text);
        const key = (line) => flags.delimiter ? line.split(flags.delimiter)[flags.key - 1] ?? "" : line;
        lines.sort((a, b) => {
          const av = key(a), bv = key(b);
          const order = flags.numeric ? Number(av) - Number(bv) : av.localeCompare(bv);
          return (flags.reverse ? -1 : 1) * order;
        });
        if (flags.unique) lines = lines.filter((line, index) => index === 0 || line !== lines[index - 1]);
        return { stdout: withTrailingNewline(lines, text), exitCode: 0 };
      } catch (error) { return fail(error.message); }
    }),
    defineCommand("uniq", "text", { en: "uniq [-cdu] [file]", ru: "uniq [-cdu] [файл]" }, ({ args, stdin, session, services }) => {
      const flags = { count: false, duplicates: false, unique: false };
      const paths = [];
      for (const arg of args) {
        if (arg.startsWith("-")) {
          for (const flag of arg.slice(1)) {
            if (flag === "c") flags.count = true;
            else if (flag === "d") flags.duplicates = true;
            else if (flag === "u") flags.unique = true;
            else return commandError(session, services, `uniq: unsupported option -${flag}`, `uniq: неподдерживаемый параметр -${flag}`);
          }
        } else paths.push(arg);
      }
      try {
        const text = getSources({ args: paths, stdin, session, services }).map((source) => source.text).join("");
        const groups = [];
        for (const line of linesOf(text)) {
          const last = groups.at(-1);
          if (last?.line === line) last.count += 1;
          else groups.push({ line, count: 1 });
        }
        const selected = groups.filter((group) => flags.duplicates ? group.count > 1 : flags.unique ? group.count === 1 : true);
        return { stdout: selected.length ? `${selected.map((group) => flags.count ? `${String(group.count).padStart(7)} ${group.line}` : group.line).join("\n")}\n` : "", exitCode: 0 };
      } catch (error) { return fail(error.message); }
    }),
    defineCommand("cut", "text", { en: "cut -d delimiter -f fields [file]", ru: "cut -d разделитель -f поля [файл]" }, ({ args, stdin, session, services }) => {
      let delimiter = "\t", fieldSpec = null, charSpec = null;
      const paths = [];
      for (let index = 0; index < args.length; index += 1) {
        if (args[index].startsWith("-d") && args[index].length > 2) { delimiter = args[index].slice(2); continue; }
        if (args[index].startsWith("-f") && args[index].length > 2) { fieldSpec = args[index].slice(2); continue; }
        if (args[index].startsWith("-c") && args[index].length > 2) { charSpec = args[index].slice(2); continue; }
        if (["-d", "-f", "-c"].includes(args[index])) {
          const option = args[index], value = args[++index];
          if (value === undefined) return commandError(session, services, `cut: ${option} requires a value`, `cut: после ${option} требуется значение`);
          if (option === "-d") delimiter = value;
          if (option === "-f") fieldSpec = value;
          if (option === "-c") charSpec = value;
        } else if (args[index].startsWith("-")) return commandError(session, services, `cut: unsupported option ${args[index]}`, `cut: неподдерживаемый параметр ${args[index]}`);
        else paths.push(args[index]);
      }
      if ((fieldSpec === null) === (charSpec === null)) return commandError(session, services, "Usage: cut -d delimiter -f fields [file]", "Использование: cut -d разделитель -f поля [файл]");
      try {
        const text = getSources({ args: paths, stdin, session, services }).map((source) => source.text).join("");
        const specs = (fieldSpec ?? charSpec).split(",").map((part) => {
          const range = /^(\d+)?-(\d+)?$/.exec(part);
          if (range) return [Number(range[1] || 1), Number(range[2] || Number.MAX_SAFE_INTEGER)];
          const value = Number(part);
          if (!Number.isInteger(value) || value < 1) throw new Error(`cut: invalid range: ${part}`);
          return [value, value];
        });
        const output = linesOf(text).map((line) => {
          const list = fieldSpec !== null ? line.split(delimiter) : [...line];
          return list.filter((_, index) => specs.some(([start, end]) => index + 1 >= start && index + 1 <= end)).join(fieldSpec !== null ? delimiter : "");
        });
        return { stdout: withTrailingNewline(output, text), exitCode: 0 };
      } catch (error) { return fail(error.message); }
    }),
    defineCommand("paste", "text", { en: "paste [-d delimiter] <file...>", ru: "paste [-d разделитель] <файл...>" }, ({ args, stdin, session, services }) => {
      let delimiter = "\t";
      const paths = [];
      for (let index = 0; index < args.length; index += 1) {
        if (args[index] === "-d") delimiter = args[++index] ?? delimiter;
        else paths.push(args[index]);
      }
      try {
        const sources = getSources({ args: paths, stdin, session, services });
        const columns = sources.map((source) => linesOf(source.text));
        const rows = Math.max(0, ...columns.map((column) => column.length));
        return { stdout: Array.from({ length: rows }, (_, row) => columns.map((column) => column[row] ?? "").join(delimiter)).join("\n") + (rows ? "\n" : ""), exitCode: 0 };
      } catch (error) { return fail(error.message); }
    }),
    defineCommand("tr", "text", { en: "tr [-ds] <set1> [set2]", ru: "tr [-ds] <набор1> [набор2]" }, ({ args, stdin, session, services }) => {
      const deleting = args.includes("-d"), squeeze = args.includes("-s");
      const sets = args.filter((arg) => !arg.startsWith("-"));
      if (!sets.length || (!deleting && sets.length !== 2)) return commandError(session, services, "Usage: tr [-ds] <set1> [set2]", "Использование: tr [-ds] <набор1> [набор2]");
      const from = parseTrSet(sets[0]), to = parseTrSet(sets[1] ?? "");
      const map = new Map(from.map((char, index) => [char, to[Math.min(index, to.length - 1)] ?? ""]));
      let output = [...stdin].flatMap((char) => {
        if (!map.has(char)) return [char];
        if (deleting) return [];
        return [map.get(char)];
      }).join("");
      if (squeeze) output = output.replace(/(.)\1+/gs, "$1");
      return { stdout: output, exitCode: 0 };
    }),
    defineCommand("sed", "text", { en: "sed [-n] 'script' [file]", ru: "sed [-n] 'скрипт' [файл]" }, ({ args, stdin, session, services }) => {
      const silent = args[0] === "-n";
      const values = silent ? args.slice(1) : args;
      if (!values.length) return commandError(session, services, "Usage: sed [-n] 'script' [file]", "Использование: sed [-n] 'скрипт' [файл]");
      const script = values[0], paths = values.slice(1);
      try { return { stdout: getSources({ args: paths, stdin, session, services }).map((source) => runSed(source.text, script, silent)).join(""), exitCode: 0 }; }
      catch (error) { return fail(error.message, error.message.startsWith("sed supports") ? 2 : 1); }
    }),
    defineCommand("awk", "text", { en: "awk [-F separator] '{print $N}' [file]", ru: "awk [-F разделитель] '{print $N}' [файл]" }, ({ args, stdin, session, services }) => {
      let separator = /\s+/;
      const values = [...args];
      for (let index = 0; index < values.length; index += 1) {
        if (values[index] === "-F") { separator = values[index + 1] ?? "\t"; values.splice(index, 2); break; }
        if (values[index].startsWith("-F")) { separator = values[index].slice(2); values.splice(index, 1); break; }
      }
      if (!values.length) return commandError(session, services, "Usage: awk [-F separator] '{print $N}' [file]", "Использование: awk [-F разделитель] '{print $N}' [файл]");
      const expression = values[0], paths = values.slice(1);
      try {
        const text = getSources({ args: paths, stdin, session, services }).map((source) => source.text).join("");
        return { stdout: runAwk(text, expression, separator), exitCode: 0 };
      } catch (error) { return fail(error.message, error.message.startsWith("awk supports") ? 2 : 1); }
    }),
    defineCommand("diff", "text", { en: "diff <left> <right>", ru: "diff <файл1> <файл2>" }, ({ args, session, services }) => {
      if (args.length !== 2) return commandError(session, services, "Usage: diff <left> <right>", "Использование: diff <файл1> <файл2>");
      try {
        const left = readSources([args[0]], "", services.vfs, session)[0].text;
        const right = readSources([args[1]], "", services.vfs, session)[0].text;
        if (left === right) return { stdout: "", exitCode: 0 };
        const a = linesOf(left), b = linesOf(right);
        const output = [];
        const length = Math.max(a.length, b.length);
        for (let index = 0; index < length; index += 1) {
          if (a[index] === b[index]) output.push(` ${a[index]}`);
          else {
            if (a[index] !== undefined) output.push(`-${a[index]}`);
            if (b[index] !== undefined) output.push(`+${b[index]}`);
          }
        }
        return { stdout: `${output.join("\n")}\n`, exitCode: 1 };
      } catch (error) { return fail(error.message); }
    }),
    defineCommand("cmp", "text", { en: "cmp <left> <right>", ru: "cmp <файл1> <файл2>" }, ({ args, session, services }) => {
      if (args.length !== 2) return commandError(session, services, "Usage: cmp <left> <right>", "Использование: cmp <файл1> <файл2>");
      try {
        const [left, right] = args.map((path) => readSources([path], "", services.vfs, session)[0].text);
        return left === right ? { stdout: "", exitCode: 0 } : { stdout: "Files differ\n", exitCode: 1 };
      } catch (error) { return fail(error.message); }
    }),
    defineCommand("tee", "text", { en: "tee [-a] <file...>", ru: "tee [-a] <файл...>" }, ({ args, stdin, session, services }) => {
      const append = args.includes("-a");
      const paths = args.filter((arg) => arg !== "-a");
      if (!paths.length || args.some((arg) => arg.startsWith("-") && arg !== "-a")) return commandError(session, services, "Usage: tee [-a] <file...>", "Использование: tee [-a] <файл...>");
      try {
        for (const path of paths) writeFile(services.vfs, path, stdin, append, session);
        return { stdout: stdin, exitCode: 0 };
      } catch (error) { return fail(error.message); }
    }),
    defineCommand("strings", "text", { en: "strings [-n length] [file]", ru: "strings [-n длина] [файл]" }, ({ args, stdin, session, services }) => {
      const { count, args: paths } = parseNumberOption(args, "-n", 4);
      try {
        const text = getSources({ args: paths, stdin, session, services }).map((source) => source.text).join("");
        const matches = text.match(new RegExp(`[\\x20-\\x7e]{${count},}`, "g")) ?? [];
        return { stdout: matches.length ? `${matches.join("\n")}\n` : "", exitCode: 0 };
      } catch (error) { return fail(error.message); }
    }),
    defineCommand("xxd", "text", { en: "xxd [-p] [file]", ru: "xxd [-p] [файл]" }, ({ args, stdin, session, services }) => {
      const plain = args.includes("-p");
      const paths = args.filter((arg) => arg !== "-p");
      if (paths.some((arg) => arg.startsWith("-"))) return commandError(session, services, "xxd: unsupported option", "xxd: неподдерживаемый параметр");
      try { return { stdout: hexDump(getSources({ args: paths, stdin, session, services }).map((source) => source.text).join(""), plain), exitCode: 0 }; }
      catch (error) { return fail(error.message); }
    }),
    defineCommand("hexdump", "text", { en: "hexdump -C [file]", ru: "hexdump -C [файл]" }, ({ args, stdin, session, services }) => {
      const paths = args.filter((arg) => arg !== "-C");
      if (args.some((arg) => arg.startsWith("-") && arg !== "-C")) return commandError(session, services, "hexdump supports -C only", "hexdump поддерживает только -C");
      try { return { stdout: hexDump(getSources({ args: paths, stdin, session, services }).map((source) => source.text).join("")), exitCode: 0 }; }
      catch (error) { return fail(error.message); }
    }),
    defineCommand("base64", "text", { en: "base64 [-d] [file]", ru: "base64 [-d] [файл]" }, ({ args, stdin, session, services }) => {
      const decode = args.includes("-d") || args.includes("--decode");
      const paths = args.filter((arg) => !["-d", "--decode"].includes(arg));
      if (paths.some((arg) => arg.startsWith("-"))) return commandError(session, services, "base64: unsupported option", "base64: неподдерживаемый параметр");
      try {
        const text = getSources({ args: paths, stdin, session, services }).map((source) => source.text).join("");
        const output = decode ? new TextDecoder().decode(base64ToBytes(text)) : bytesToBase64(new TextEncoder().encode(text));
        return { stdout: `${output}\n`, exitCode: 0 };
      } catch (error) { return fail(error.message); }
    }),
    defineCommand("sha256sum", "text", { en: "sha256sum [file...]", ru: "sha256sum [файл...]" }, async ({ args, stdin, session, services }) => {
      try {
        if (!globalThis.crypto?.subtle) throw new Error("Web Crypto SHA-256 is unavailable in this browser.");
        const sources = getSources({ args, stdin, session, services });
        const results = await Promise.all(sources.map(async (source) => {
          const digest = new Uint8Array(await globalThis.crypto.subtle.digest("SHA-256", new TextEncoder().encode(source.text)));
          const hash = [...digest].map((byte) => byte.toString(16).padStart(2, "0")).join("");
          return `${hash}  ${source.name}`;
        }));
        return { stdout: `${results.join("\n")}\n`, exitCode: 0 };
      } catch (error) { return fail(error.message); }
    }),
    defineCommand("md5sum", "text", { en: "md5sum [file...]", ru: "md5sum [файл...]" }, ({ args, stdin, session, services }) => {
      try {
        const sources = getSources({ args, stdin, session, services });
        return { stdout: `${sources.map((source) => `${md5Hex(source.text)}  ${source.name}`).join("\n")}\n`, exitCode: 0 };
      } catch (error) { return fail(error.message); }
    }),
    defineCommand("echo", "text", { en: "echo [-n] [text...]", ru: "echo [-n] [текст...]" }, ({ args }) => {
      const newline = args[0] !== "-n";
      const values = newline ? args : args.slice(1);
      return { stdout: `${values.join(" ")}${newline ? "\n" : ""}`, exitCode: 0 };
    }),
    defineCommand("printf", "text", { en: "printf <format> [argument...]", ru: "printf <формат> [аргумент...]" }, ({ args, session, services }) => {
      if (!args.length) return { stdout: "", exitCode: 0 };
      const format = args[0];
      let argIndex = 1;
      let output = "";
      for (let index = 0; index < format.length; index += 1) {
        if (format[index] === "\\") {
          const escape = format[index + 1];
          const simple = { n: "\n", t: "\t", r: "\r", "\\": "\\", "0": "\0" };
          if (simple[escape] !== undefined) { output += simple[escape]; index += 1; }
          else if (escape === "x" && /^[0-9a-fA-F]{2}/.test(format.slice(index + 2, index + 4))) { output += String.fromCharCode(Number.parseInt(format.slice(index + 2, index + 4), 16)); index += 3; }
          else output += "\\";
          continue;
        }
        if (format[index] === "%") {
          const specifier = format[index + 1];
          if (specifier === "%") { output += "%"; index += 1; continue; }
          if (["s", "d", "i", "c"].includes(specifier)) {
            const value = args[argIndex++] ?? "";
            output += specifier === "d" || specifier === "i" ? String(Number.parseInt(value, 10) || 0) : specifier === "c" ? [...value][0] ?? "" : value;
            index += 1;
            continue;
          }
          return commandError(session, services, `printf: unsupported format %${specifier ?? ""}`, `printf: неподдерживаемый формат %${specifier ?? ""}`);
        }
        output += format[index];
      }
      return { stdout: output, exitCode: 0 };
    }),
  ];
}
