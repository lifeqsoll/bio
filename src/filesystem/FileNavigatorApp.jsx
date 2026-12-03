import { useEffect, useMemo, useRef, useState } from "react";
import { HOME_PATH } from "./seed.js";
import { virtualFileSystem as vfs } from "./vfs.js";
import AppIcon from "../components/icons/AppIcon.jsx";

function joinPath(base, name) {
  return name.startsWith("/") || name.startsWith("~/") ? vfs.resolve(name, base) : vfs.resolve(base + "/" + name, base);
}

function iconFor(node) {
  if (node.type === "directory") return "folder";
  if (node.type === "shortcut") return node.appId;
  if (node.mimeType?.startsWith("audio/")) return "media";
  return "document";
}

function ErrorLine({ children }) {
  return <p className="files-message" role="status">{children}</p>;
}

function FileNavigatorApp({ lang, onOpen }) {
  const ru = lang === "ru";
  const [cwd, setCwd] = useState(HOME_PATH);
  const [back, setBack] = useState([]);
  const [forward, setForward] = useState([]);
  const [address, setAddress] = useState(HOME_PATH);
  const [search, setSearch] = useState("");
  const [showHidden, setShowHidden] = useState(false);
  const [view, setView] = useState("icons");
  const [sortBy, setSortBy] = useState("name");
  const [direction, setDirection] = useState("asc");
  const [selected, setSelected] = useState("");
  const [context, setContext] = useState(null);
  const [dialog, setDialog] = useState(null);
  const [message, setMessage] = useState("");
  const [revision, setRevision] = useState(0);
  const uploadRef = useRef(null);

  useEffect(() => vfs.subscribe(() => setRevision((value) => value + 1)), []);
  useEffect(() => { setAddress(cwd); }, [cwd]);
  useEffect(() => {
    const dismiss = (event) => { if (!event.target.closest(".files-context")) setContext(null); };
    window.addEventListener("pointerdown", dismiss);
    return () => window.removeEventListener("pointerdown", dismiss);
  }, []);

  const navigate = (target, saveHistory = true) => {
    const path = vfs.resolve(target, cwd);
    const node = vfs.stat(path);
    if (!node) { setMessage((ru ? "Нет такого пути: " : "No such path: ") + path); return; }
    if (node.type !== "directory") { openNode(node); return; }
    if (saveHistory && path !== cwd) {
      setBack((items) => [...items, cwd]);
      setForward([]);
    }
    setCwd(path);
    setSelected("");
    setMessage("");
    setContext(null);
  };

  const backOne = () => {
    if (!back.length) return;
    setForward((items) => [...items, cwd]);
    const target = back[back.length - 1];
    setBack((items) => items.slice(0, -1));
    navigate(target, false);
  };
  const forwardOne = () => {
    if (!forward.length) return;
    setBack((items) => [...items, cwd]);
    const target = forward[forward.length - 1];
    setForward((items) => items.slice(0, -1));
    navigate(target, false);
  };
  const parent = vfs.resolve("..", cwd);

  const allNodes = useMemo(() => {
    const nodes = [];
    const visit = (path) => {
      for (const node of vfs.list(path, { all: showHidden, sortBy, direction })) {
        nodes.push(node);
        if (node.type === "directory") visit(node.path);
      }
    };
    visit(cwd);
    return nodes;
  }, [cwd, showHidden, sortBy, direction, revision]);
  const entries = useMemo(() => {
    const sourceNodes = search.trim()
      ? allNodes.filter((node) => node.name.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()))
      : vfs.list(cwd, { all: showHidden, sortBy, direction });
    return sourceNodes;
  }, [cwd, search, showHidden, sortBy, direction, allNodes]);
  const selectedNode = selected ? vfs.stat(selected) : null;

  function openNode(node) {
    setContext(null);
    if (!node) return;
    if (node.type === "directory") { navigate(node.path); return; }
    if (node.type === "shortcut") { onOpen(node.appId); return; }
    if (node.path.startsWith(`${HOME_PATH}/Media/`) || node.mimeType?.startsWith("audio/")) {
      onOpen("media");
      return;
    }
    onOpen("file-viewer", { path: node.path });
  }

  const submitAddress = (event) => {
    event.preventDefault();
    navigate(address);
  };
  const openBreadcrumb = (index, segments) => {
    const path = index < 0 ? "/" : "/" + segments.slice(0, index + 1).join("/");
    navigate(path);
  };
  const segments = cwd.split("/").filter(Boolean);

  const beginDialog = (mode) => {
    if ((mode === "rename" || mode === "copy") && !selectedNode) return;
    setDialog({ mode, name: mode === "rename" ? selectedNode.name : mode === "copy" ? "copy-of-" + selectedNode.name : "" });
    setContext(null);
  };

  const submitDialog = (event) => {
    event.preventDefault();
    if (!dialog) return;
    try {
      const target = joinPath(cwd, dialog.name.trim());
      if (!dialog.name.trim()) throw new Error(ru ? "Укажи имя." : "Enter a name.");
      if (dialog.mode === "new-file") vfs.writeFile(target, "");
      if (dialog.mode === "new-folder") vfs.mkdir(target);
      if (dialog.mode === "rename") vfs.rename(selectedNode.path, target);
      if (dialog.mode === "copy") vfs.copy(selectedNode.path, target);
      setSelected(target);
      setMessage(ru ? "Изменение сохранено в виртуальной системе." : "Change saved in the virtual filesystem.");
      setDialog(null);
    } catch (error) {
      setMessage(error.message);
    }
  };

  const performDelete = () => {
    if (!selectedNode) return;
    try {
      vfs.remove(selectedNode.path);
      setSelected("");
      setDialog(null);
      setMessage(ru ? "Пользовательский объект удалён." : "User item deleted.");
    } catch (error) { setMessage(error.message); }
  };

  const importFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const safeName = file.name.replace(/[\\/\u0000-\u001f]/g, "_");
    try {
      let content;
      if (file.type.startsWith("image/") || file.type.startsWith("audio/")) {
        content = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(new Error("Could not read the selected file."));
          reader.readAsDataURL(file);
        });
      } else {
        content = await file.text();
      }
      const node = vfs.writeFile(joinPath(cwd, safeName), content, { mimeType: file.type || "text/plain" });
      setSelected(node.path);
      setMessage(ru ? "Выбранный файл сохранён только в браузерной VFS." : "Selected file saved to the browser VFS only.");
    } catch (error) { setMessage(error.message); }
  };

  const itemKeyDown = (event, node) => {
    if (event.key === "Enter") { event.preventDefault(); openNode(node); }
    if (event.key === " " && node.type === "directory") { event.preventDefault(); openNode(node); }
    if (event.key === "ContextMenu" || (event.shiftKey && event.key === "F10")) {
      event.preventDefault();
      setSelected(node.path);
      setContext({ path: node.path, x: 8, y: 8 });
    }
  };

  const preview = selectedNode?.type === "file" ? (() => {
    try { return vfs.readFile(selectedNode.path); } catch { return ""; }
  })() : "";

  return <section className="files-app" aria-label={ru ? "Файловый навигатор" : "File Navigator"}>
    <header className="files-toolbar">
      <div className="files-history">
        <button type="button" onClick={backOne} disabled={!back.length} aria-label={ru ? "Назад" : "Back"}>←</button>
        <button type="button" onClick={forwardOne} disabled={!forward.length} aria-label={ru ? "Вперёд" : "Forward"}>→</button>
        <button type="button" onClick={() => navigate(parent)} disabled={cwd === "/"} aria-label={ru ? "Родительская папка" : "Parent directory"}>↑</button>
        <button type="button" onClick={() => navigate(HOME_PATH)} aria-label={ru ? "Домашняя папка" : "Home"}>⌂</button>
      </div>
      <form className="files-address" onSubmit={submitAddress}>
        <label htmlFor="files-address-input">{ru ? "ПУТЬ" : "PATH"}</label>
        <input id="files-address-input" value={address} onChange={(event) => setAddress(event.target.value)} spellCheck="false" aria-label={ru ? "Адрес виртуальной папки" : "Virtual folder address"} />
        <button type="submit">{ru ? "ПЕРЕЙТИ" : "GO"}</button>
      </form>
    </header>
    <nav className="files-breadcrumbs" aria-label={ru ? "Хлебные крошки" : "Breadcrumbs"}>
      <button type="button" onClick={() => navigate("/")}>/</button>
      {segments.map((segment, index) => <span key={index}><i>/</i><button type="button" onClick={() => openBreadcrumb(index, segments)}>{segment}</button></span>)}
    </nav>
    <div className="files-controls">
      <input className="files-search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={ru ? "Поиск в папке" : "Search in folder"} aria-label={ru ? "Поиск файлов" : "Search files"} />
      <label className="files-check"><input type="checkbox" checked={showHidden} onChange={(event) => setShowHidden(event.target.checked)} />{ru ? "Скрытые" : "Hidden"}</label>
      <select value={sortBy} onChange={(event) => setSortBy(event.target.value)} aria-label={ru ? "Сортировка" : "Sort"}>
        <option value="name">{ru ? "Имя" : "Name"}</option><option value="type">{ru ? "Тип" : "Type"}</option><option value="size">{ru ? "Размер" : "Size"}</option><option value="modifiedAt">{ru ? "Изменено" : "Modified"}</option>
      </select>
      <button type="button" className={view === "icons" ? "is-active" : ""} onClick={() => setView("icons")} aria-pressed={view === "icons"}>{ru ? "ЗНАЧКИ" : "ICONS"}</button>
      <button type="button" className={view === "list" ? "is-active" : ""} onClick={() => setView("list")} aria-pressed={view === "list"}>{ru ? "СПИСОК" : "LIST"}</button>
    </div>
    <div className="files-actions">
      <button type="button" onClick={() => beginDialog("new-file")}>{ru ? "+ ФАЙЛ" : "+ FILE"}</button>
      <button type="button" onClick={() => beginDialog("new-folder")}>{ru ? "+ ПАПКА" : "+ FOLDER"}</button>
      <button type="button" onClick={() => uploadRef.current?.click()}>{ru ? "ИМПОРТ" : "IMPORT"}</button>
      <input ref={uploadRef} className="files-upload" type="file" onChange={importFile} aria-label={ru ? "Выбрать файл для импорта" : "Choose file to import"} />
      <button type="button" onClick={() => setDialog({ mode: "reset" })}>{ru ? "СБРОСИТЬ VFS" : "RESET VFS"}</button>
      {selectedNode && <span className="files-selection">{selectedNode.name}{selectedNode.writable ? "" : " · READ ONLY"}</span>}
    </div>
    <div className="files-layout">
      <div className={"files-list " + view} role="group" aria-label={ru ? "Элементы папки" : "Folder items"} onKeyDown={(event) => {
        if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
        const items = [...event.currentTarget.querySelectorAll(".file-item")];
        const index = items.indexOf(document.activeElement);
        const next = Math.min(items.length - 1, Math.max(0, index + (event.key === "ArrowDown" ? 1 : -1)));
        if (items[next]) { event.preventDefault(); items[next].focus(); }
      }}>
        {entries.length ? entries.map((node) => <button key={node.path} type="button" className={"file-item " + (selected === node.path ? "is-selected" : "")} title={node.type === "directory" ? (ru ? "Открыть папку" : "Open folder") : node.type === "shortcut" ? node.description : node.path} onClick={() => { setSelected(node.path); setContext(null); }} onDoubleClick={() => openNode(node)} onKeyDown={(event) => itemKeyDown(event, node)} onContextMenu={(event) => { event.preventDefault(); setSelected(node.path); setContext({ path: node.path, x: Math.max(6, event.clientX - event.currentTarget.closest(".files-app").getBoundingClientRect().left), y: Math.max(6, event.clientY - event.currentTarget.closest(".files-app").getBoundingClientRect().top) }); }}>
          <span className="file-icon" aria-hidden="true"><AppIcon name={iconFor(node)} size={20} /></span><span className="file-name">{node.name}</span>{view === "list" && <><small>{node.type}</small><small>{node.writable ? formatSize(node.size) : ru ? "защищён" : "read-only"}</small></>}
        </button>) : <div className="files-empty">{search ? (ru ? "Совпадений не найдено." : "No matching items.") : (ru ? "Папка пуста." : "This folder is empty.")}</div>}
      </div>
      <aside className="files-inspector">
        {selectedNode ? <>
          <span className="files-inspector-icon"><AppIcon name={iconFor(selectedNode)} size={28} /></span>
          <strong>{selectedNode.name}</strong>
          <small>{selectedNode.type.toUpperCase()} · {selectedNode.writable ? ru ? "ДОСТУПНО ДЛЯ ЗАПИСИ" : "USER WRITABLE" : ru ? "ТОЛЬКО ЧТЕНИЕ" : "READ ONLY"}</small>
          <p>{selectedNode.type === "directory" ? (ru ? "Папка виртуальной файловой системы." : "Virtual filesystem directory.") : selectedNode.type === "shortcut" ? selectedNode.description : formatSize(selectedNode.size)}</p>
          {selectedNode.type === "file" && <pre className="files-preview">{preview.slice(0, 720)}{preview.length > 720 ? "…" : ""}</pre>}
          <button type="button" className="files-open-button" onClick={() => openNode(selectedNode)}>{selectedNode.type === "directory" ? ru ? "ОТКРЫТЬ ПАПКУ" : "OPEN FOLDER" : ru ? "ОТКРЫТЬ" : "OPEN"} ↗</button>
          {selectedNode.userCreated && <div className="files-edit-actions"><button type="button" onClick={() => beginDialog("rename")}>{ru ? "ПЕРЕИМЕНОВАТЬ" : "RENAME"}</button><button type="button" onClick={() => beginDialog("copy")}>{ru ? "КОПИРОВАТЬ" : "COPY"}</button><button type="button" onClick={() => setDialog({ mode: "delete" })}>{ru ? "УДАЛИТЬ" : "DELETE"}</button></div>}
        </> : <p className="files-empty">{ru ? "Выбери объект для просмотра." : "Select an item to inspect it."}</p>}
      </aside>
    </div>
    <footer className="files-status"><span>{entries.length} {ru ? "ОБЪЕКТОВ" : "OBJECTS"}</span><span>VFS / {vfs.memoryOnly ? (ru ? "ТОЛЬКО ПАМЯТЬ" : "MEMORY ONLY") : (ru ? "ЛОКАЛЬНО" : "LOCAL")}</span></footer>
    {message && <ErrorLine>{message}</ErrorLine>}
    {context && selectedNode && <div className="files-context" role="menu" style={{ left: context.x, top: context.y }}>
      <button type="button" role="menuitem" onClick={() => openNode(selectedNode)}><AppIcon name={iconFor(selectedNode)} size={14} />{ru ? "Открыть" : "Open"}</button>
      {selectedNode.type === "file" && <button type="button" role="menuitem" onClick={() => onOpen("file-viewer", { path: selectedNode.path })}><AppIcon name="document" size={14} />{ru ? "Просмотр" : "Preview"}</button>}
      {selectedNode.userCreated && <><button type="button" role="menuitem" onClick={() => beginDialog("rename")}><AppIcon name="document" size={14} />{ru ? "Переименовать" : "Rename"}</button><button type="button" role="menuitem" onClick={() => beginDialog("copy")}><AppIcon name="document" size={14} />{ru ? "Копировать" : "Copy"}</button><button type="button" role="menuitem" onClick={() => setDialog({ mode: "delete" })}><AppIcon name="close" size={14} />{ru ? "Удалить" : "Delete"}</button></>}
    </div>}
    {dialog && <div className="files-dialog-backdrop" role="presentation"><form className="files-dialog" role="dialog" aria-modal="true" onSubmit={dialog.mode === "delete" ? (event) => { event.preventDefault(); performDelete(); } : dialog.mode === "reset" ? (event) => { event.preventDefault(); vfs.reset(); setSelected(""); setDialog(null); setMessage(ru ? "Пользовательские файлы очищены." : "User files cleared."); } : submitDialog}>
      <h3>{dialogTitle(dialog.mode, ru)}</h3>
      {["new-file", "new-folder", "rename", "copy"].includes(dialog.mode) && <label>{ru ? "Имя" : "Name"}<input autoFocus value={dialog.name} onChange={(event) => setDialog({ ...dialog, name: event.target.value })} /></label>}
      {dialog.mode === "delete" && <p>{ru ? "Удалить пользовательский объект и его содержимое из браузерной VFS?" : "Delete this user-created item and its contents from the browser VFS?"}</p>}
      {dialog.mode === "reset" && <p>{ru ? "Это удалит только пользовательские файлы виртуальной среды." : "This removes only user-created virtual files."}</p>}
      <div><button type="button" onClick={() => setDialog(null)}>{ru ? "ОТМЕНА" : "CANCEL"}</button><button type="submit">{ru ? "ПОДТВЕРДИТЬ" : "CONFIRM"}</button></div>
    </form></div>}
  </section>;
}

