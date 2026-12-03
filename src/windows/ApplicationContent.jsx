import { lazy, Suspense, useRef, useState } from "react";
import { APP_REGISTRY } from "./apps.js";
import { getGraphLayout, getProjectFolder } from "./graphLayout.js";
import { DocumentViewerApp, FileNavigatorApp } from "../filesystem/FileNavigatorApp.jsx";
import MediaPlayer from "../audio/MediaPlayer.jsx";
import SystemMonitorApp from "../system/SystemMonitorApp.jsx";
import AppIcon from "../components/icons/AppIcon.jsx";
import { PROFILE, getProfilePresentation } from "../data/profile.js";
import { PROJECTS } from "../data/projects.js";
import { NAVI_CONFIG } from "../config/navi.js";
import { readLockShortcut, readScreensaverMinutes } from "../system/lifecycle.js";
import { getSystemSoundSettings, playSystemSound, setSystemSoundSettings } from "../system/systemAudio.js";
import ProjectAppRouter from "../projects/ProjectAppRouter.jsx";
import WiredApp from "../wired/WiredApp.jsx";
const TerminalApp = lazy(() => import("../terminal/TerminalApp.jsx"));
const appNames = { en: { menu: "MENU", files: "FILE NAVIGATOR", profile: "PROFILE", data: "DATA", mail: "MAIL", network: "NETWORK", settings: "SETTINGS", terminal: "TERMINAL", monitor: "SYSTEM MONITOR", media: "MEDIA PLAYER", sysspectogram: "SysSpectogram", pentagra: "PENTAGRA", gavel: "Gavel AI", rustcraft: "RustCraft-PSP", wired: "WIRED TERMINAL" }, ru: { menu: "МЕНЮ", files: "ФАЙЛОВЫЙ НАВИГАТОР", profile: "ПРОФИЛЬ", data: "ДАННЫЕ", mail: "ПОЧТА", network: "СЕТЬ", settings: "НАСТРОЙКИ", terminal: "ТЕРМИНАЛ", monitor: "МОНИТОР СИСТЕМЫ", media: "МЕДИАПЛЕЕР", sysspectogram: "SysSpectogram", pentagra: "PENTAGRA", gavel: "Gavel AI", rustcraft: "RustCraft-PSP", wired: "WIRED TERMINAL" } };
function browserStorage() { try { return window.localStorage; } catch { return null; } }

function MenuApp({ onOpen, onClose, lang, onLock, onScreensaver, onShutdown }) {
  const projects = APP_REGISTRY.filter((app) => app.kind === "project");
  const systems = APP_REGISTRY.filter((app) => app.kind === "system" && !["menu", "file-viewer"].includes(app.id));
  const rows = [...projects, ...systems];
  const ru = lang === "ru";
  return <div className="menu-app"><div className="app-intro"><span>APPLICATION INDEX / 01</span><p>{ru ? "Откройте приложение в рабочем пространстве." : "Open an application inside the workspace."}</p></div><div className="launcher-list">{rows.map((app, index) => <button key={app.id} type="button" className="launcher-item" onClick={() => { onOpen(app.id); onClose(); }}><small>{String(index + 1).padStart(2, "0")}</small><span className="launcher-description"><AppIcon name={app.symbol} size={20} /><span><strong>{appNames[lang][app.id] ?? app.title}</strong><em>{app.summaryByLocale?.[lang] ?? app.summary}</em></span></span><b>↗</b></button>)}</div><div className="menu-system-actions"><span className="app-kicker">{ru ? "СИСТЕМА" : "SYSTEM"}</span><button type="button" onClick={onScreensaver}>{ru ? "Показать заставку" : "Preview screensaver"}</button><button type="button" onClick={onLock}>{ru ? "Заблокировать сеанс" : "Lock session"}</button><button type="button" onClick={onShutdown}>{ru ? "Выключить Copland" : "Shut down Copland"}</button></div></div>;
}

