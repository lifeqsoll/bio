import { useMemo, useState } from "react";
import ProjectDetails from "../shared/ProjectDetails.jsx";
import { assets, auditHistory, evidence, findings, getRelationships, reports, services, workspacePolicy } from "./demoData.js";
import { getGraphLayout } from "./graphLayout.js";

const labels = {
  en: { graph: "GRAPH", audits: "AUDIT HISTORY", reports: "REPORTS", assets: "ASSETS", services: "SERVICES", findings: "FINDINGS", workspace: "PREPARED LOCAL WORKSPACE", selection: "SELECTION", relationships: "RELATED RECORDS", evidence: "EVIDENCE SAMPLE", provenance: "Provenance", confidence: "Confidence", synthetic: "SYNTHETIC FIXTURE", none: "No prepared relationship for this record.", local: "Local fixture only · no scanning or tools", back: "Use the list or graph to inspect prepared objects." },
  ru: { graph: "ГРАФ", audits: "ИСТОРИЯ АУДИТОВ", reports: "ОТЧЁТЫ", assets: "АКТИВЫ", services: "СЕРВИСЫ", findings: "НАХОДКИ", workspace: "ПОДГОТОВЛЕННАЯ ЛОКАЛЬНАЯ СРЕДА", selection: "ВЫБРАННАЯ ЗАПИСЬ", relationships: "СВЯЗАННЫЕ ЗАПИСИ", evidence: "ПРИМЕР EVIDENCE", provenance: "Происхождение", confidence: "Достоверность", synthetic: "СИНТЕТИЧЕСКАЯ ФИКСТУРА", none: "Для этой записи нет подготовленных связей.", local: "Только локальные фикстуры · без сканирования и инструментов", back: "Выбери объект в списке или графе." },
};

const recordMap = Object.fromEntries([...assets, ...services, ...findings].map((record) => [record.id, record]));
const graph = getGraphLayout();
const tabNames = ["assets", "services", "findings"];

