import { BUILTIN_NODES, HOME_PATH, VFS_SCHEMA_VERSION, VFS_STORAGE_KEY } from "./seed.js";
import { readSystemLogFile, systemLog } from "../system/eventLog.js";
import { getBrowserStorage } from "../storage/browserStorage.js";
import { PROFILE } from "../data/profile.js";

const DEFAULT_USER = PROFILE.identity.nickname;

export { getBrowserStorage };

export class VfsError extends Error {
  constructor(code, message, path = "") {
    super(message);
    this.name = "VfsError";
    this.code = code;
    this.path = path;
  }
}

export function normalizePath(input, cwd = HOME_PATH) {
  if (typeof input !== "string") throw new VfsError("INVALID_PATH", "Path must be text.");
  let value = input.trim();
  if (value === "~") value = HOME_PATH;
  else if (value.startsWith("~/")) value = HOME_PATH + value.slice(1);
  const absolute = value.startsWith("/") ? value : `${normalizePath(cwd)}/${value}`;
  const parts = [];
  for (const part of absolute.split("/")) {
    if (!part || part === ".") continue;
    if (part === "..") parts.pop();
    else parts.push(part);
  }
  return `/${parts.join("/")}`;
}

function parentOf(path) {
  if (path === "/") return null;
  const index = path.lastIndexOf("/");
  return index <= 0 ? "/" : path.slice(0, index);
}

function basename(path) {
  return path === "/" ? "/" : path.slice(path.lastIndexOf("/") + 1);
}

function isDescendant(path, ancestor) {
  return path.startsWith(ancestor === "/" ? "/" : `${ancestor}/`);
}

function encodedSize(value) {
  return new TextEncoder().encode(value ?? "").byteLength;
}

function isQuotaError(error) {
  return error?.name === "QuotaExceededError" || error?.code === 22 || error?.code === 1014;
}

function parseMode(mode, current) {
  if (typeof mode === "number" && Number.isInteger(mode) && mode >= 0 && mode <= 0o777) return mode;
  if (typeof mode !== "string") throw new VfsError("INVALID_MODE", "Mode must be octal digits or a symbolic mode.");
  if (/^[0-7]{3,4}$/.test(mode)) {
    const parsed = Number.parseInt(mode, 8);
    if (parsed <= 0o777) return parsed;
  }
  const clauses = mode.split(",");
  if (!clauses.length || clauses.some((clause) => !/^[ugoa]*[+=-][rwx]*$/.test(clause))) {
    throw new VfsError("INVALID_MODE", `Invalid mode: ${mode}`);
  }
  let result = current;
  for (const clause of clauses) {
    const match = /^([ugoa]*)([+=-])([rwx]*)$/.exec(clause);
    const [, whoRaw, operation, permissions] = match;
    const who = whoRaw || "a";
    const classes = who.includes("a") ? ["u", "g", "o"] : [...new Set(who)];
    let selectedMask = 0;
    let addedBits = 0;
    for (const role of classes) {
      const shift = role === "u" ? 6 : role === "g" ? 3 : 0;
      selectedMask |= 0o7 << shift;
      if (permissions.includes("r")) addedBits |= 0o4 << shift;
      if (permissions.includes("w")) addedBits |= 0o2 << shift;
      if (permissions.includes("x")) addedBits |= 0o1 << shift;
    }
    if (operation === "+") result |= addedBits;
    else if (operation === "-") result &= ~addedBits;
    else result = (result & ~selectedMask) | addedBits;
  }
  return result & 0o777;
}

function userIdentity(user = {}) {
  if (typeof user === "string") return { uid: user, gid: "users", groups: [] };
  return {
    uid: typeof user?.uid === "string" ? user.uid : DEFAULT_USER,
    gid: typeof user?.gid === "string" ? user.gid : "users",
    groups: Array.isArray(user?.groups) ? user.groups : [],
  };
}