function ProfileApp({ lang, onOpen }) {
  const presentation = getProfilePresentation(lang);
  const section = Object.fromEntries(presentation.sections.map((item) => [item.id, item]));
  const currentProjects = PROFILE.currentWorkProjectIds.map((id) => PROJECTS[id]);
  return <div className="profile-app"><div className="profile-hero"><img src={NAVI_CONFIG.avatarUrl} alt="" onError={(event) => { event.currentTarget.style.display = "none"; }} /><div><span className="app-kicker">{presentation.title}</span><h2>{PROFILE.identity.nickname}</h2><p>@{PROFILE.identity.username} · {PROFILE.role[lang === "ru" ? "ru" : "en"]}</p></div></div><p className="profile-bio">{PROFILE.about[lang === "ru" ? "ru" : "en"]}</p><h3>{section.environment.title}</h3><ul className="fact-list">{section.environment.fields.map((field) => <li key={field.key}><strong>{field.label}</strong><span>{field.value}</span></li>)}</ul><h3>{section.spokenLanguages.title}</h3><div className="tag-list">{section.spokenLanguages.items.map((item) => <span key={item}>{item}</span>)}</div><h3>{section.focusAreas.title}</h3><div className="tag-list">{section.focusAreas.items.map((item) => <span key={item}>{item}</span>)}</div><h3>{section.research.title}</h3><p className="profile-bio">{section.research.body}</p><h3>{section.achievements.title}</h3><ul className="fact-list">{section.achievements.items.map((item) => <li key={item.title}><strong>{item.title}</strong><span>{item.detail}</span></li>)}</ul><h3>{section.currentWork.title}</h3><div className="data-project-list">{currentProjects.map((project) => <button key={project.id} type="button" onClick={() => onOpen(project.id)}><AppIcon name={project.id} size={17} /><span>{project.name}<small>{project.currentWork[lang === "ru" ? "ru" : "en"]}</small></span><small>{project.status[lang === "ru" ? "ru" : "en"]}</small><b>↗</b></button>)}</div><h3>{section.contacts.title}</h3><div className="data-project-list">{section.contacts.items.map((item) => <a className="contact-row" key={item.id} href={item.href} target={item.href.startsWith("http") ? "_blank" : undefined} rel={item.href.startsWith("http") ? "noreferrer" : undefined}><small>{item.label}</small><strong>{item.value}</strong><b>↗</b></a>)}</div><p className="setting-note">{presentation.runtime.name} · {presentation.runtime.description}</p></div>;
}

function DataApp({ onOpen, lang }) {
  const locale = lang === "ru" ? "ru" : "en";
  const presentation = getProfilePresentation(locale);
  const section = Object.fromEntries(presentation.sections.map((item) => [item.id, item]));
  const currentIds = new Set(PROFILE.currentWorkProjectIds);
  const projects = Object.values(PROJECTS);
  return <div className="data-app"><div className="app-intro"><span>{lang === "ru" ? "ЛОКАЛЬНЫЙ УКАЗАТЕЛЬ" : "LOCAL DATA INDEX"}</span><p>{PROFILE.about[locale]}</p></div><h3>{section.environment.title}</h3><ul className="fact-list">{section.environment.fields.map((field) => <li key={field.key}><strong>{field.label}</strong><span>{field.value}</span></li>)}<li><strong>{section.spokenLanguages.title}</strong><span>{section.spokenLanguages.items.join(", ")}</span></li></ul><h3>{section.focusAreas.title}</h3><div className="data-skill-list">{section.focusAreas.items.map((skill, i) => <div key={skill}><span>{String(i + 1).padStart(2, "0")}</span>{skill}</div>)}</div><h3>{lang === "ru" ? "ПРОЕКТНЫЙ ИНДЕКС" : "PROJECT INDEX"}</h3><div className="data-project-list">{projects.map((project) => <button key={project.id} type="button" onClick={() => onOpen(project.id)}><AppIcon name={project.id} size={17} /><span>{project.name}<small>{currentIds.has(project.id) ? project.currentWork[locale] : project.purpose[locale]}</small></span><small>{project.status[locale]}</small><b>↗</b></button>)}</div><h3>{section.achievements.title}</h3><ul className="fact-list">{section.achievements.items.map((item) => <li key={item.title}><strong>{item.title}</strong><span>{item.detail}</span></li>)}</ul><h3>{section.research.title}</h3><p className="profile-bio">{PROFILE.research[locale]}</p></div>;
}

function MailApp({ lang }) {
  const presentation = getProfilePresentation(lang);
  const contacts = presentation.sections.find((item) => item.id === "contacts").items;
  return <div className="mail-app"><p className="app-intro">{lang === "ru" ? "Открытые каналы связи" : "Public contact channels"}</p>{contacts.map((contact, index) => <a className="contact-row" key={contact.id} href={contact.href} target={contact.href.startsWith("http") ? "_blank" : undefined} rel={contact.href.startsWith("http") ? "noreferrer" : undefined}><small>0{index + 1}</small><strong>{contact.label}</strong><span>{contact.value}</span><b>↗</b></a>)}</div>;
}

