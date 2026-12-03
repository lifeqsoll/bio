import { useCallback, useEffect, useRef, useState } from "react";
import { getRadialBranches } from "./branchData.js";
import { connectionBetweenEyeAndLabel, layoutBranches } from "./branchLayout.js";
import AppIcon from "../components/icons/AppIcon.jsx";

const items = [
  { id: "menu", label: { en: "MENU", ru: "МЕНЮ" }, icon: "launcher", className: "radial-menu" },
  { id: "data", label: { en: "DATA", ru: "ДАННЫЕ" }, icon: "data", className: "radial-data" },
  { id: "mail", label: { en: "MAIL", ru: "ПОЧТА" }, icon: "mail", className: "radial-mail" },
  { id: "network", label: { en: "NETWORK CONNECT", ru: "СЕТЕВОЕ СОЕДИНЕНИЕ" }, icon: "network", className: "radial-network" },
  { id: "terminal", label: { en: "TERMINAL", ru: "ТЕРМИНАЛ" }, icon: "terminal", className: "radial-terminal" },
];

function rectValue(rect) {
  return { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom };
}

function getAvoidRects(currentRoot) {
  const selectors = [".radial-link", ".identity-panel", ".desktop-title", ".system-indicators", ".desktop-footer", ".desktop-side-readout", ".language-switch", ".media-player", ".app-window:not(.is-minimized)"];
  return selectors.flatMap((selector) => Array.from(document.querySelectorAll(selector)))
    .filter((element) => !(element.classList.contains("radial-link") && element.classList.contains(`radial-${currentRoot}`)))
    .filter((element) => {
      const style = getComputedStyle(element);
      return style.display !== "none" && style.visibility !== "hidden";
    })
    .map((element) => rectValue(element.getBoundingClientRect()))
    .filter((rect) => rect.right > rect.left && rect.bottom > rect.top);
}

function curveBetween(start, end) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  return `M ${start.x} ${start.y} C ${start.x + dx * 0.42} ${start.y + dy * 0.08}, ${end.x - dx * 0.42} ${end.y - dy * 0.08}, ${end.x} ${end.y}`;
}

