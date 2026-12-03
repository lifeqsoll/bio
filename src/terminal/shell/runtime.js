import { parseShell } from "./parser.js";
import { shellMessage, resolveShellLocale } from "./messages.js";

const DEFAULT_LIMITS = Object.freeze({
  maxCommands: 64,
  maxPipelineDepth: 16,
  maxOutputBytes: 256 * 1024,
});

function asCommandMap(registry) {
  if (registry instanceof Map) return new Map(registry);
  const commands = Array.isArray(registry) ? registry : Object.values(registry ?? {});
  return new Map(commands.filter((item) => item && typeof item.name === "string").map((item) => [item.name, item]));
}

function normalizeResult(result) {
  if (typeof result === "string") return { stdout: result, stderr: "", exitCode: 0 };
  return {
    stdout: typeof result?.stdout === "string" ? result.stdout : "",
    stderr: typeof result?.stderr === "string" ? result.stderr : "",
    exitCode: Number.isInteger(result?.exitCode) ? result.exitCode : 0,
  };
}

function byteLength(value) {
  return new TextEncoder().encode(value).byteLength;
}

function truncateUtf8(value, limit) {
  const bytes = new TextEncoder().encode(value);
  if (bytes.byteLength <= limit) return value;
  let end = Math.max(0, Math.min(limit, bytes.byteLength));
  const decoder = new TextDecoder("utf-8", { fatal: true });
  while (end > 0) {
    try { return decoder.decode(bytes.slice(0, end)); }
    catch { end -= 1; }
  }
  return "";
}

function abortError() {
  const error = new Error("Operation interrupted.");
  error.name = "AbortError";
  return error;
}

function runCancellable(value, signal) {
  if (!signal) return Promise.resolve(value);
  if (signal.aborted) return Promise.reject(signal.reason ?? abortError());
  return new Promise((resolve, reject) => {
    const onAbort = () => reject(signal.reason ?? abortError());
    signal.addEventListener("abort", onAbort, { once: true });
    Promise.resolve(value).then(resolve, reject).finally(() => signal.removeEventListener("abort", onAbort));
  });
}

function globRegex(pattern) {
  let source = "^";
  for (let index = 0; index < pattern.length; index += 1) {
    const char = pattern[index];
    if (char === "\\" && index + 1 < pattern.length) {
      source += char.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + pattern[index + 1].replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      index += 1;
    } else if (char === "*") source += ".*";
    else if (char === "?") source += ".";
    else if (char === "[" && pattern.indexOf("]", index + 1) > index + 1) {
      const end = pattern.indexOf("]", index + 1);
      let range = pattern.slice(index + 1, end);
      if (range.startsWith("!")) range = `^${range.slice(1)}`;
      source += `[${range.replace(/\\/g, "\\\\")}]`;
      index = end;
    } else source += char.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }
  return new RegExp(`${source}$`);
}

function hasActiveGlob(pattern) {
  let escaped = false;
  for (const char of pattern) {
    if (escaped) { escaped = false; continue; }
    if (char === "\\") { escaped = true; continue; }
    if (char === "*" || char === "?" || char === "[") return true;
  }
  return false;
}

function unescapeGlobLiteral(pattern) {
  return pattern.replace(/\\([*?\[\]\\])/g, "$1");
}

function expandGlobToken(value, tokenMeta, session, vfs) {
  if (!tokenMeta?.glob || !vfs) return [value];
  const pattern = tokenMeta.globPattern ?? value;
  const absolute = value.startsWith("/");
  const originalSegments = pattern.split("/").filter(Boolean);
  let entries = [{ path: absolute ? "/" : session.cwd, shown: "" }];
  for (const segmentPattern of originalSegments) {
    const active = hasActiveGlob(segmentPattern);
    const matches = [];
    for (const entry of entries) {
      const candidates = active
        ? vfs.list(entry.path, { all: true }).filter((item) => globRegex(segmentPattern).test(item.name))
        : (() => {
          const name = unescapeGlobLiteral(segmentPattern);
          const path = entry.path === "/" ? `/${name}` : `${entry.path}/${name}`;
          const stat = vfs.stat(path);
          return stat ? [{ name, type: stat.type }] : [];
        })();
      for (const item of candidates) {
        const path = entry.path === "/" ? `/${item.name}` : `${entry.path}/${item.name}`;
        const shown = absolute ? path : `${entry.shown ? `${entry.shown}/` : ""}${item.name}`;
        matches.push({ path, shown, type: item.type });
      }
    }
    entries = matches;
    if (!entries.length) return [value];
  }
  return entries.map((entry) => {
    if (absolute) return entry.path;
    return value.startsWith("./") ? `./${entry.shown}` : entry.shown;
  });
}