function formatSize(bytes) {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

function dialogTitle(mode, ru) {
  const titles = {
    "new-file": ru ? "СОЗДАТЬ ФАЙЛ" : "CREATE FILE",
    "new-folder": ru ? "СОЗДАТЬ ПАПКУ" : "CREATE FOLDER",
    rename: ru ? "ПЕРЕИМЕНОВАТЬ" : "RENAME ITEM",
    copy: ru ? "КОПИРОВАТЬ" : "COPY ITEM",
    delete: ru ? "ПОДТВЕРДИ УДАЛЕНИЕ" : "CONFIRM DELETE",
    reset: ru ? "СБРОСИТЬ ФАЙЛЫ" : "RESET USER FILES",
  };
  return titles[mode];
}

function inlineLinks(text) {
  return text.split(/(https?:\/\/[^\s)]+|mailto:[^\s)]+)/g).map((part, index) => {
    if (/^(https?:\/\/|mailto:)/.test(part)) return <a key={index} href={part} target={part.startsWith("http") ? "_blank" : undefined} rel={part.startsWith("http") ? "noreferrer" : undefined}>{part}</a>;
    return part;
  });
}

function MarkdownDocument({ content }) {
  const lines = content.split("\n");
  return <div className="document-markdown">{lines.map((line, index) => {
    if (!line.trim()) return <div className="document-spacer" key={index} />;
    const heading = /^(#{1,3})\s+(.+)$/.exec(line);
    if (heading) {
      const Tag = "h" + Math.min(4, heading[1].length);
      return <Tag key={index}>{inlineLinks(heading[2])}</Tag>;
    }
    if (/^\s*[-*]\s+/.test(line)) return <p className="document-list-line" key={index}><span>•</span>{inlineLinks(line.replace(/^\s*[-*]\s+/, ""))}</p>;
    return <p key={index}>{inlineLinks(line)}</p>;
  })}</div>;
}

function JsonTree({ name, value, depth = 0 }) {
  const expandable = value !== null && typeof value === "object";
  if (!expandable) return <div className="json-leaf"><span className="json-key">{name}</span><span className={"json-value " + (typeof value)}>{JSON.stringify(value)}</span></div>;
  const entries = Array.isArray(value) ? value.map((item, index) => [String(index), item]) : Object.entries(value);
  return <details className="json-branch" open={depth < 1}><summary><span className="json-key">{name}</span><small>{Array.isArray(value) ? "[" + entries.length + "]" : "{" + entries.length + "}"}</small></summary><div>{entries.map(([key, item]) => <JsonTree key={key} name={key} value={item} depth={depth + 1} />)}</div></details>;
}

function DocumentViewerApp({ lang, payload, onOpen }) {
  const ru = lang === "ru";
  const path = payload?.path ?? "";
  const [, setRevision] = useState(0);
  const node = path ? vfs.stat(path) : null;
  let content = "";
  let error = "";
  if (node?.type === "file") {
    try { content = vfs.readFile(path); } catch (caught) { error = caught.message; }
  }
  useEffect(() => vfs.subscribe(() => setRevision((value) => value + 1)), [path]);
  if (!path || !node) return <div className="document-viewer"><p>{ru ? "Файл не найден в виртуальной файловой системе." : "File was not found in the virtual filesystem."}</p><button type="button" onClick={() => onOpen("files")}>{ru ? "ОТКРЫТЬ НАВИГАТОР" : "OPEN FILE NAVIGATOR"}</button></div>;
  if (node.type === "shortcut") return <div className="document-viewer"><span className="app-kicker">{node.path}</span><h2>{node.name}</h2><p>{node.description}</p><button type="button" onClick={() => onOpen(node.appId)}>{ru ? "ЗАПУСТИТЬ ПРИЛОЖЕНИЕ" : "LAUNCH APPLICATION"} ↗</button></div>;
  if (error) return <div className="document-viewer"><p role="alert">{error}</p></div>;
  if (node.mimeType?.startsWith("image/")) return <div className="document-viewer image-viewer"><img src={content} alt={node.name} /><small>{node.name} · {node.mimeType} · {formatSize(node.size)}</small></div>;
  if (node.mimeType?.startsWith("audio/") || path.startsWith(`${HOME_PATH}/Media/`)) return <div className="document-viewer"><p>{ru ? "Медиа-ссылка открывается в проигрывателе." : "This media reference opens in the media player."}</p><button type="button" onClick={() => onOpen("media")}>{ru ? "ОТКРЫТЬ ПРОИГРЫВАТЕЛЬ" : "OPEN MEDIA PLAYER"}</button></div>;
  if (node.mimeType === "application/json" || path.endsWith(".json")) {
    try { return <div className="document-viewer"><span className="app-kicker">{path} · JSON / LOCAL</span><div className="json-document"><JsonTree name={node.name} value={JSON.parse(content)} /></div></div>; }
    catch { return <div className="document-viewer"><pre>{content}</pre><small>{ru ? "Некорректный JSON; показан исходный текст." : "Invalid JSON; showing source text."}</small></div>; }
  }
  if (path.endsWith(".md") || node.mimeType === "text/markdown") return <div className="document-viewer"><span className="app-kicker">{path} · MARKDOWN</span><MarkdownDocument content={content} /></div>;
  return <div className="document-viewer"><span className="app-kicker">{path} · {node.mimeType}</span><pre>{content}</pre></div>;
}

export { DocumentViewerApp, FileNavigatorApp };
