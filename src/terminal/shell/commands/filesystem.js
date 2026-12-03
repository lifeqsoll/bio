import { defineCommand, fail, localeOf, textFor, checkAccess, formatBytes, modeString } from "./shared.js";
import { HOME_PATH } from "../../../filesystem/seed.js";

function usageError(session, services, en, ru) {
  return fail(textFor(localeOf(session, services), en, ru), 2);
}

function pathInfo(vfs, input, session) {
  return vfs.stat(input, session.cwd);
}

function parentPath(vfs, input, session) {
  const resolved = vfs.normalize(input, session.cwd);
  const index = resolved.lastIndexOf("/");
  return index <= 0 ? "/" : resolved.slice(0, index);
}

function requireWriteAccess(vfs, input, session) {
  const info = pathInfo(vfs, input, session);
  if (info) checkAccess(vfs, input, { write: true }, session);
  else checkAccess(vfs, parentPath(vfs, input, session), { write: true, execute: true }, session);
}

function formatSize(size, human) {
  if (!human) return String(size);
  return formatBytes(size);
}

function parseNamePattern(pattern) {
  let source = "^";
  for (const char of pattern) {
    if (char === "*") source += ".*";
    else if (char === "?") source += ".";
    else source += char.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }
  return new RegExp(`${source}$`);
}

function walk(vfs, root, { all = true, maxDepth = 16, includeRoot = true, session } = {}) {
  const results = [];
  const visit = (path, depth) => {
    const info = vfs.stat(path);
    if (!info) return;
    if (includeRoot || depth > 0) results.push({ ...info, depth });
    if (info.type !== "directory" || depth >= maxDepth) return;
    checkAccess(vfs, path, { read: true, execute: true }, session);
    for (const child of vfs.list(path, { all })) visit(child.path, depth + 1);
  };
  visit(root, 0);
  return results;
}