export function createVirtualFileSystem({ storage: suppliedStorage, seed = BUILTIN_NODES, now = () => new Date().toISOString(), maxFileBytes = 2_000_000 } = {}) {
  const builtins = new Map(Object.entries(seed));
  let storage = suppliedStorage === undefined ? getBrowserStorage() : suppliedStorage;
  let memoryOnly = storage === null;
  let userNodes = new Map();
  const listeners = new Set();

  const baseNode = (path) => builtins.get(path) ?? userNodes.get(path) ?? null;
  const rawExists = (path) => baseNode(path) !== null;
  const serialize = (nodes) => JSON.stringify({ version: VFS_SCHEMA_VERSION, entries: [...nodes.entries()] });
  const defaultMetadata = (path, node) => {
    const isHomeNode = path === HOME_PATH || isDescendant(path, HOME_PATH);
    const owner = node.userCreated || (isHomeNode && !node.readOnly) ? DEFAULT_USER : "root";
    const group = node.userCreated || (isHomeNode && !node.readOnly) ? "users" : "root";
    const mode = node.type === "symlink" ? 0o777 : node.type === "directory"
      ? (node.readOnly ? 0o555 : 0o755)
      : (node.readOnly || !node.userCreated ? 0o444 : 0o644);
    return {
      uid: typeof node.uid === "string" && node.uid ? node.uid : owner,
      gid: typeof node.gid === "string" && node.gid ? node.gid : group,
      mode: Number.isInteger(node.mode) && node.mode >= 0 && node.mode <= 0o777 ? node.mode : mode,
    };
  };
  const nodeInfo = (path, node) => {
    const content = typeof node.content === "string" ? node.content : "";
    const metadata = defaultMetadata(path, node);
    return {
      ...node,
      ...metadata,
      path,
      name: basename(path),
      size: node.type === "file" ? encodedSize(content) : 0,
      createdAt: node.createdAt ?? null,
      modifiedAt: node.modifiedAt ?? null,
      userCreated: node.userCreated === true,
      writable: node.type === "directory" ? node.readOnly !== true : node.userCreated === true && node.readOnly !== true,
    };
  };

  const load = () => {
    if (!storage) return new Map();
    let raw;
    try {
      raw = storage.getItem(VFS_STORAGE_KEY);
    } catch {
      storage = null;
      memoryOnly = true;
      return new Map();
    }
    if (!raw) return new Map();
    try {
      const parsed = JSON.parse(raw);
      if (![1, VFS_SCHEMA_VERSION].includes(parsed?.version) || !Array.isArray(parsed.entries)) return new Map();
      const candidate = new Map();
      for (const [rawPath, rawNode] of parsed.entries.sort((a, b) => String(a?.[0]).length - String(b?.[0]).length)) {
        if (typeof rawPath !== "string" || !rawNode || !["file", "directory", "symlink"].includes(rawNode.type)) continue;
        let path;
        try { path = normalizePath(rawPath); } catch { continue; }
        if (!isDescendant(path, HOME_PATH) || builtins.has(path) || path === HOME_PATH || candidate.has(path)) continue;
        const parent = parentOf(path);
        const parentNode = builtins.get(parent) ?? candidate.get(parent);
        if (!parentNode || parentNode.type !== "directory" || parentNode.readOnly === true) continue;
        if (rawNode.type === "file" && typeof rawNode.content !== "string") continue;
        if (rawNode.type === "symlink" && typeof rawNode.target !== "string") continue;
        const cleanNode = {
          type: rawNode.type,
          content: rawNode.type === "file" ? rawNode.content : undefined,
          target: rawNode.type === "symlink" ? rawNode.target : undefined,
          mimeType: rawNode.type === "file" && typeof rawNode.mimeType === "string" ? rawNode.mimeType : "text/plain",
          readOnly: false,
          userCreated: true,
          uid: typeof rawNode.uid === "string" && rawNode.uid ? rawNode.uid : DEFAULT_USER,
          gid: typeof rawNode.gid === "string" && rawNode.gid ? rawNode.gid : "users",
          mode: Number.isInteger(rawNode.mode) && rawNode.mode >= 0 && rawNode.mode <= 0o777
            ? rawNode.mode
            : rawNode.type === "directory" ? 0o755 : rawNode.type === "symlink" ? 0o777 : 0o644,
          createdAt: typeof rawNode.createdAt === "string" ? rawNode.createdAt : null,
          modifiedAt: typeof rawNode.modifiedAt === "string" ? rawNode.modifiedAt : null,
        };
        candidate.set(path, cleanNode);
      }
      if (parsed.version !== VFS_SCHEMA_VERSION) {
        try { storage.setItem(VFS_STORAGE_KEY, serialize(candidate)); }
        catch { storage = null; memoryOnly = true; }
      }
      return candidate;
    } catch {
      return new Map();
    }
  };

  userNodes = load();

  const save = (nextNodes) => {
    if (!storage) {
      memoryOnly = true;
      return;
    }
    try {
      storage.setItem(VFS_STORAGE_KEY, serialize(nextNodes));
      memoryOnly = false;
    } catch (error) {
      if (isQuotaError(error)) throw new VfsError("STORAGE_FULL", "Browser storage is full; no changes were saved.");
      storage = null;
      memoryOnly = true;
    }
  };
  const emit = (type, paths) => {
    const event = { type, paths, timestamp: now(), storage: memoryOnly ? "memory-only" : "persistent" };
    systemLog.append({ channel: "VFS", severity: "info", source: "filesystem", message: `${type} ${paths.length} virtual item${paths.length === 1 ? "" : "s"}: ${paths.join(", ")}` });
    for (const listener of listeners) {
      try { listener(event); } catch { /* observers cannot break a filesystem operation */ }
    }
  };
  const commit = (nextNodes, type, paths) => {
    save(nextNodes);
    userNodes = nextNodes;
    emit(type, paths);
  };

  const resolveNode = (path, { followFinal = true } = {}) => {
    let segments = path.split("/").filter(Boolean);
    let current = "/";
    let hops = 0;
    while (segments.length) {
      const part = segments.shift();
      current = current === "/" ? `/${part}` : `${current}/${part}`;
      const node = baseNode(current);
      if (node?.type === "symlink" && (followFinal || segments.length > 0)) {
        hops += 1;
        if (hops > 32) throw new VfsError("ELOOP", `Too many symbolic links while resolving: ${path}`, path);
        const rest = segments;
        const target = normalizePath(node.target, parentOf(current) ?? "/");
        segments = [...target.split("/").filter(Boolean), ...rest];
        current = "/";
        continue;
      }
      if (segments.length > 0 && (!node || node.type !== "directory")) {
        return { path: current, node: null };
      }
    }
    return { path: current, node: baseNode(current) };
  };
  const exists = (path) => rawExists(path);
  const requireNode = (path, { followFinal = true } = {}) => {
    const resolved = resolveNode(path, { followFinal });
    const node = resolved.node;
    if (!node) throw new VfsError("NO_SUCH_FILE", `No such file or directory: ${path}`, path);
    return node;
  };
  const requireDirectory = (path) => {
    const node = requireNode(path);
    if (node.type !== "directory") throw new VfsError("NOT_DIRECTORY", `Not a directory: ${path}`, path);
    return node;
  };
  const requireWritableParent = (path) => {
    const parent = parentOf(path);
    if (!parent) throw new VfsError("READ_ONLY", "The virtual root is read-only.", path);
    const parentNode = requireDirectory(parent);
    if (parentNode.readOnly) throw new VfsError("READ_ONLY", `Directory is read-only: ${parent}`, parent);
    return parent;
  };
  const resolveDestination = (destination, sourceName, cwd) => {
    const path = normalizePath(destination, cwd);
    const existing = resolveNode(path).node;
    return existing?.type === "directory" && path !== "/" ? `${path}/${sourceName}` : path;
  };
  const getSubtree = (path) => [...userNodes.entries()].filter(([candidate]) => candidate === path || isDescendant(candidate, path));

  const api = {
    home: HOME_PATH,
    get memoryOnly() { return memoryOnly; },
    normalize: normalizePath,
    resolve(path, cwd = HOME_PATH) { return normalizePath(path, cwd); },
    symlink(targetInput, pathInput, cwd = HOME_PATH) {
      if (typeof targetInput !== "string" || !targetInput.trim()) throw new VfsError("INVALID_TARGET", "Symbolic link target must be a non-empty path.");
      const path = normalizePath(pathInput, cwd);
      if (rawExists(path)) throw new VfsError("ALREADY_EXISTS", `File exists: ${path}`, path);
      requireWritableParent(path);
      const timestamp = now();
      const next = new Map(userNodes);
      next.set(path, {
        type: "symlink", target: targetInput, readOnly: false, userCreated: true,
        uid: DEFAULT_USER, gid: "users", mode: 0o777,
        createdAt: timestamp, modifiedAt: timestamp,
      });
      commit(next, "symlink", [path]);
      return nodeInfo(path, next.get(path));
    },
    readlink(input, cwd = HOME_PATH) {
      const path = normalizePath(input, cwd);
      const { node } = resolveNode(path, { followFinal: false });
      if (!node) throw new VfsError("NO_SUCH_FILE", `No such file or directory: ${path}`, path);
      if (node.type !== "symlink") throw new VfsError("INVALID_ARGUMENT", `Not a symbolic link: ${path}`, path);
      return node.target;
    },
    realpath(input, cwd = HOME_PATH) {
      const path = normalizePath(input, cwd);
      const resolved = resolveNode(path);
      if (!resolved.node) throw new VfsError("NO_SUCH_FILE", `No such file or directory: ${path}`, path);
      return resolved.path;
    },
    stat(input, cwd = HOME_PATH) {
      const path = normalizePath(input, cwd);
      const resolved = resolveNode(path);
      const node = resolved.node;
      if (!node) return null;
      const info = nodeInfo(resolved.path, node);
      if (resolved.path.startsWith("/var/log/") && node.type === "file") {
        const content = readSystemLogFile(resolved.path);
        const last = systemLog.getRecords().at(-1)?.timestamp ?? null;
        return { ...info, size: encodedSize(content), modifiedAt: last ?? info.modifiedAt };
      }
      return info;
    },
    list(input, { all = false, sortBy = "name", direction = "asc" } = {}, cwd = HOME_PATH) {
      const requestedPath = normalizePath(input, cwd);
      const resolved = resolveNode(requestedPath);
      const path = resolved.path;
      if (!resolved.node) throw new VfsError("NO_SUCH_FILE", `No such file or directory: ${requestedPath}`, requestedPath);
      if (resolved.node.type !== "directory") throw new VfsError("NOT_DIRECTORY", `Not a directory: ${requestedPath}`, requestedPath);
      const combined = new Map([...builtins.entries(), ...userNodes.entries()]);
      const children = [...combined.entries()]
        .filter(([candidate]) => parentOf(candidate) === path)
        .filter(([candidate]) => all || !basename(candidate).startsWith("."))
        .map(([candidate, node]) => nodeInfo(candidate, node));
      const order = direction === "desc" ? -1 : 1;
      children.sort((a, b) => {
        const av = sortBy === "type" ? a.type : sortBy === "size" ? a.size : sortBy === "modifiedAt" ? a.modifiedAt ?? "" : a.name.toLocaleLowerCase();
        const bv = sortBy === "type" ? b.type : sortBy === "size" ? b.size : sortBy === "modifiedAt" ? b.modifiedAt ?? "" : b.name.toLocaleLowerCase();
        return (av < bv ? -1 : av > bv ? 1 : 0) * order || a.name.localeCompare(b.name);
      });
      return children;
    },
    readFile(input, cwd = HOME_PATH) {
      const path = normalizePath(input, cwd);
      const resolved = resolveNode(path);
      const node = resolved.node;
      if (!node) throw new VfsError("NO_SUCH_FILE", `No such file or directory: ${path}`, path);
      if (node.type !== "file") throw new VfsError(node.type === "directory" ? "IS_DIRECTORY" : "NOT_TEXT_FILE", `Not a readable text file: ${path}`, path);
      if (resolved.path.startsWith("/var/log/")) return readSystemLogFile(resolved.path);
      return node.content;
    },
    chmod(input, modeInput, cwd = HOME_PATH) {
      const requested = normalizePath(input, cwd);
      const resolved = resolveNode(requested);
      if (!resolved.node) throw new VfsError("NO_SUCH_FILE", `No such file or directory: ${requested}`, requested);
      const node = resolved.node;
      if (!node.userCreated || node.readOnly) throw new VfsError("READ_ONLY", `Built-in item cannot be changed: ${requested}`, requested);
      const mode = parseMode(modeInput, defaultMetadata(resolved.path, node).mode);
      const next = new Map(userNodes);
      next.set(resolved.path, { ...node, mode, modifiedAt: now() });
      commit(next, "chmod", [resolved.path]);
      return api.stat(resolved.path);
    },
    chown(input, ownerInput, cwd = HOME_PATH) {
      const requested = normalizePath(input, cwd);
      const resolved = resolveNode(requested);
      if (!resolved.node) throw new VfsError("NO_SUCH_FILE", `No such file or directory: ${requested}`, requested);
      const node = resolved.node;
      if (!node.userCreated || node.readOnly) throw new VfsError("READ_ONLY", `Built-in item cannot be changed: ${requested}`, requested);
      if (typeof ownerInput !== "string" || !/^[a-zA-Z_][a-zA-Z0-9_-]*(?::[a-zA-Z_][a-zA-Z0-9_-]*)?$/.test(ownerInput)) {
        throw new VfsError("INVALID_OWNER", `Invalid virtual owner: ${ownerInput}`, requested);
      }
      const [uid, gid = defaultMetadata(resolved.path, node).gid] = ownerInput.split(":");
      const next = new Map(userNodes);
      next.set(resolved.path, { ...node, uid, gid, modifiedAt: now() });
      commit(next, "chown", [resolved.path]);
      return api.stat(resolved.path);
    },
    access(input, requested = {}, cwd = HOME_PATH, user = { uid: DEFAULT_USER, gid: "users" }) {
      const path = normalizePath(input, cwd);
      const resolved = resolveNode(path);
      const node = resolved.node;
      if (!node) return false;
      const identity = userIdentity(user);
      const metadata = defaultMetadata(resolved.path, node);
      if (requested.write && (node.readOnly || (!node.userCreated && node.type !== "directory"))) return false;
      const isRoot = identity.uid === "root";
      if (isRoot) return true;
      const shift = identity.uid === metadata.uid ? 6
        : identity.gid === metadata.gid || identity.groups.includes(metadata.gid) ? 3
          : 0;
      for (const [key, bit] of [["read", 0o4], ["write", 0o2], ["execute", 0o1]]) {
        if (requested[key] && ((metadata.mode >> shift) & bit) === 0) return false;
      }
      return true;
    },
    mkdir(input, { recursive = false } = {}, cwd = HOME_PATH) {
      const path = normalizePath(input, cwd);
      if (exists(path)) throw new VfsError("ALREADY_EXISTS", `File exists: ${path}`, path);
      if (recursive) {
        const parts = path.split("/").filter(Boolean);
        let current = "";
        const next = new Map(userNodes);
        const created = [];
        for (const part of parts) {
          current += `/${part}`;
          if (exists(current)) {
            requireDirectory(current);
            continue;
          }
          const parent = parentOf(current);
          const parentNode = builtins.get(parent) ?? next.get(parent);
          if (!parentNode) throw new VfsError("NO_SUCH_FILE", `No such file or directory: ${parent}`, parent);
          if (parentNode.type !== "directory") throw new VfsError("NOT_DIRECTORY", `Not a directory: ${parent}`, parent);
          if (parentNode.readOnly) throw new VfsError("READ_ONLY", `Directory is read-only: ${parent}`, parent);
          const node = { type: "directory", readOnly: false, userCreated: true, createdAt: now(), modifiedAt: now() };
          next.set(current, node);
          created.push(current);
        }
        if (!created.length) return api.stat(path);
        commit(next, "create", created);
        return api.stat(path);
      }
      requireWritableParent(path);
      const next = new Map(userNodes);
      next.set(path, { type: "directory", readOnly: false, userCreated: true, createdAt: now(), modifiedAt: now() });
      commit(next, "create", [path]);
      return api.stat(path);
    },
    writeFile(input, content, { mimeType = "text/plain", cwd = HOME_PATH } = {}) {
      let path = normalizePath(input, cwd);
      if (typeof content !== "string") throw new VfsError("INVALID_CONTENT", "File contents must be text or a data URL.", path);
      if (encodedSize(content) > maxFileBytes) throw new VfsError("FILE_TOO_LARGE", `File exceeds the ${maxFileBytes} byte virtual limit.`, path);
      if (baseNode(path)?.type === "symlink") {
        const resolved = resolveNode(path);
        if (!resolved.node) throw new VfsError("NO_SUCH_FILE", `No such file or directory: ${path}`, path);
        path = resolved.path;
      }
      const existing = baseNode(path);
      if (existing?.type === "directory") throw new VfsError("IS_DIRECTORY", `Is a directory: ${path}`, path);
      if (existing?.readOnly || (existing && !existing.userCreated)) throw new VfsError("READ_ONLY", `Built-in file is read-only: ${path}`, path);
      if (!existing) requireWritableParent(path);
      const timestamp = now();
      const next = new Map(userNodes);
      next.set(path, { type: "file", content, mimeType, readOnly: false, userCreated: true, createdAt: existing?.createdAt ?? timestamp, modifiedAt: timestamp });
      commit(next, existing ? "modify" : "create", [path]);
      return api.stat(path);
    },
    touch(input, cwd = HOME_PATH) {
      let path = normalizePath(input, cwd);
      if (baseNode(path)?.type === "symlink") {
        const resolved = resolveNode(path);
        if (!resolved.node) throw new VfsError("NO_SUCH_FILE", `No such file or directory: ${path}`, path);
        path = resolved.path;
      }
      const existing = baseNode(path);
      if (existing) {
        if (existing.type !== "file") throw new VfsError("IS_DIRECTORY", `Is a directory: ${path}`, path);
        if (existing.readOnly || !existing.userCreated) throw new VfsError("READ_ONLY", `Built-in file is read-only: ${path}`, path);
        const next = new Map(userNodes);
        next.set(path, { ...existing, modifiedAt: now() });
        commit(next, "modify", [path]);
        return api.stat(path);
      }
      return api.writeFile(path, "", { cwd });
    },
    copy(sourceInput, destinationInput, cwd = HOME_PATH) {
      const source = normalizePath(sourceInput, cwd);
      const sourceNode = requireNode(source);
      if (!sourceNode.userCreated || sourceNode.readOnly) throw new VfsError("READ_ONLY", `Built-in item cannot be copied: ${source}`, source);
      const target = resolveDestination(destinationInput, basename(source), cwd);
      if (target === source || isDescendant(target, source)) throw new VfsError("INVALID_DESTINATION", "Cannot copy a directory into itself.", target);
      if (exists(target)) throw new VfsError("ALREADY_EXISTS", `File exists: ${target}`, target);
      requireWritableParent(target);
      const subtree = getSubtree(source);
      const next = new Map(userNodes);
      const copied = [];
      for (const [oldPath, node] of subtree) {
        const newPath = target + oldPath.slice(source.length);
        const timestamp = now();
        next.set(newPath, { ...node, createdAt: timestamp, modifiedAt: timestamp });
        copied.push(newPath);
      }
      commit(next, "copy", copied);
      return api.stat(target);
    },
    rename(sourceInput, destinationInput, cwd = HOME_PATH) {
      const source = normalizePath(sourceInput, cwd);
      const sourceNode = requireNode(source, { followFinal: false });
      if (!sourceNode.userCreated || sourceNode.readOnly) throw new VfsError("READ_ONLY", `Built-in item cannot be renamed: ${source}`, source);
      const target = resolveDestination(destinationInput, basename(source), cwd);
      if (target === source) return api.stat(source);
      if (isDescendant(target, source)) throw new VfsError("INVALID_DESTINATION", "Cannot move a directory into itself.", target);
      if (exists(target)) throw new VfsError("ALREADY_EXISTS", `File exists: ${target}`, target);
      requireWritableParent(target);
      const subtree = getSubtree(source);
      const next = new Map(userNodes);
      for (const [oldPath] of subtree) next.delete(oldPath);
      const moved = [];
      for (const [oldPath, node] of subtree) {
        const newPath = target + oldPath.slice(source.length);
        next.set(newPath, { ...node, modifiedAt: now() });
        moved.push(newPath);
      }
      commit(next, "move", [source, ...moved]);
      return api.stat(target);
    },
    move(source, destination, cwd = HOME_PATH) {
      return api.rename(source, destination, cwd);
    },
    remove(input, cwd = HOME_PATH) {
      const path = normalizePath(input, cwd);
      const node = requireNode(path, { followFinal: false });
      if (!node.userCreated || node.readOnly) throw new VfsError("READ_ONLY", `Built-in item cannot be deleted: ${path}`, path);
      const next = new Map(userNodes);
      const removed = getSubtree(path).map(([candidate]) => candidate);
      for (const candidate of removed) next.delete(candidate);
      commit(next, "delete", removed);
      return removed;
    },
    reset() {
      const removed = [...userNodes.keys()];
      commit(new Map(), "reset", removed);
      return { removed: removed.length };
    },
    getStorageSummary() {
      const userFiles = [...userNodes.values()].filter((node) => node.type === "file");
      const protectedFiles = [...builtins.values()].filter((node) => node.type !== "directory").length;
      const bytes = encodedSize(serialize(userNodes));
      return { userFiles: userFiles.length, userDirectories: userNodes.size - userFiles.length, protectedFiles, bytes, persistent: !memoryOnly };
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
  return api;
}

export const virtualFileSystem = createVirtualFileSystem();