function resolveVirtualPath(input, session, vfs) {
  if (input === "~") return session.env.HOME;
  if (input.startsWith("~/")) return `${session.env.HOME}/${input.slice(2)}`;
  return vfs?.normalize ? vfs.normalize(input, session.cwd) : input;
}

function completePath(partial, session, vfs) {
  if (!vfs) return [];
  const slash = partial.lastIndexOf("/");
  const hasDirectoryPart = slash >= 0;
  let directoryInput;
  let prefix;
  if (hasDirectoryPart) {
    directoryInput = partial.slice(0, slash) || (partial.startsWith("/") ? "/" : ".");
    prefix = partial.slice(slash + 1);
  } else {
    directoryInput = ".";
    prefix = partial;
  }
  const directory = resolveVirtualPath(directoryInput, session, vfs);
  let entries;
  try { entries = vfs.list(directory, { all: true }); } catch { return []; }
  return entries
    .filter((entry) => entry.name.startsWith(prefix))
    .filter((entry) => prefix.startsWith(".") || !entry.name.startsWith("."))
    .map((entry) => {
      const name = `${entry.name}${entry.type === "directory" ? "/" : ""}`;
      return hasDirectoryPart ? `${partial.slice(0, slash + 1)}${name}` : name;
    });
}

export function createShell({ registry = [], services = {}, limits = {} } = {}) {
  const commandRegistry = asCommandMap(registry);
  const bounds = { ...DEFAULT_LIMITS, ...limits };
  const vfs = services.vfs;

  const execute = async (input, session, signal, { recordHistory = true, onOutput } = {}) => {
    if (!session) throw new TypeError("A shell session is required.");
    if (recordHistory && typeof input === "string" && input.trim() && input.length <= 16_384) {
      session.history.push(input);
      if (session.history.length > 1_000) session.history.splice(0, session.history.length - 1_000);
    }
    const parsed = parseShell(input, { env: session.env, cwd: session.cwd, aliases: session.aliases });
    if (parsed.error) {
      const stderr = shellMessage(session, "parseError", parsed.error);
      session.lastExitCode = 2;
      return { stdout: "", stderr: `${stderr}\n`, exitCode: 2 };
    }
    if (!parsed.chains.length) return { stdout: "", stderr: "", exitCode: session.lastExitCode };

    const totalCommands = parsed.chains.reduce((count, chain) => count + chain.pipeline.length, 0);
    if (totalCommands > bounds.maxCommands) {
      session.lastExitCode = 2;
      return { stdout: "", stderr: shellMessage(session, "commandLimit"), exitCode: 2 };
    }
    if (parsed.chains.some((chain) => chain.pipeline.length > bounds.maxPipelineDepth)) {
      session.lastExitCode = 2;
      return { stdout: "", stderr: shellMessage(session, "pipelineLimit"), exitCode: 2 };
    }

    let stdout = "";
    let stderr = "";
    let exitCode = session.lastExitCode;
    let outputTruncated = false;

    const append = (out = "", err = "") => {
      if (outputTruncated) return;
      const candidateOut = stdout + out;
      const candidateErr = stderr + err;
      if (byteLength(candidateOut) + byteLength(candidateErr) <= bounds.maxOutputBytes) {
        stdout = candidateOut;
        stderr = candidateErr;
        if (onOutput) {
          try {
            if (out) onOutput(out, { stream: "stdout" });
            if (err) onOutput(err, { stream: "stderr" });
          } catch { /* terminal output observers cannot change shell results */ }
        }
        return;
      }
      const notice = shellMessage(session, "outputLimit");
      const noticeBytes = byteLength(notice);
      const available = Math.max(0, bounds.maxOutputBytes - Math.min(bounds.maxOutputBytes, noticeBytes));
      stdout = truncateUtf8(candidateOut, available);
      stderr = truncateUtf8(notice, bounds.maxOutputBytes - byteLength(stdout));
      if (onOutput) {
        try {
          if (stdout) onOutput(stdout, { stream: "stdout" });
          if (stderr) onOutput(stderr, { stream: "stderr" });
        } catch { /* terminal output observers cannot change shell results */ }
      }
      outputTruncated = true;
    };

    for (const chain of parsed.chains) {
      if (signal?.aborted) {
        append("", shellMessage(session, "interrupted"));
        exitCode = 130;
        break;
      }
      if (chain.operator === "&&" && exitCode !== 0) continue;
      if (chain.operator === "||" && exitCode === 0) continue;

      let pipelineInput = "";
      let pipelineError = "";
      let pipelineExitCode = 0;
      for (let index = 0; index < chain.pipeline.length; index += 1) {
        const commandNode = chain.pipeline[index];
        if (signal?.aborted) {
          pipelineError += shellMessage(session, "interrupted");
          pipelineExitCode = 130;
          break;
        }
        const commandName = commandNode.argv[0];
        const commandRecord = commandRegistry.get(commandName);
        if (!commandRecord) {
          pipelineError += `${shellMessage(session, "unknownCommand", commandName)}\n`;
          pipelineExitCode = 127;
          pipelineInput = "";
          continue;
        }

        let stdin = pipelineInput;
        try {
          if (commandNode.stdinPath !== null) {
            if (vfs?.access && !vfs.access(commandNode.stdinPath, { read: true }, session.cwd, { uid: session.env.USER, gid: "users" })) {
              throw new Error(`Permission denied: ${commandNode.stdinPath}`);
            }
            stdin = vfs.readFile(commandNode.stdinPath, session.cwd);
          }
        } catch (error) {
          pipelineError += `${shellMessage(session, "fileError", error.message)}\n`;
          pipelineExitCode = 1;
          pipelineInput = "";
          continue;
        }

        const args = [];
        for (let argIndex = 1; argIndex < commandNode.argv.length; argIndex += 1) {
          const expanded = expandGlobToken(commandNode.argv[argIndex], commandNode.tokenMeta[argIndex], session, vfs);
          args.push(...expanded);
        }

        let result;
        try {
          const commandServices = {
            ...services,
            commandRegistry,
            outputLocale: resolveShellLocale,
            streamOutput: onOutput,
            executeNested: (nestedInput, nestedSession = session, nestedSignal = signal, nestedOutput) => execute(
              nestedInput,
              nestedSession,
              nestedSignal,
              { recordHistory: false, onOutput: nestedOutput },
            ),
          };
          const running = Promise.resolve().then(() => commandRecord.run({
            args, stdin, session, services: commandServices, signal,
          }));
          result = normalizeResult(await runCancellable(running, signal));
        } catch (error) {
          if (signal?.aborted || error?.name === "AbortError") {
            result = { stdout: "", stderr: shellMessage(session, "interrupted"), exitCode: 130 };
          } else {
            result = { stdout: "", stderr: `${shellMessage(session, "commandError", error?.message ?? String(error))}\n`, exitCode: 1 };
          }
        }

        pipelineError += result.stderr;
        pipelineExitCode = result.exitCode;
        pipelineInput = result.stdout;
        if (commandNode.stdoutPath !== null) {
          try {
            const path = commandNode.stdoutPath;
            const existingTarget = vfs.stat(path, session.cwd);
            const permissionPath = existingTarget ? path : (vfs.normalize(path, session.cwd).replace(/\/[^/]+$/, "") || "/");
            if (vfs?.access && !vfs.access(permissionPath, { write: true, ...(existingTarget ? {} : { execute: true }) }, session.cwd, { uid: session.env.USER, gid: "users" })) {
              throw new Error(`Permission denied: ${path}`);
            }
            const existing = commandNode.append ? vfs.stat(path, session.cwd) : null;
            const previous = existing?.type === "file" ? vfs.readFile(path, session.cwd) : "";
            vfs.writeFile(path, `${previous}${result.stdout}`, { cwd: session.cwd });
            pipelineInput = "";
          } catch (error) {
            pipelineError += `${shellMessage(session, "fileError", error.message)}\n`;
            pipelineExitCode = 1;
          }
        }
        if (session.exitRequested) break;
      }
      append(pipelineInput, pipelineError);
      exitCode = pipelineExitCode;
      session.lastExitCode = exitCode;
      if (outputTruncated) break;
      if (exitCode === 130) break;
      if (session.exitRequested) break;
    }

    session.lastExitCode = exitCode;
    return { stdout, stderr, exitCode };
  };

  const complete = (line, cursor = line.length, session) => {
    if (!session || typeof line !== "string") return [];
    const beforeCursor = line.slice(0, Math.max(0, Math.min(cursor, line.length)));
    const segment = beforeCursor.split(/[;&|\n]/).at(-1) ?? "";
    const startsWithCommand = !segment.trimStart().includes(" ") && !segment.trimStart().includes("\t");
    if (startsWithCommand) {
      const prefix = segment.trimStart();
      return [...commandRegistry.keys()].filter((name) => name.startsWith(prefix)).sort();
    }

    const words = segment.trimStart().split(/\s+/);
    const partial = words.at(-1) ?? "";
    const command = commandRegistry.get(words[0]);
    if (typeof command?.completions === "function" || Array.isArray(command?.completions)) {
      const candidates = typeof command.completions === "function"
        ? command.completions({ args: words.slice(1, -1), partial, session, services })
        : command.completions;
      const list = Array.isArray(candidates) ? candidates : [];
      return list.filter((item) => String(item).startsWith(partial)).map(String).sort();
    }
    return completePath(partial, session, vfs).sort();
  };

  return { execute, complete, registry: commandRegistry, limits: bounds };
}