function NetworkApp({ lang, onOpen }) {
  const ownerId = PROFILE.identity.username;
  const [expandedId, setExpandedId] = useState(ownerId);
  const [selected, setSelected] = useState(ownerId);
  const [offsets, setOffsets] = useState({});
  const [zoom, setZoom] = useState(1);
  const drag = useRef(null);
  const layout = getGraphLayout(expandedId);
  const nodes = layout.nodes.map((node) => ({ ...node, ...(offsets[node.id] ?? {}) }));
  const getPoint = (event) => { const target = event.currentTarget.ownerSVGElement || event.currentTarget; const rect = target.getBoundingClientRect(); return { x: (event.clientX - rect.left) * 720 / rect.width, y: (event.clientY - rect.top) * 430 / rect.height }; };
  const startDrag = (event, id) => { event.stopPropagation(); event.currentTarget.setPointerCapture(event.pointerId); drag.current = { id, point: getPoint(event), original: nodes.find((node) => node.id === id) }; setSelected(id); };
  const moveDrag = (event) => { if (!drag.current) return; const point = getPoint(event); const dx = point.x - drag.current.point.x; const dy = point.y - drag.current.point.y; const { original, id } = drag.current; setOffsets((current) => ({ ...current, [id]: { x: Math.min(690, Math.max(30, original.x + dx)), y: Math.min(400, Math.max(28, original.y + dy)) } })); };
  const endDrag = () => { drag.current = null; };
  const selectedNode = nodes.find((node) => node.id === selected);
  const projectId = selectedNode?.kind === "project" ? selectedNode.id : selectedNode?.parentId;
  const folderOpen = projectId && expandedId === projectId;
  const followConnections = () => { setOffsets({}); setExpandedId(folderOpen ? ownerId : projectId); };
  const reset = () => { setZoom(1); setOffsets({}); setExpandedId(ownerId); setSelected(ownerId); };
  const onNodeKeyDown = (event, id, nodeProject) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setSelected(id); } if (event.key === "Enter" && event.shiftKey && nodeProject) onOpen(nodeProject); };
  return <div className="network-app"><div className="graph-toolbar"><span>{lang === "ru" ? "ЛОКАЛЬНЫЙ ГРАФ · БЕЗ СКАНИРОВАНИЯ" : "LOCAL GRAPH · NO SCANNING"}</span><div><button type="button" onClick={() => setZoom((value) => Math.min(1.5, value + 0.1))}>+</button><button type="button" onClick={() => setZoom((value) => Math.max(0.7, value - 0.1))}>−</button><button type="button" onClick={reset}>{lang === "ru" ? "СБРОС" : "RESET"}</button></div></div><svg className="relationship-graph" viewBox="0 0 720 430" onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag}><g transform={`translate(${360 - 360 * zoom} ${215 - 215 * zoom}) scale(${zoom})`}>{layout.edges.map(([a, b], index) => { const from = nodes.find((node) => node.id === a); const to = nodes.find((node) => node.id === b); return <line className="graph-edge" key={`${expandedId}-${a}-${b}`} style={{ animationDelay: `${index * 45}ms` }} x1={from.x} y1={from.y} x2={to.x} y2={to.y} />; })}{nodes.map((node, index) => <g key={`${expandedId}-${node.id}`} role="button" tabIndex="0" aria-label={`${node.label}${node.kind === "project" ? ", project node" : ""}`} className={`graph-node ${node.kind === "detail" ? "is-detail" : ""} ${selected === node.id ? "is-selected" : ""}`} style={{ animationDelay: `${index * 65}ms` }} transform={`translate(${node.x} ${node.y})`} onPointerDown={(event) => startDrag(event, node.id)} onClick={() => setSelected(node.id)} onDoubleClick={() => node.kind === "project" && onOpen(node.id)} onKeyDown={(event) => onNodeKeyDown(event, node.id, node.kind === "project" ? node.id : null)}><circle r={selected === node.id ? 12 : node.kind === "detail" ? 7 : 8} /><foreignObject className="graph-node-icon-slot" x="-7" y="-7" width="14" height="14"><span xmlns="http://www.w3.org/1999/xhtml"><AppIcon name={node.kind === "detail" ? "application" : node.id} size={13} /></span></foreignObject><text x="0" y="25" textAnchor="middle">{node.label}</text></g>)}</g></svg><div className="graph-selection"><div><span>{selectedNode?.label}</span><small>{getProjectFolder(projectId || selected)}{selectedNode?.kind === "detail" ? selectedNode.label : ""}</small></div><div className="graph-selection-actions">{projectId && <button type="button" onClick={followConnections}>{folderOpen ? (lang === "ru" ? "СВЕРНУТЬ ВЕТКИ" : "COLLAPSE BRANCHES") : (lang === "ru" ? "РАЗВЕРНУТЬ ВЕТКИ" : "EXPAND CONNECTIONS")}</button>}{projectId && <button type="button" onClick={() => onOpen(projectId)}>{lang === "ru" ? "ОТКРЫТЬ ПРОЕКТ ↗" : "OPEN PROJECT ↗"}</button>}</div>{!projectId && <small>{lang === "ru" ? "Выбери проектный узел, чтобы показать его связи." : "Select a project node to expand its connections."}</small>}</div></div>;
}

