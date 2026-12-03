import { defineCommand, fail, localeOf } from "./shared.js";

const MAX_REPEAT = 100;
const MAX_SLEEP_SECONDS = 30;

function optionError(command, locale, detail) {
  return fail(locale === "ru" ? `${command}: ${detail}` : `${command}: ${detail}`, 2);
}

function commandMap(services) {
  const registry = services.commandRegistry;
  if (registry instanceof Map) return registry;
  return new Map((Array.isArray(registry) ? registry : Object.values(registry ?? {})).filter(Boolean).map((item) => [item.name, item]));
}

function helpText(locale, services) {
  const commands = [...commandMap(services).values()].sort((a, b) => a.name.localeCompare(b.name));
  const groups = new Map();
  for (const command of commands) {
    const group = command.group ?? "other";
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group).push(command.name);
  }
  const heading = locale === "ru" ? "Команды Copland OS (только браузерная виртуальная среда)" : "Copland OS commands (browser-local virtual environment only)";
  const lines = [heading];
  for (const [group, names] of groups) lines.push(`\n${group}:\n  ${names.join("  ")}`);
  lines.push(locale === "ru" ? "\nПодробности: man <команда> · <команда> --help" : "\nDetails: man <command> · <command> --help");
  return `${lines.join("\n")}\n`;
}

function envAssignment(argument) {
  const split = argument.indexOf("=");
  if (split <= 0) return null;
  const name = argument.slice(0, split);
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) return null;
  return [name, argument.slice(split + 1)];
}

function testExpression(args, services, session) {
  const values = [...args];
  if (values[0] === "!") return testExpression(values.slice(1), services, session) ? 0 : 1;
  if (!values.length) return 1;
  if (values.length === 1) return values[0] ? 0 : 1;
  if (values.length === 2) {
    const [operator, value] = values;
    if (operator === "-n") return value.length ? 0 : 1;
    if (operator === "-z") return value.length ? 1 : 0;
    if (["-e", "-f", "-d", "-r", "-w", "-x"].includes(operator)) {
      const stat = services.vfs?.stat(value, session.cwd);
      if (!stat) return 1;
      if (operator === "-e") return 0;
      if (operator === "-f") return stat.type === "file" ? 0 : 1;
      if (operator === "-d") return stat.type === "directory" ? 0 : 1;
      const permission = { "-r": "read", "-w": "write", "-x": "execute" }[operator];
      return services.vfs?.access?.(value, { [permission]: true }, session.cwd, { uid: session.env.USER, gid: "users" }) ?? 1 ? 0 : 1;
    }
  }
  if (values.length === 3) {
    const [left, operator, right] = values;
    if (operator === "=") return left === right ? 0 : 1;
    if (operator === "!=") return left !== right ? 0 : 1;
    if (["-eq", "-ne", "-gt", "-ge", "-lt", "-le"].includes(operator)) {
      const a = Number(left); const b = Number(right);
      if (!Number.isFinite(a) || !Number.isFinite(b)) return 2;
      return ({ "-eq": a === b, "-ne": a !== b, "-gt": a > b, "-ge": a >= b, "-lt": a < b, "-le": a <= b })[operator] ? 0 : 1;
    }
  }
  return 2;
}

function cancellableDelay(milliseconds, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) { reject(signal.reason ?? new DOMException("Aborted", "AbortError")); return; }
    const timer = setTimeout(done, milliseconds);
    function done() { signal?.removeEventListener("abort", abort); resolve(); }
    function abort() { clearTimeout(timer); signal.removeEventListener("abort", abort); reject(signal.reason ?? new DOMException("Aborted", "AbortError")); }
    signal?.addEventListener("abort", abort, { once: true });
  });
}

function formatCalendar(year, month, locale) {
  const months = locale === "ru"
    ? ["январь", "февраль", "март", "апрель", "май", "июнь", "июль", "август", "сентябрь", "октябрь", "ноябрь", "декабрь"]
    : ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const sundayFirst = locale !== "ru";
  const offset = new Date(year, month - 1, 1).getDay();
  const first = sundayFirst ? offset : (offset + 6) % 7;
  const days = new Date(year, month, 0).getDate();
  const labels = sundayFirst ? "Su Mo Tu We Th Fr Sa" : "Mo Tu We Th Fr Sa Su";
  const cells = [...Array(first).fill("  "), ...Array.from({ length: days }, (_, i) => String(i + 1).padStart(2))];
  const rows = [];
  while (cells.length) rows.push(cells.splice(0, 7).join(" "));
  return `${months[month - 1]} ${year}\n${labels}\n${rows.join("\n")}\n`;
}

