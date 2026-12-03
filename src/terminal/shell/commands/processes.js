import { defineCommand, fail } from "./shared.js";

function processes(services, session) {
  const items = services.getProcesses?.(session) ?? [];
  return Array.isArray(items) ? items : [];
}

function formatProcessTable(items) {
  const header = "PID   APP                     TYPE       STATE       ELAPSED";
  const rows = items.map((item) => `${String(item.pid).padEnd(5)} ${String(item.name).slice(0, 23).padEnd(23)} ${String(item.type).padEnd(10)} ${String(item.status).padEnd(11)} ${Math.floor((item.durationMs ?? 0) / 1000)}s`);
  return `${header}\n${rows.join("\n")}\n`;
}

function processHelpHint() {
  return "Virtual process snapshot · CPU and host memory are not queried.\n";
}

function jobIndex(specifier, session) {
  const id = String(specifier ?? "").replace(/^%/, "");
  return session.jobs.findIndex((job, index) => String(job.id ?? index + 1) === id || String(job.pid) === id);
}

export function createProcessCommands() {
  const commands = [];
  const add = (name, en, ru, run, flags = []) => commands.push(defineCommand(name, "processes", { en, ru }, run, { flags }));
  add("ps", "ps [aux] · List Copland virtual windows and jobs", "ps [aux] · Показать виртуальные окна и задачи Copland", ({ session, services }) => ({ stdout: formatProcessTable(processes(services, session)) }));
  add("top", "top · Show a virtual process snapshot", "top · Снимок виртуальных процессов", ({ session, services }) => ({ stdout: `COPLAND VIRTUAL PROCESSES · q returns to shell\n${formatProcessTable(processes(services, session))}${processHelpHint()}` }));
  add("htop", "htop · Alias for the virtual process snapshot", "htop · Снимок виртуальных процессов", ({ session, services }) => ({ stdout: `COPLAND VIRTUAL PROCESSES\n${formatProcessTable(processes(services, session))}${processHelpHint()}` }));
  add("btop", "btop · Alias for the virtual process snapshot", "btop · Снимок виртуальных процессов", ({ session, services }) => ({ stdout: `COPLAND VIRTUAL PROCESSES\n${formatProcessTable(processes(services, session))}${processHelpHint()}` }));
  add("pstree", "pstree · Show the virtual window tree", "pstree · Дерево виртуальных окон", ({ session, services }) => {
    const rows = processes(services, session).map((item, index) => `${index === processes(services, session).length - 1 ? "└─" : "├─"}${item.name} (${item.pid}) [${item.status}]`);
    return { stdout: `copland (browser-local)\n${rows.map((row) => `  ${row}`).join("\n")}\n` };
  });
  add("pgrep", "pgrep [-f] pattern · Find a virtual process by application name", "pgrep [-f] шаблон · Найти виртуальный процесс по приложению", ({ args, session, services }) => {
    const pattern = args.filter((arg) => arg !== "-f").join(" ").toLowerCase();
    const found = processes(services, session).filter((item) => `${item.name} ${item.appId}`.toLowerCase().includes(pattern));
    return { stdout: found.map((item) => item.pid).join("\n") + (found.length ? "\n" : ""), exitCode: found.length ? 0 : 1 };
  }, ["-f"]);
  add("kill", "kill [-SIGNAL] PID · Close a registered Copland window/job only", "kill [-SIGNAL] PID · Закрыть только окно/задачу Copland", ({ args, session, services }) => {
    if (args.length === 1 && args[0] === "-l") return { stdout: "HUP INT QUIT KILL TERM\n" };
    const pidArg = args.find((arg) => /^\d+$/.test(arg));
    if (!pidArg) return fail("kill: expected a registered virtual PID", 2);
    const pid = Number(pidArg);
    const process = processes(services, session).find((item) => item.pid === pid);
    if (process) {
      if (typeof services.closeProcess !== "function") return fail("kill: virtual window action is unavailable", 1);
      services.closeProcess(process.windowId);
      services.systemLog?.append?.({ channel: "WINDOW", severity: "warn", source: "kill", pid, message: `Virtual process ${process.name} closed by shell.` });
      return { stdout: `Closed Copland window process ${pid} (${process.name}).\n` };
    }
    const job = session.jobs.find((item) => item.pid === pid);
    if (job) {
      services.cancelJob?.(job.id);
      session.jobs = session.jobs.filter((item) => item !== job);
      return { stdout: `Stopped virtual job ${pid}.\n` };
    }
    return fail(`kill: ${pid}: not a registered virtual process (host PIDs are unavailable)`, 1);
  }, ["-l", "-TERM", "-INT", "-KILL"]);
  add("jobs", "jobs [-l] · List virtual foreground/background jobs", "jobs [-l] · Показать виртуальные фоновые задачи", ({ session }) => ({ stdout: session.jobs.map((job, index) => `[${job.id ?? index + 1}] ${job.state ?? "running"} ${job.command ?? "virtual task"}${job.pid ? ` (${job.pid})` : ""}`).join("\n") + (session.jobs.length ? "\n" : "") }));
  for (const name of ["fg", "bg"]) add(name, `${name} [%job] · Resume a registered virtual job`, `${name} [%задача] · Возобновить виртуальную задачу`, ({ args, session }) => {
    const index = jobIndex(args[0] ?? "%1", session);
    if (index < 0) return fail(`${name}: no such virtual job`, 1);
    session.jobs[index].state = name === "bg" ? "running in background" : "foreground";
    return { stdout: `${session.jobs[index].command ?? "virtual task"}\n` };
  });
  add("nice", "nice [-n priority] PID · Set virtual job priority (-20..19)", "nice [-n приоритет] PID · Задать приоритет виртуальной задачи", ({ args, session }) => {
    const priorityIndex = args.indexOf("-n");
    const priority = Number(priorityIndex >= 0 ? args[priorityIndex + 1] : 10);
    const pid = Number(args.at(-1));
    if (!Number.isInteger(priority) || priority < -20 || priority > 19 || !session.jobs.some((job) => job.pid === pid)) return fail("nice: use a registered virtual job PID and priority -20..19", 2);
    session.priorities ??= {};
    session.priorities[pid] = priority;
    return { stdout: `priority ${priority} set for virtual job ${pid}\n` };
  }, ["-n"]);
  add("renice", "renice priority PID · Change virtual job priority (-20..19)", "renice приоритет PID · Изменить приоритет виртуальной задачи", ({ args, session }) => {
    const [priority, pid] = args.map(Number);
    if (!Number.isInteger(priority) || priority < -20 || priority > 19 || !session.jobs.some((job) => job.pid === pid)) return fail("renice: use a registered virtual job PID and priority -20..19", 2);
    session.priorities ??= {};
    session.priorities[pid] = priority;
    return { stdout: `priority ${priority} set for virtual job ${pid}\n` };
  });
  return commands;
}