export default function PentagraApp({ lang, onOpen, onDiscoverClue }) {
  const ru = lang === "ru";
  const locale = ru ? "ru" : "en";
  const text = labels[locale];
  const [view, setView] = useState("graph");
  const [category, setCategory] = useState("assets");
  const [selectedId, setSelectedId] = useState("asset-edge-node");
  const [selectedAudit, setSelectedAudit] = useState(auditHistory[0].id);
  const [selectedReport, setSelectedReport] = useState(reports[0].id);
  const records = category === "assets" ? assets : category === "services" ? services : findings;
  const selected = recordMap[selectedId];
  const connections = useMemo(() => getRelationships(selectedId), [selectedId]);
  const relatedIds = new Set(connections.flat());
  const relatedRecords = [...relatedIds].filter((id) => id !== selectedId).map((id) => recordMap[id]).filter(Boolean);
  const selectedEvidence = selected?.type === "finding" ? evidence.filter((item) => selected.evidenceIds.includes(item.id)) : [];
  const report = reports.find((item) => item.id === selectedReport);
  const audit = auditHistory.find((item) => item.id === selectedAudit);

  const moveSelection = (event, index) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const next = (index + (event.key === "ArrowDown" ? 1 : records.length - 1)) % records.length;
    setSelectedId(records[next].id);
    event.currentTarget.parentElement?.querySelectorAll("button[role='option']")[next]?.focus();
  };
  const chooseGraphNode = (event, id) => {
    if (id === "workspace-root") return;
    if (["Enter", " "].includes(event.key)) {
      event.preventDefault();
      setSelectedId(id);
    }
    if (event.key === "ArrowDown" || event.key === "ArrowRight") {
      event.preventDefault();
      const index = graph.nodes.findIndex((node) => node.id === id);
      document.querySelector(`[data-penta-node="${graph.nodes[(index + 1) % graph.nodes.length].id}"]`)?.focus();
    }
    if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
      event.preventDefault();
      const index = graph.nodes.findIndex((node) => node.id === id);
      document.querySelector(`[data-penta-node="${graph.nodes[(index + graph.nodes.length - 1) % graph.nodes.length].id}"]`)?.focus();
    }
  };

  return <ProjectDetails projectId="pentagra" lang={lang} onOpen={onOpen} onDiscoverClue={onDiscoverClue} demoKind="synthetic">
    <section className="penta-demo" aria-label={ru ? "Локальная демонстрация PENTAGRA" : "PENTAGRA local demonstration"}>
      <div className="penta-demo-heading"><div><span className="app-kicker">{text.workspace}</span><h3>{ru ? "Граф инфраструктуры" : "Infrastructure knowledge graph"}</h3></div><span className="penta-local-indicator">{text.local}</span></div>
      <div className="penta-tabs" role="tablist" aria-label={ru ? "Раздел демонстрации" : "Demo section"}>
        {["graph", "audits", "reports"].map((item) => <button type="button" role="tab" aria-selected={view === item} key={item} onClick={() => setView(item)}>{text[item]}</button>)}
      </div>
      {view === "graph" ? <>
        <div className="penta-category-tabs" role="tablist" aria-label={ru ? "Тип записи" : "Record type"}>{tabNames.map((item) => <button type="button" role="tab" aria-selected={category === item} key={item} onClick={() => { setCategory(item); setSelectedId((item === "assets" ? assets : item === "services" ? services : findings)[0].id); }}>{text[item]}</button>)}</div>
        <div className="penta-workspace">
          <nav className="penta-record-list" role="listbox" aria-label={text[category]}>{records.map((record, index) => <button type="button" role="option" aria-selected={selectedId === record.id} className={selectedId === record.id ? "is-selected" : ""} key={record.id} onClick={() => setSelectedId(record.id)} onKeyDown={(event) => moveSelection(event, index)}><small>{String(index + 1).padStart(2, "0")}</small><span>{record.name}</span><i>{record.type}</i></button>)}</nav>
          <div className="penta-graph-panel"><div className="penta-graph-caption"><span>{ru ? "СВЯЗИ ИЗ ПОДГОТОВЛЕННОГО НАБОРА" : "EDGES FROM PREPARED FIXTURE"}</span><small>{workspacePolicy.mode}</small></div><svg className="penta-graph" viewBox="0 0 600 360" aria-label={ru ? "Граф синтетических активов, сервисов и находок" : "Graph of synthetic assets, services and findings"}>
            {graph.edges.map(([from, to]) => { const a = graph.nodes.find((node) => node.id === from); const b = graph.nodes.find((node) => node.id === to); const isRelated = relatedIds.has(from) && relatedIds.has(to); return <line key={`${from}-${to}`} className={isRelated ? "is-related" : ""} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />; })}
            {graph.nodes.map((node) => <g key={node.id} data-penta-node={node.id} tabIndex={node.id === "workspace-root" ? -1 : 0} role={node.id === "workspace-root" ? undefined : "button"} aria-label={recordMap[node.id]?.name ?? node.label} className={`penta-graph-node node-${node.type}${selectedId === node.id ? " is-selected" : ""}`} transform={`translate(${node.x} ${node.y})`} onClick={() => node.id !== "workspace-root" && setSelectedId(node.id)} onKeyDown={(event) => chooseGraphNode(event, node.id)}><circle r={node.type === "workspace" ? 20 : selectedId === node.id ? 15 : 12} /><text textAnchor="middle" y={node.type === "workspace" ? 34 : 27}>{node.label}</text></g>)}
          </svg><div className="penta-graph-legend">{text.assets} · {text.services} · {text.findings}</div></div>
          <aside className="penta-inspector"><span className="app-kicker">{text.selection}</span>{selected ? <><h4>{selected.name}</h4><small>{selected.role ?? selected.severity} · {text.synthetic}</small><p>{selected.description[locale]}</p><section><h5>{text.relationships}</h5>{relatedRecords.length ? relatedRecords.map((record) => <button type="button" key={record.id} onClick={() => { setCategory(record.type === "asset" ? "assets" : record.type === "service" ? "services" : "findings"); setSelectedId(record.id); }}>{record.name}<span>↗</span></button>) : <p>{text.none}</p>}</section>{selectedEvidence.length > 0 && <section><h5>{text.evidence}</h5>{selectedEvidence.map((item) => <article key={item.id}><strong>{item.title}</strong><code>{item.excerpt[locale]}</code><small>{text.provenance}: {item.provenance} · {text.confidence}: {item.confidence}</small></article>)}</section>}</> : <p>{text.back}</p>}</aside>
        </div>
      </> : view === "audits" ? <div className="penta-history-view"><nav aria-label={text.audits}>{auditHistory.map((item) => <button type="button" className={selectedAudit === item.id ? "is-selected" : ""} key={item.id} onClick={() => setSelectedAudit(item.id)}><time>{item.date}</time><strong>{item.label[locale]}</strong><small>{text.synthetic}</small></button>)}</nav><article><span className="app-kicker">{text.synthetic}</span><h4>{audit.label[locale]}</h4><p>{audit.summary[locale]}</p><small>{ru ? "История демонстрационной среды · реальные аудиты не загружались" : "Demo workspace history · no real audits were loaded"}</small></article></div> : <div className="penta-history-view"><nav aria-label={text.reports}>{reports.map((item) => <button type="button" className={selectedReport === item.id ? "is-selected" : ""} key={item.id} onClick={() => setSelectedReport(item.id)}><strong>{item.title[locale]}</strong><small>{text.synthetic} · {item.findingIds.length} {ru ? "записей" : "records"}</small></button>)}</nav><article><span className="app-kicker">{text.synthetic}</span><h4>{report.title[locale]}</h4><p>{report.body[locale]}</p><h5>{ru ? "СВЯЗАННЫЕ НАХОДКИ" : "LINKED FINDINGS"}</h5>{report.findingIds.map((id) => <button className="penta-report-finding" type="button" key={id} onClick={() => { setView("graph"); setCategory("findings"); setSelectedId(id); }}>{recordMap[id].name}<span>↗</span></button>)}</article></div>}
      <p className="penta-footnote">{ru ? "Go CLI / Bubble Tea TUI / ограниченная оркестрация / SQLite / встроенный Sigma.js — факты проекта. Эта демонстрация только просматривает локальные фикстуры." : "Go CLI / Bubble Tea TUI / bounded orchestration / SQLite / embedded Sigma.js are project facts. This demo only browses local fixtures."}</p>
    </section>
  </ProjectDetails>;
}