function SettingsApp({ lang, onLanguageChange, onReboot, onShutdown, onLock, onScreensaver, onReset }) {
  const ru = lang === "ru";
  const [reduced, setReduced] = useState(() => { try { return window.localStorage.getItem("navi-reduced-motion-v1") === "true"; } catch { return false; } });
  const [scanlines, setScanlines] = useState(() => { try { return window.localStorage.getItem("navi-scanline-v1") === "true"; } catch { return false; } });
  const [screensaver, setScreensaver] = useState(() => readScreensaverMinutes(browserStorage()));
  const [shortcut, setShortcut] = useState(() => readLockShortcut(browserStorage()));
  const [systemSound, setSystemSound] = useState(getSystemSoundSettings);
  const [autoExpand, setAutoExpand] = useState(() => { try { return window.localStorage.getItem("copland-player-auto-expand-v1") !== "false"; } catch { return true; } });
  const toggle = (key, value, setValue, effect) => { setValue(value); try { window.localStorage.setItem(key, String(value)); } catch { /* session-only */ } effect?.(value); window.dispatchEvent(new Event("navi-preferences-change")); window.dispatchEvent(new Event("copland-preferences-change")); };
  const updateSystemSound = (next) => { const saved = setSystemSoundSettings(next); setSystemSound(saved); window.dispatchEvent(new Event("copland-preferences-change")); };
  return <div className="settings-app"><label className="setting-row"><span>{ru ? "ЯЗЫК ИНТЕРФЕЙСА" : "INTERFACE LANGUAGE"}</span><select value={lang} onChange={(event) => onLanguageChange(event.target.value)}><option value="en">English</option><option value="ru">Русский</option></select></label><label className="setting-row"><span>{ru ? "УМЕНЬШИТЬ АНИМАЦИЮ" : "REDUCED MOTION"}</span><input type="checkbox" checked={reduced} onChange={(event) => toggle("navi-reduced-motion-v1", event.target.checked, setReduced, (value) => document.documentElement.classList.toggle("reduce-motion", value))} /></label><label className="setting-row"><span>{ru ? "СКАНИРУЮЩИЕ ЛИНИИ" : "SCANLINE OVERLAY"}</span><input type="checkbox" checked={scanlines} onChange={(event) => toggle("navi-scanline-v1", event.target.checked, setScanlines, (value) => document.documentElement.classList.toggle("scanlines-on", value))} /></label>
    <label className="setting-row"><span>{ru ? "ЗАСТАВКА ПОСЛЕ БЕЗДЕЙСТВИЯ" : "SCREENSAVER AFTER IDLE"}</span><select value={screensaver} onChange={(event) => { const value = Number(event.target.value); setScreensaver(value); try { window.localStorage.setItem("copland-screensaver-minutes-v1", String(value)); } catch { /* session-only */ } window.dispatchEvent(new Event("copland-preferences-change")); }}><option value="0">{ru ? "Отключена" : "Disabled"}</option><option value="1">1 {ru ? "минута" : "minute"}</option><option value="3">3 {ru ? "минуты" : "minutes"}</option><option value="5">5 {ru ? "минут" : "minutes"}</option><option value="10">10 {ru ? "минут" : "minutes"}</option></select></label>
    <label className="setting-row"><span>{ru ? "СОЧЕТАНИЕ ДЛЯ БЛОКИРОВКИ" : "LOCK SHORTCUT"}</span><select value={shortcut} onChange={(event) => { const value = event.target.value; setShortcut(value); try { window.localStorage.setItem("copland-lock-shortcut-v1", value); } catch { /* session-only */ } window.dispatchEvent(new Event("copland-preferences-change")); }}><option value="Alt+Shift+L">Alt + Shift + L</option><option value="Ctrl+Alt+L">Ctrl + Alt + L</option><option value="disabled">{ru ? "Отключено" : "Disabled"}</option></select></label>
    <label className="setting-row"><span>{ru ? "СИСТЕМНЫЕ ЗВУКИ" : "SYSTEM SOUNDS"}</span><input type="checkbox" checked={systemSound.enabled} onChange={(event) => updateSystemSound({ enabled: event.target.checked })} /></label><div className="setting-row setting-sound-level"><label><span>{ru ? "ГРОМКОСТЬ СИСТЕМНЫХ ЗВУКОВ" : "SYSTEM SOUND LEVEL"}</span><input type="range" min="0" max="1" step="0.01" value={systemSound.volume} onChange={(event) => updateSystemSound({ volume: Number(event.target.value) })} /></label><button type="button" onClick={() => { playSystemSound("ready"); }}>{ru ? "ПРОСЛУШАТЬ" : "PREVIEW"}</button></div>
    <label className="setting-row"><span>{ru ? "РАЗВОРАЧИВАТЬ ПЛЕЕР ПРИ СТАРТЕ" : "EXPAND PLAYER ON PLAY"}</span><input type="checkbox" checked={autoExpand} onChange={(event) => toggle("copland-player-auto-expand-v1", event.target.checked, setAutoExpand)} /></label>
    <div className="setting-actions"><button type="button" onClick={onScreensaver}>{ru ? "ПОКАЗАТЬ ЗАСТАВКУ" : "PREVIEW SCREENSAVER"}</button><button type="button" onClick={onLock}>{ru ? "ЗАБЛОКИРОВАТЬ" : "LOCK SESSION"}</button><button type="button" onClick={onShutdown}>{ru ? "ВЫКЛЮЧИТЬ COPLAND" : "SHUT DOWN COPLAND"}</button><button type="button" onClick={onReboot}>{ru ? "ПЕРЕЗАПУСТИТЬ COPLAND" : "REBOOT COPLAND"}</button><button type="button" onClick={onReset}>{ru ? "СБРОСИТЬ РАСКЛАДКУ" : "RESET DESKTOP LAYOUT"}</button></div><p className="setting-note">{ru ? "Copland работает в браузере. Выключение затрагивает только этот интерфейс." : "Copland runs inside this browser. Shut down only affects this interface."}</p></div>;
}