export function createFilesystemCommands() {
  return [
    defineCommand("pwd", "filesystem", { en: "pwd", ru: "pwd" }, ({ session }) => ({ stdout: `${session.cwd}\n`, exitCode: 0 })),
    defineCommand("cd", "filesystem", { en: "cd [directory]", ru: "cd [каталог]" }, ({ args, session, services }) => {
      const vfs = services.vfs;
      if (args.length > 1) return usageError(session, services, "Usage: cd [directory]", "Использование: cd [каталог]");
      const target = args[0] === "-" ? session.previousCwd : args[0] ?? session.env.HOME;
      if (!target) return fail(textFor(localeOf(session, services), "cd: previous directory is not set", "cd: предыдущий каталог не задан"));
      try {
        const resolved = vfs.realpath(target, session.cwd);
        const info = vfs.stat(resolved);
        if (info?.type !== "directory") throw new Error(`Not a directory: ${target}`);
        checkAccess(vfs, resolved, { execute: true }, session);
        session.previousCwd = session.cwd;
        session.cwd = resolved;
        session.env.PWD = resolved;
        return { stdout: args[0] === "-" ? `${resolved}\n` : "", exitCode: 0 };
      } catch (error) {
        return fail(error.message);
      }
    }),
    defineCommand("ls", "filesystem", { en: "ls [-lah] [path]", ru: "ls [-lah] [путь]" }, ({ args, session, services }) => {
      const vfs = services.vfs;
      const flags = { all: false, long: false, human: false };
      const paths = [];
      for (const arg of args) {
        if (arg.startsWith("-") && arg !== "-") {
          if (arg === "--all") flags.all = true;
          else if (arg === "--long") flags.long = true;
          else if (arg === "--help") return { stdout: `${textFor(localeOf(session, services), "Usage: ls [-lah] [path]", "Использование: ls [-lah] [путь]")}\n`, exitCode: 0 };
          else {
            for (const flag of arg.slice(1)) {
              if (flag === "a") flags.all = true;
              else if (flag === "l") flags.long = true;
              else if (flag === "h") flags.human = true;
              else return usageError(session, services, `ls: unsupported option -${flag}`, `ls: неподдерживаемый параметр -${flag}`);
            }
          }
        } else paths.push(arg);
      }
      if (paths.length > 1) return usageError(session, services, "ls: one path is supported per invocation", "ls: за один вызов поддерживается один путь");
      const target = paths[0] ?? session.cwd;
      try {
        const info = vfs.stat(target, session.cwd);
        if (!info) throw new Error(`No such file or directory: ${target}`);
        if (info.type !== "directory") {
          checkAccess(vfs, target, { read: true }, session);
          return { stdout: `${info.name}\n`, exitCode: 0 };
        }
        checkAccess(vfs, target, { read: true, execute: true }, session);
        const entries = vfs.list(target, { all: flags.all }, session.cwd);
        const output = entries.map((entry) => flags.long
          ? `${modeString(entry.mode, entry.type)} ${entry.uid}:${entry.gid} ${formatSize(entry.size, flags.human).padStart(7)} ${entry.name}${entry.type === "directory" ? "/" : entry.type === "symlink" ? ` -> ${entry.target}` : ""}`
          : `${entry.name}${entry.type === "directory" ? "/" : entry.type === "symlink" ? "@" : ""}`);
        return { stdout: `${output.length ? `${output.join("\n")}\n` : ""}`, exitCode: 0 };
      } catch (error) {
        return fail(error.message);
      }
    }, { flags: ["-a", "-l", "-h"] }),
    defineCommand("tree", "filesystem", { en: "tree [-L depth] [path]", ru: "tree [-L глубина] [путь]" }, ({ args, session, services }) => {
      const vfs = services.vfs;
      let depth = 16;
      let target = session.cwd;
      for (let index = 0; index < args.length; index += 1) {
        if (args[index] === "-L" || args[index] === "--level") {
          depth = Number(args[index + 1]);
          index += 1;
        } else if (args[index].startsWith("-")) return usageError(session, services, `tree: unsupported option ${args[index]}`, `tree: неподдерживаемый параметр ${args[index]}`);
        else target = args[index];
      }
      if (!Number.isInteger(depth) || depth < 1 || depth > 16) return usageError(session, services, "tree: depth must be between 1 and 16", "tree: глубина должна быть от 1 до 16");
      try {
        const root = vfs.realpath(target, session.cwd);
        const rootInfo = vfs.stat(root);
        if (rootInfo?.type !== "directory") throw new Error(`Not a directory: ${target}`);
        checkAccess(vfs, root, { read: true, execute: true }, session);
        const lines = [`${rootInfo.name}/`];
        const visit = (path, level, prefix) => {
          if (level >= depth) return;
          const children = vfs.list(path).filter((item) => item.type !== "symlink");
          children.forEach((child, index) => {
            const final = index === children.length - 1;
            lines.push(`${prefix}${final ? "└── " : "├── "}${child.name}${child.type === "directory" ? "/" : ""}`);
            if (child.type === "directory") {
              checkAccess(vfs, child.path, { read: true, execute: true }, session);
              visit(child.path, level + 1, `${prefix}${final ? "    " : "│   "}`);
            }
          });
        };
        visit(root, 0, "");
        return { stdout: `${lines.join("\n")}\n`, exitCode: 0 };
      } catch (error) {
        return fail(error.message);
      }
    }),
    defineCommand("touch", "filesystem", { en: "touch <file...>", ru: "touch <файл...>" }, ({ args, session, services }) => {
      const vfs = services.vfs;
      if (!args.length) return usageError(session, services, "Usage: touch <file...>", "Использование: touch <файл...>");
      try {
        for (const path of args) {
          requireWriteAccess(vfs, path, session);
          vfs.touch(path, session.cwd);
        }
        return { stdout: "", exitCode: 0 };
      } catch (error) { return fail(error.message); }
    }),
    defineCommand("mkdir", "filesystem", { en: "mkdir [-p] <directory...>", ru: "mkdir [-p] <каталог...>" }, ({ args, session, services }) => {
      const vfs = services.vfs;
      const recursive = args.includes("-p") || args.includes("--parents");
      const paths = args.filter((arg) => !arg.startsWith("-"));
      if (!paths.length || args.some((arg) => arg.startsWith("-") && !["-p", "--parents"].includes(arg))) return usageError(session, services, "Usage: mkdir [-p] <directory...>", "Использование: mkdir [-p] <каталог...>");
      try {
        for (const path of paths) {
          if (!recursive) checkAccess(vfs, parentPath(vfs, path, session), { write: true, execute: true }, session);
          else {
            let parent = parentPath(vfs, path, session);
            while (parent !== "/" && !vfs.stat(parent)) parent = parentPath(vfs, parent, session);
            checkAccess(vfs, parent, { write: true, execute: true }, session);
          }
          vfs.mkdir(path, { recursive }, session.cwd);
        }
        return { stdout: "", exitCode: 0 };
      } catch (error) { return fail(error.message); }
    }),
    defineCommand("rmdir", "filesystem", { en: "rmdir <empty-directory...>", ru: "rmdir <пустой-каталог...>" }, ({ args, session, services }) => {
      const vfs = services.vfs;
      if (!args.length || args.some((arg) => arg.startsWith("-"))) return usageError(session, services, "Usage: rmdir <empty-directory...>", "Использование: rmdir <пустой-каталог...>");
      try {
        for (const path of args) {
          const info = vfs.stat(path, session.cwd);
          if (info?.type !== "directory") throw new Error(`Not a directory: ${path}`);
          if (!info.userCreated || info.readOnly) throw new Error(`Read-only directory: ${path}`);
          if (vfs.list(path, { all: true }, session.cwd).length) throw new Error(`Directory not empty: ${path}`);
          checkAccess(vfs, parentPath(vfs, path, session), { write: true, execute: true }, session);
          vfs.remove(path, session.cwd);
        }
        return { stdout: "", exitCode: 0 };
      } catch (error) { return fail(error.message, 2); }
    }),
    defineCommand("cp", "filesystem", { en: "cp <source> <destination>", ru: "cp <источник> <назначение>" }, ({ args, session, services }) => {
      const vfs = services.vfs;
      if (args.length !== 2 || args.some((arg) => arg.startsWith("-"))) return usageError(session, services, "Usage: cp <source> <destination>", "Использование: cp <источник> <назначение>");
      try {
        checkAccess(vfs, args[0], { read: true }, session);
        checkAccess(vfs, parentPath(vfs, args[1], session), { write: true, execute: true }, session);
        vfs.copy(args[0], args[1], session.cwd);
        return { stdout: "", exitCode: 0 };
      } catch (error) { return fail(error.message); }
    }),
    defineCommand("mv", "filesystem", { en: "mv <source> <destination>", ru: "mv <источник> <назначение>" }, ({ args, session, services }) => {
      const vfs = services.vfs;
      if (args.length !== 2 || args.some((arg) => arg.startsWith("-"))) return usageError(session, services, "Usage: mv <source> <destination>", "Использование: mv <источник> <назначение>");
      try {
        checkAccess(vfs, parentPath(vfs, args[0], session), { write: true, execute: true }, session);
        checkAccess(vfs, parentPath(vfs, args[1], session), { write: true, execute: true }, session);
        vfs.move(args[0], args[1], session.cwd);
        return { stdout: "", exitCode: 0 };
      } catch (error) { return fail(error.message); }
    }),
    defineCommand("rm", "filesystem", { en: "rm [-r] <path...>", ru: "rm [-r] <путь...>" }, ({ args, session, services }) => {
      const vfs = services.vfs;
      const recursive = args.some((arg) => arg === "-r" || arg === "-R" || arg === "-rf" || arg === "-fr" || arg === "--recursive");
      const force = args.includes("-f") || args.includes("-rf") || args.includes("-fr") || args.includes("--force");
      const paths = args.filter((arg) => !arg.startsWith("-"));
      if (!paths.length || args.some((arg) => arg.startsWith("-") && !["-r", "-R", "-rf", "-fr", "--recursive", "-f", "--force"].includes(arg))) return usageError(session, services, "Usage: rm [-r] [-f] <path...>", "Использование: rm [-r] [-f] <путь...>");
      try {
        for (const path of paths) {
          const info = vfs.stat(path, session.cwd);
          if (!info) {
            if (force) continue;
            throw new Error(`No such file or directory: ${path}`);
          }
          if (info.type === "directory" && !recursive) throw new Error(`Is a directory (use -r): ${path}`);
          checkAccess(vfs, parentPath(vfs, path, session), { write: true, execute: true }, session);
          vfs.remove(path, session.cwd);
        }
        return { stdout: "", exitCode: 0 };
      } catch (error) { return fail(error.message); }
    }),
    defineCommand("ln", "filesystem", { en: "ln -s <target> <link>", ru: "ln -s <цель> <ссылка>" }, ({ args, session, services }) => {
      if (args.length !== 3 || args[0] !== "-s") return usageError(session, services, "Only symbolic links are supported: ln -s <target> <link>", "Поддерживаются только символические ссылки: ln -s <цель> <ссылка>");
      try {
        checkAccess(services.vfs, parentPath(services.vfs, args[2], session), { write: true, execute: true }, session);
        services.vfs.symlink(args[1], args[2], session.cwd);
        return { stdout: "", exitCode: 0 };
      } catch (error) { return fail(error.message); }
    }),
    defineCommand("readlink", "filesystem", { en: "readlink <link>", ru: "readlink <ссылка>" }, ({ args, session, services }) => {
      if (args.length !== 1) return usageError(session, services, "Usage: readlink <link>", "Использование: readlink <ссылка>");
      try { return { stdout: `${services.vfs.readlink(args[0], session.cwd)}\n`, exitCode: 0 }; }
      catch (error) { return fail(error.message); }
    }),
    defineCommand("realpath", "filesystem", { en: "realpath <path>", ru: "realpath <путь>" }, ({ args, session, services }) => {
      if (args.length !== 1) return usageError(session, services, "Usage: realpath <path>", "Использование: realpath <путь>");
      try { return { stdout: `${services.vfs.realpath(args[0], session.cwd)}\n`, exitCode: 0 }; }
      catch (error) { return fail(error.message); }
    }),
    defineCommand("basename", "filesystem", { en: "basename <path>", ru: "basename <путь>" }, ({ args, session, services }) => {
      if (args.length !== 1) return usageError(session, services, "Usage: basename <path>", "Использование: basename <путь>");
      const path = args[0].replace(/\/+$/, "");
      return { stdout: `${path.slice(path.lastIndexOf("/") + 1) || "/"}\n`, exitCode: 0 };
    }),
    defineCommand("dirname", "filesystem", { en: "dirname <path>", ru: "dirname <путь>" }, ({ args, session, services }) => {
      if (args.length !== 1) return usageError(session, services, "Usage: dirname <path>", "Использование: dirname <путь>");
      const path = args[0].replace(/\/+$/, "");
      const index = path.lastIndexOf("/");
      return { stdout: `${index < 0 ? "." : index === 0 ? "/" : path.slice(0, index)}\n`, exitCode: 0 };
    }),
    defineCommand("stat", "filesystem", { en: "stat <path>", ru: "stat <путь>" }, ({ args, session, services }) => {
      if (args.length !== 1) return usageError(session, services, "Usage: stat <path>", "Использование: stat <путь>");
      try {
        const info = services.vfs.stat(args[0], session.cwd);
        if (!info) throw new Error(`No such file or directory: ${args[0]}`);
        return { stdout: `  File: ${info.path}\n  Type: ${info.type}\n  Size: ${info.size}\n  Mode: ${info.mode.toString(8).padStart(4, "0")} (${modeString(info.mode, info.type)})\n  Owner: ${info.uid}:${info.gid}\n  Modified: ${info.modifiedAt ?? "unknown"}\n`, exitCode: 0 };
      } catch (error) { return fail(error.message); }
    }),
    defineCommand("file", "filesystem", { en: "file <path>", ru: "file <путь>" }, ({ args, session, services }) => {
      if (args.length !== 1) return usageError(session, services, "Usage: file <path>", "Использование: file <путь>");
      const info = services.vfs.stat(args[0], session.cwd);
      if (!info) return fail(`No such file or directory: ${args[0]}`);
      const kind = info.type === "directory" ? "directory" : info.type === "symlink" ? `symbolic link to ${info.target}` : `${info.mimeType ?? "text/plain"} data`;
      return { stdout: `${args[0]}: ${kind}\n`, exitCode: 0 };
    }),
    defineCommand("find", "filesystem", { en: "find [path] -name <pattern>", ru: "find [путь] -name <маска>" }, ({ args, session, services }) => {
      const vfs = services.vfs;
      let root = ".";
      let pattern = null;
      for (let index = 0; index < args.length; index += 1) {
        if (args[index] === "-name") {
          pattern = args[index + 1];
          index += 1;
        } else if (args[index].startsWith("-")) return usageError(session, services, `find: unsupported expression ${args[index]}`, `find: неподдерживаемое выражение ${args[index]}`);
        else root = args[index];
      }
      if (!pattern) return usageError(session, services, "Usage: find [path] -name <pattern>", "Использование: find [путь] -name <маска>");
      try {
        const canonicalRoot = vfs.realpath(root, session.cwd);
        const matches = walk(vfs, canonicalRoot, { maxDepth: 16, includeRoot: true, session })
          .filter((entry) => parseNamePattern(pattern).test(entry.name))
          .map((entry) => entry.path);
        return { stdout: matches.length ? `${matches.join("\n")}\n` : "", exitCode: 0 };
      } catch (error) { return fail(error.message, 1); }
    }),
    defineCommand("locate", "filesystem", { en: "locate <name-fragment>", ru: "locate <часть-имени>" }, ({ args, session, services }) => {
      if (args.length !== 1) return usageError(session, services, "Usage: locate <name-fragment>", "Использование: locate <часть-имени>");
      const query = args[0].toLowerCase();
      try {
        const matches = walk(services.vfs, HOME_PATH, { maxDepth: 16, includeRoot: false, session })
          .filter((entry) => entry.path.toLowerCase().includes(query))
          .map((entry) => entry.path);
        return { stdout: matches.length ? `${matches.join("\n")}\n` : "", exitCode: 0 };
      } catch (error) { return fail(error.message); }
    }),
    defineCommand("du", "filesystem", { en: "du [-h] [path]", ru: "du [-h] [путь]" }, ({ args, session, services }) => {
      const human = args.includes("-h") || args.includes("--human-readable");
      const paths = args.filter((arg) => !arg.startsWith("-"));
      if (paths.length > 1 || args.some((arg) => arg.startsWith("-") && !["-h", "--human-readable"].includes(arg))) return usageError(session, services, "Usage: du [-h] [path]", "Использование: du [-h] [путь]");
      const target = paths[0] ?? ".";
      try {
        const root = services.vfs.realpath(target, session.cwd);
        const total = walk(services.vfs, root, { maxDepth: 16, includeRoot: true, session }).reduce((sum, entry) => sum + entry.size, 0);
        return { stdout: `${formatSize(total, human)}\t${root}\n`, exitCode: 0 };
      } catch (error) { return fail(error.message); }
    }),
    defineCommand("df", "filesystem", { en: "df -h", ru: "df -h" }, ({ args, session, services }) => {
      if (args.some((arg) => !["-h", "--human-readable"].includes(arg))) return usageError(session, services, "Usage: df -h", "Использование: df -h");
      const summary = services.vfs.getStorageSummary();
      return { stdout: `Filesystem  Used  State\nVFS         ${formatSize(summary.bytes, true)}  ${summary.persistent ? "persistent" : "memory-only"}\nFiles       ${summary.userFiles} user files\n`, exitCode: 0 };
    }),
    defineCommand("chmod", "filesystem", { en: "chmod <mode> <path>", ru: "chmod <права> <путь>" }, ({ args, session, services }) => {
      if (args.length !== 2) return usageError(session, services, "Usage: chmod <mode> <path>", "Использование: chmod <права> <путь>");
      try { services.vfs.chmod(args[1], args[0], session.cwd); return { stdout: "", exitCode: 0 }; }
      catch (error) { return fail(error.message, 1); }
    }),
    defineCommand("chown", "filesystem", { en: "chown <owner[:group]> <path>", ru: "chown <владелец[:группа]> <путь>" }, ({ args, session, services }) => {
      if (args.length !== 2) return usageError(session, services, "Usage: chown <owner[:group]> <path>", "Использование: chown <владелец[:группа]> <путь>");
      try { services.vfs.chown(args[1], args[0], session.cwd); return { stdout: "", exitCode: 0 }; }
      catch (error) { return fail(error.message, 1); }
    }),
  ];
}
