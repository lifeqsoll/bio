export function defineCommand(name, group, usage, run, { flags = [], completions } = {}) {
  const command = {
    name,
    group,
    usage,
    help: { en: usage.en, ru: usage.ru },
    flags,
    run,
  };
  if (completions) command.completions = completions;
  return command;
}

export function fail(message, exitCode = 1) {
  return { stdout: "", stderr: `${message}\n`, exitCode };
}

export function localeOf(session, services) {
  return services.outputLocale?.(session) ?? (session.locale === "ru" ? "ru" : "en");
}

export function textFor(locale, en, ru) {
  return locale === "ru" ? ru : en;
}

export function checkAccess(vfs, path, options, session) {
  if (typeof vfs.access === "function" && !vfs.access(path, options, session.cwd, { uid: session.env.USER, gid: "users" })) {
    throw new Error(`Permission denied: ${path}`);
  }
}

export function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KiB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MiB`;
}

export function modeString(mode, type = "file") {
  const prefix = type === "directory" ? "d" : type === "symlink" ? "l" : "-";
  let result = prefix;
  for (const shift of [6, 3, 0]) {
    const bits = (mode >> shift) & 0o7;
    result += bits & 0o4 ? "r" : "-";
    result += bits & 0o2 ? "w" : "-";
    result += bits & 0o1 ? "x" : "-";
  }
  return result;
}