export default function ApplicationContent({ appId, lang, onOpen, onClose, onLanguageChange, onReboot, onShutdown, onLock, onScreensaver, onReset, payload, windows, activeId, onWindowAction, bootStage, visible = true }) {
  if (appId === "menu") return <MenuApp onOpen={onOpen} onClose={onClose} lang={lang} onLock={onLock} onScreensaver={onScreensaver} onShutdown={onShutdown} />;
  if (appId === "files") return <FileNavigatorApp lang={lang} onOpen={onOpen} />;
  if (appId === "file-viewer") return <DocumentViewerApp lang={lang} payload={payload} onOpen={onOpen} />;
  if (appId === "media") return <div className="media-app"><span className="app-kicker">MEDIA / SOUNDCLOUD</span><p>{lang === "ru" ? "Единый поток продолжается при переключении окон и экранов." : "One shared stream continues across windows and system states."}</p><MediaPlayer lang={lang} variant="app" /></div>;
  if (appId === "monitor") return <SystemMonitorApp lang={lang} windows={windows} activeId={activeId} onWindowAction={onWindowAction} bootStage={bootStage} />;
  if (appId === "profile") return <ProfileApp lang={lang} onOpen={onOpen} />;
  if (appId === "data") return <DataApp onOpen={onOpen} lang={lang} />;
  if (appId === "mail") return <MailApp lang={lang} />;
  if (appId === "network") return <NetworkApp lang={lang} onOpen={onOpen} />;
  if (appId === "settings") return <SettingsApp lang={lang} onLanguageChange={onLanguageChange} onReboot={onReboot} onShutdown={onShutdown} onLock={onLock} onScreensaver={onScreensaver} onReset={onReset} />;
  if (appId === "terminal") return <Suspense fallback={<div className="terminal-loading">{lang === "ru" ? "ЗАПУСК COPLAND SHELL…" : "STARTING COPLAND SHELL…"}</div>}><TerminalApp lang={lang} windows={windows} activeId={activeId} onWindowAction={onWindowAction} onOpen={onOpen} onReboot={onReboot} onShutdown={onShutdown} /></Suspense>;
  if (appId === "wired") return <WiredApp lang={lang} onOpen={onOpen} />;
  if (PROJECTS[appId]) return <ProjectAppRouter appId={appId} lang={lang} onOpen={onOpen} visible={visible} onDiscoverClue={(projectId) => window.dispatchEvent(new CustomEvent("copland:wired-clue", { detail: { projectId } }))} />;
  return null;
}