export function createShellUtilityCommands() {
  const commands = [];
  const add = (name, en, ru, run, flags = []) => commands.push(defineCommand(name, "shell", { en, ru }, run, { flags }));

  add("help", "help [command] · List browser-local commands", "help [команда] · Список виртуальных команд", ({ args, session, services }) => {
    const locale = localeOf(session, services);
    const map = commandMap(services);
    const record = map.get(args[0]);
    if (args[0] && !record) return fail(locale === "ru" ? `Нет справки для команды: ${args[0]}` : `No help for command: ${args[0]}`, 1);
    if (!record) return { stdout: helpText(locale, services) };
    return { stdout: `${record.name}: ${record.help?.[locale] ?? record.usage?.[locale] ?? record.name}\n` };
  });
  add("man", "man <command> · Show the command manual", "man <команда> · Показать справку команды", ({ args, session, services }) => {
    const locale = localeOf(session, services);
    const record = commandMap(services).get(args[0]);
    if (!record) return fail(locale === "ru" ? `man: нет страницы для ${args[0] ?? ""}` : `man: no manual entry for ${args[0] ?? ""}`, 1);
    const usage = record.usage?.[locale] ?? record.usage?.en ?? record.name;
    const flags = record.flags?.length ? `\n\nOPTIONS\n  ${record.flags.join("\n  ")}` : "";
    return { stdout: `${record.name.toUpperCase()}(1)\n\n${usage}${flags}\n\nThis command runs only inside Copland's browser-local virtual environment.\n` };
  });
  add("apropos", "apropos <keyword> · Search command help", "apropos <слово> · Поиск по справке", ({ args, session, services }) => {
    const query = args.join(" ").toLowerCase();
    const found = [...commandMap(services).values()].filter((record) => `${record.name} ${record.usage?.en} ${record.usage?.ru}`.toLowerCase().includes(query));
    if (!query || !found.length) return fail(localeOf(session, services) === "ru" ? "apropos: совпадений нет" : "apropos: no matching commands", 1);
    return { stdout: `${found.map((item) => `${item.name} - ${item.usage?.[localeOf(session, services)] ?? item.usage?.en}`).join("\n")}\n` };
  });
  add("which", "which <command> · Locate a registered command", "which <команда> · Найти зарегистрированную команду", ({ args, session, services }) => {
    const name = session.aliases[args[0]] ? args[0] : args[0];
    if (!commandMap(services).has(name) && !session.aliases[name]) return fail(`${name}: not found`, 1);
    return { stdout: `${session.aliases[name] ? "alias" : "/bin"}/${name}\n` };
  });
  add("whereis", "whereis <command> · Show its virtual registry location", "whereis <команда> · Показать положение в виртуальном реестре", ({ args, services }) => ({ stdout: commandMap(services).has(args[0]) ? `${args[0]}: /bin/${args[0]}\n` : `${args[0]}:\n`, exitCode: commandMap(services).has(args[0]) ? 0 : 1 }));
  add("type", "type <command> · Describe a command or alias", "type <команда> · Описать команду или alias", ({ args, session, services }) => {
    const name = args[0];
    if (session.aliases[name]) return { stdout: `${name} is aliased to '${session.aliases[name]}'\n` };
    return commandMap(services).has(name) ? { stdout: `${name} is a Copland shell command\n` } : fail(`${name}: not found`, 1);
  });
  add("alias", "alias [name=value] · List or define a session alias", "alias [имя=значение] · Показать или задать alias сессии", ({ args, session }) => {
    if (!args.length) return { stdout: `${Object.entries(session.aliases).sort().map(([name, value]) => `alias ${name}='${value.replaceAll("'", "'\\''")}'`).join("\n")}${Object.keys(session.aliases).length ? "\n" : ""}` };
    const assignment = envAssignment(args[0]);
    if (!assignment || args.length > 1) return fail("alias: expected NAME=COMMAND", 2);
    session.aliases[assignment[0]] = assignment[1];
    return { stdout: "" };
  });
  add("unalias", "unalias <name> · Remove a session alias", "unalias <имя> · Удалить alias сессии", ({ args, session }) => {
    if (args.includes("-a")) { session.aliases = {}; return { stdout: "" }; }
    if (!session.aliases[args[0]]) return fail(`unalias: ${args[0]}: not found`, 1);
    delete session.aliases[args[0]];
    return { stdout: "" };
  }, ["-a"]);
  add("history", "history · Show this session's command history", "history · Показать историю этой сессии", ({ session }) => ({ stdout: session.history.map((line, index) => `${String(index + 1).padStart(4)}  ${line}`).join("\n") + (session.history.length ? "\n" : "") }));
  add("env", "env · List session-local environment variables", "env · Показать переменные среды сессии", ({ session }) => ({ stdout: Object.entries(session.env).sort(([a], [b]) => a.localeCompare(b)).map(([key, value]) => `${key}=${value}`).join("\n") + "\n" }));
  add("printenv", "printenv [name] · Print environment variables", "printenv [имя] · Показать переменные среды", ({ args, session }) => args.length ? (args[0] in session.env ? { stdout: `${session.env[args[0]]}\n` } : { stdout: "", exitCode: 1 }) : { stdout: Object.entries(session.env).map(([key, value]) => `${key}=${value}`).join("\n") + "\n" });
  add("export", "export NAME=VALUE [NAME=VALUE] · Set session-local variables", "export ИМЯ=ЗНАЧЕНИЕ · Задать переменные сессии", ({ args, session }) => {
    if (!args.length) return { stdout: Object.entries(session.env).sort().map(([key, value]) => `declare -x ${key}=${JSON.stringify(value)}`).join("\n") + "\n" };
    for (const arg of args) {
      const assignment = envAssignment(arg);
      if (!assignment) return fail(`export: invalid assignment: ${arg}`, 2);
      session.env[assignment[0]] = assignment[1];
    }
    return { stdout: "" };
  });
  add("unset", "unset <name> · Remove a session-local variable", "unset <имя> · Удалить переменную сессии", ({ args, session }) => {
    for (const name of args) {
      if (["HOME", "USER", "PATH", "SHELL"].includes(name)) return fail(`unset: ${name} is protected in this virtual shell`, 1);
      delete session.env[name];
    }
    return { stdout: "" };
  });
  add("clear", "clear · Clear the terminal display", "clear · Очистить экран терминала", () => ({ stdout: "\x1b[2J\x1b[H" }));
  add("reset", "reset · Reset terminal display and styles", "reset · Сбросить экран и стили терминала", () => ({ stdout: "\x1b[0m\x1b[2J\x1b[H" }));
  add("sleep", "sleep <seconds> · Wait up to 30 seconds; Ctrl+C cancels", "sleep <секунды> · Ожидание до 30 секунд; Ctrl+C отменяет", async ({ args, signal }) => {
    const seconds = Number(args[0]);
    if (!Number.isFinite(seconds) || seconds < 0 || seconds > MAX_SLEEP_SECONDS) return fail(`sleep: duration must be between 0 and ${MAX_SLEEP_SECONDS} seconds`, 2);
    await cancellableDelay(seconds * 1000, signal);
    return { stdout: "" };
  });
  add("watch", "watch [-n seconds] <command> · Run up to three cancellable local snapshots", "watch [-n секунды] <команда> · До трёх отменяемых локальных снимков", async ({ args, session, signal, services }) => {
    let interval = 2;
    let index = 0;
    if (["-n", "--interval"].includes(args[index])) { interval = Number(args[index + 1]); index += 2; }
    const commandText = args.slice(index).join(" ");
    if (!commandText || /^watch(?:\s|$)/.test(commandText)) return fail("watch: provide a non-watch command", 2);
    if (!Number.isFinite(interval) || interval < 0.1 || interval > MAX_SLEEP_SECONDS) return fail("watch: interval must be 0.1–30 seconds", 2);
    if (typeof services.executeNested !== "function") return fail("watch: nested shell execution is unavailable", 1);
    const outputs = [];
    for (let iteration = 0; iteration < 3; iteration += 1) {
      if (signal?.aborted) return { stdout: "", stderr: "^C\n", exitCode: 130 };
      let snapshot = "";
      const result = await services.executeNested(commandText, session, signal, (chunk) => { snapshot += chunk; });
      if (!snapshot) snapshot = `${result.stdout}${result.stderr}`;
      const block = `--- ${new Date(services.now?.() ?? Date.now()).toLocaleTimeString()} · ${iteration + 1}/3 ---\n${snapshot}`;
      outputs.push(block);
      services.streamOutput?.(block);
      if (result.exitCode !== 0) return { stdout: outputs.join(""), exitCode: result.exitCode };
      if (iteration < 2) await cancellableDelay(interval * 1000, signal);
    }
    return services.streamOutput
      ? { stdout: "", stderr: "watch: completed the bounded three-snapshot preview\n" }
      : { stdout: outputs.join(""), stderr: "watch: completed the bounded three-snapshot preview\n" };
  }, ["-n", "--interval"]);
  add("date", "date [-u] [format] · Show browser-local clock time", "date [-u] [формат] · Показать время браузера", ({ args, services }) => {
    const date = services.now?.() ?? new Date();
    const value = date instanceof Date ? date : new Date(date);
    if (args[0]?.startsWith("+")) return { stdout: `${args[0].slice(1).replaceAll("%Y", String(value.getUTCFullYear())).replaceAll("%m", String(value.getUTCMonth() + 1).padStart(2, "0")).replaceAll("%d", String(value.getUTCDate()).padStart(2, "0")).replaceAll("%H", String(value.getUTCHours()).padStart(2, "0")).replaceAll("%M", String(value.getUTCMinutes()).padStart(2, "0")).replaceAll("%S", String(value.getUTCSeconds()).padStart(2, "0"))}\n` };
    return { stdout: `${args.includes("-u") ? value.toUTCString() : value.toString()}\n` };
  }, ["-u"]);
  add("cal", "cal [month] [year] · Print a local calendar", "cal [месяц] [год] · Показать календарь", ({ args, session, services }) => {
    const now = services.now?.() ?? new Date(); const date = now instanceof Date ? now : new Date(now);
    let month = date.getMonth() + 1; let year = date.getFullYear();
    if (args.length === 1) year = Number(args[0]);
    if (args.length >= 2) { month = Number(args[0]); year = Number(args[1]); }
    if (!Number.isInteger(month) || month < 1 || month > 12 || !Number.isInteger(year) || year < 1 || year > 9999) return fail("cal: expected [month 1..12] [year 1..9999]", 2);
    return { stdout: formatCalendar(year, month, localeOf(session, services)) };
  });
  add("seq", "seq [first [increment]] last · Print at most 100 values", "seq [начало [шаг]] конец · Не более 100 значений", ({ args }) => {
    const values = args.map(Number);
    if (!values.length || values.length > 3 || values.some((number) => !Number.isFinite(number))) return fail("seq: expected [first [increment]] last", 2);
    const [start, step, end] = values.length === 1 ? [1, 1, values[0]] : values.length === 2 ? [values[0], 1, values[1]] : values;
    if (step === 0) return fail("seq: increment must not be zero", 2);
    const output = [];
    for (let current = start; (step > 0 ? current <= end : current >= end) && output.length < MAX_REPEAT; current += step) output.push(String(Number(current.toPrecision(12))));
    const truncated = output.length === MAX_REPEAT && (step > 0 ? start + step * output.length <= end : start + step * output.length >= end);
    return { stdout: output.length ? `${output.join("\n")}\n` : "", stderr: truncated ? "seq: output limited to 100 values\n" : "", exitCode: truncated ? 1 : 0 };
  });
  add("yes", "yes [text] · Print at most 100 lines", "yes [текст] · Не более 100 строк", ({ args }) => ({ stdout: `${Array(MAX_REPEAT).fill(args.join(" ") || "y").join("\n")}\n`, stderr: "yes: output limited to 100 lines\n", exitCode: 1 }));
  add("true", "true · Return success", "true · Успешный код завершения", () => ({ stdout: "", exitCode: 0 }));
  add("false", "false · Return failure", "false · Код ошибки", () => ({ stdout: "", exitCode: 1 }));
  add("test", "test EXPRESSION · Test strings, numbers, or VFS paths", "test ВЫРАЖЕНИЕ · Проверить текст, числа или VFS-путь", ({ args, services, session }) => {
    const exitCode = testExpression(args, services, session);
    return exitCode === 2 ? fail("test: unsupported or invalid expression", 2) : { stdout: "", exitCode };
  });
  add("read", "read NAME · Read piped input into a session variable", "read ИМЯ · Сохранить данные конвейера в переменную", ({ args, stdin, session }) => {
    const name = args[0];
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name ?? "")) return fail("read: expected a variable name", 2);
    if (stdin === "") return fail("read: interactive input is available through the terminal prompt", 1);
    session.env[name] = stdin.replace(/\n$/, "");
    return { stdout: "" };
  });
  add("exit", "exit [status] · End this virtual shell session", "exit [код] · Завершить виртуальную сессию оболочки", ({ args, session }) => {
    const status = args.length ? Number(args[0]) : session.lastExitCode;
    if (!Number.isInteger(status) || status < 0 || status > 255) return fail("exit: status must be 0–255", 2);
    session.exitRequested = true;
    return { stdout: "", exitCode: status };
  });
  return commands;
}