export default function RadialNavigation({ lang, onOpen, onExpandedChange }) {
  const rootRefs = useRef({});
  const collapseTimer = useRef(0);
  const [expandedRoot, setExpandedRoot] = useState(null);
  const [branchLayout, setBranchLayout] = useState(null);
  const [closing, setClosing] = useState(false);
  const [viewport, setViewport] = useState(() => ({ width: window.innerWidth, height: window.innerHeight }));
  const [rootConnections, setRootConnections] = useState([]);
  const branchItems = expandedRoot ? getRadialBranches(expandedRoot, lang) : [];

  const measure = useCallback(() => {
    const nextViewport = { width: window.innerWidth, height: window.innerHeight };
    setViewport(nextViewport);
    const eyeElement = document.querySelector(".mechanical-eye");
    if (!eyeElement) return;
    const eyeRect = rectValue(eyeElement.getBoundingClientRect());
    const connections = items.flatMap((item) => {
      const element = rootRefs.current[item.id];
      if (!element) return [];
      const rect = element.getBoundingClientRect();
      return [{ id: item.id, ...connectionBetweenEyeAndLabel(eyeRect, rectValue(rect)) }];
    });
    setRootConnections(connections);
    if (expandedRoot) {
      const element = rootRefs.current[expandedRoot];
      if (element) setBranchLayout(layoutBranches(rectValue(element.getBoundingClientRect()), nextViewport, getRadialBranches(expandedRoot, lang).length, eyeRect, getAvoidRects(expandedRoot)));
    }
  }, [expandedRoot, lang]);

  useEffect(() => {
    let frame = 0;
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    schedule();
    window.addEventListener("resize", schedule, { passive: true });
    document.fonts?.ready?.then(schedule);
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(schedule);
    const eye = document.querySelector(".mechanical-eye");
    const windows = document.querySelector(".desktop-windows");
    if (eye) observer?.observe(eye);
    for (const element of Object.values(rootRefs.current)) if (element) observer?.observe(element);
    const windowObserver = typeof MutationObserver === "undefined" || !windows ? null : new MutationObserver(schedule);
    windowObserver?.observe(windows, { childList: true, attributes: true, attributeFilter: ["class", "style"] });
    window.addEventListener("pointerup", schedule, { passive: true });
    return () => { cancelAnimationFrame(frame); window.removeEventListener("resize", schedule); window.removeEventListener("pointerup", schedule); observer?.disconnect(); windowObserver?.disconnect(); };
  }, [measure]);

  useEffect(() => () => window.clearTimeout(collapseTimer.current), []);
  useEffect(() => { onExpandedChange?.(Boolean(expandedRoot)); }, [expandedRoot, onExpandedChange]);

  const expandRoot = (rootId) => {
    const element = rootRefs.current[rootId];
    const eye = document.querySelector(".mechanical-eye");
    if (!element || !eye) return;
    const nextViewport = { width: window.innerWidth, height: window.innerHeight };
    setViewport(nextViewport);
    setBranchLayout(layoutBranches(rectValue(element.getBoundingClientRect()), nextViewport, getRadialBranches(rootId, lang).length, rectValue(eye.getBoundingClientRect()), getAvoidRects(rootId)));
    setExpandedRoot(rootId);
    setClosing(false);
  };

  const collapse = (after = null) => {
    if (!expandedRoot) { after?.(); return; }
    setClosing(true);
    window.clearTimeout(collapseTimer.current);
    const duration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 20 : (branchItems.length - 1) * 35 + 220;
    collapseTimer.current = window.setTimeout(() => {
      setExpandedRoot(null);
      setBranchLayout(null);
      setClosing(false);
      after?.();
    }, duration);
  };

  const toggleRoot = (rootId) => {
    if (expandedRoot === rootId && !closing) { collapse(); return; }
    if (expandedRoot) collapse(() => expandRoot(rootId));
    else expandRoot(rootId);
  };

  const activateLeaf = (leaf, element) => {
    const rect = element?.getBoundingClientRect?.();
    const originRect = rect ? { x: rect.left, y: rect.top, width: rect.width, height: rect.height } : null;
    collapse(() => { if (leaf.target) onOpen(leaf.target, { originRect }); });
  };
  const visible = Boolean(expandedRoot && branchLayout);

  return (
    <div className="radial-nav" aria-label={lang === "ru" ? "Навигация" : "Navigation"}>
      <svg className="radial-lines" viewBox={`0 0 ${viewport.width} ${viewport.height}`} preserveAspectRatio="none" aria-hidden="true">
        {rootConnections.map((connection, index) => <path className="eye-category-wire" key={connection.id} d={curveBetween(connection.start, connection.end)} style={{ animationDelay: `${index * 55}ms` }} />)}
      </svg>
      {items.map((item) => <button key={item.id} ref={(element) => { rootRefs.current[item.id] = element; }} type="button" className={`radial-link ${item.className}${expandedRoot === item.id ? " is-expanded" : ""}`} onClick={() => toggleRoot(item.id)} aria-expanded={expandedRoot === item.id} aria-controls={expandedRoot === item.id ? "radial-branches" : undefined}><AppIcon name={item.icon} size={15} /><span>{item.label[lang] ?? item.label.en}</span><i /></button>)}
      {visible && <div className={`radial-branch-layer${closing ? " is-collapsing" : ""}`} id="radial-branches" role="group" aria-label={`${items.find((item) => item.id === expandedRoot)?.label[lang]} branches`} aria-hidden={closing}>
        <svg className="radial-branch-lines" viewBox={`0 0 ${viewport.width} ${viewport.height}`} preserveAspectRatio="none" aria-hidden="true">
          <circle className="branch-origin-dot" cx={branchLayout.origin.x} cy={branchLayout.origin.y} r="3" />
          {branchItems.map((leaf, index) => {
            const point = branchLayout.items[index];
            let path;
            if (branchLayout.axis === "x") {
              const trunkX = branchLayout.side === "left" ? point.endX + branchLayout.gap / 2 : point.endX - branchLayout.gap / 2;
              path = `M ${branchLayout.origin.x} ${branchLayout.origin.y} H ${trunkX} V ${point.centerY} H ${point.endX}`;
            } else {
              path = `M ${branchLayout.origin.x} ${branchLayout.origin.y} H ${branchLayout.routeX} V ${point.centerY} H ${point.endX}`;
            }
            const delay = closing ? (branchItems.length - index - 1) * 35 : index * 60;
            return <g className="branch-wire" key={leaf.id}><path d={path} style={{ animationDelay: `${delay}ms` }} /><circle cx={point.endX} cy={point.endY} r="2.5" /></g>;
          })}
        </svg>
        {branchItems.map((leaf, index) => {
          const point = branchLayout.items[index];
          const delay = closing ? (branchItems.length - index - 1) * 35 : index * 60;
          const style = { left: point.x, top: point.y, width: branchLayout.nodeWidth, minHeight: branchLayout.nodeHeight, animationDelay: `${delay}ms` };
          const contents = <><small>{String(index + 1).padStart(2, "0")}</small><AppIcon name={leaf.target ?? leaf.id} size={15} /><span>{leaf.label}</span><i /></>;
          if (leaf.href) return <a className="radial-branch-node" style={style} key={leaf.id} href={leaf.href} target={leaf.href.startsWith("http") ? "_blank" : undefined} rel={leaf.href.startsWith("http") ? "noreferrer" : undefined} onClick={() => collapse()}>{contents}</a>;
          return <button className="radial-branch-node" style={style} key={leaf.id} type="button" onClick={(event) => activateLeaf(leaf, event.currentTarget)}>{contents}</button>;
        })}
      </div>}
    </div>
  );
}
