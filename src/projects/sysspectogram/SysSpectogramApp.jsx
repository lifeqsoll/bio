import { useMemo, useState } from "react";
import Spectrogram from "../../components/Spectrogram.jsx";
import { PROJECTS } from "../../data/projects.js";
import ProjectDetails from "../shared/ProjectDetails.jsx";
import { createTelemetryScenario } from "./telemetry.js";

function MetricPlot({ title, unit, data, color, lang }) {
  const points = data.map(({ value }, index) => `${(index / Math.max(1, data.length - 1)) * 600},${115 - value * 1.02}`).join(" ");
  const latest = data.at(-1)?.value ?? 0;
  return <figure className="sys-metric-plot"><figcaption><span>{title}</span><strong>{latest.toFixed(1)}{unit === "%" ? "%" : ""}</strong></figcaption><svg viewBox="0 0 600 120" role="img" aria-label={`${title} ${lang === "ru" ? "синтетический график" : "synthetic plot"}`}><line x1="0" y1="20" x2="600" y2="20" /><line x1="0" y1="60" x2="600" y2="60" /><line x1="0" y1="100" x2="600" y2="100" /><polyline points={points} style={{ stroke: color }} /></svg><small>{unit}</small></figure>;
}

export default function SysSpectogramApp({ lang, onOpen, onDiscoverClue, visible = true }) {
  const ru = lang === "ru";
  const [kind, setKind] = useState("normal");
  const scenario = useMemo(() => createTelemetryScenario(kind, 23), [kind]);
  const project = PROJECTS.sysspectogram;

  return <ProjectDetails projectId="sysspectogram" lang={lang} onOpen={onOpen} onDiscoverClue={onDiscoverClue} demoKind="synthetic">
    <section className="sys-demo" aria-label={ru ? "Демонстрация телеметрии SysSpectogram" : "SysSpectogram telemetry demonstration"}>
      <div className="sys-demo-heading"><div><span className="app-kicker">{ru ? "МОНИТОРИНГОВЫЙ СТЕНД" : "MONITORING WORKSPACE"}</span><h3>{ru ? "Синтетический поток телеметрии" : "Synthetic telemetry stream"}</h3></div><span className="sys-demo-disclosure">{scenario.disclosure}</span></div>
      <div className="sys-demo-controls" role="group" aria-label={ru ? "Сценарий телеметрии" : "Telemetry scenario"}>
        <button type="button" aria-pressed={kind === "normal"} onClick={() => setKind("normal")}>{ru ? "НОРМАЛЬНАЯ НАГРУЗКА" : "NORMAL LOAD"}</button>
        <button type="button" aria-pressed={kind === "anomaly"} onClick={() => setKind("anomaly")}>{ru ? "АНОМАЛЬНЫЙ СЦЕНАРИЙ" : "ANOMALY SCENARIO"}</button>
        <span>{ru ? "Детерминированный replay · 60 с" : "Deterministic replay · 60 s"}</span>
      </div>
      <div className="sys-signal-panel"><div className="sys-spectrum-wrap"><Spectrogram enabled={visible} /><span>{ru ? "ЛОКАЛЬНАЯ СПЕКТРОГРАММА СЦЕНАРИЯ" : "LOCAL SCENARIO SPECTROGRAM"}</span></div><div className="sys-risk-readout"><small>{ru ? "СИНТЕТИЧЕСКАЯ ОЦЕНКА РИСКА" : "SYNTHETIC RISK SCORE"}</small><strong>{scenario.riskScore.value}<i>/100</i></strong><div className="sys-risk-track"><span style={{ width: `${scenario.riskScore.value}%` }} /></div><em>{ru ? (kind === "anomaly" ? "Повышенный сигнал фикстуры" : "Базовый сигнал фикстуры") : scenario.riskScore.label}</em><small>{ru ? "Подготовленное значение · inference не выполняется" : "Prepared value · no inference is running"}</small></div></div>
      <div className="sys-metric-grid"><MetricPlot title="CPU" unit="%" data={scenario.cpu} color="#567f90" lang={lang} /><MetricPlot title="RAM" unit="%" data={scenario.ram} color="#728f89" lang={lang} /><MetricPlot title={ru ? "СЕТЕВАЯ АКТИВНОСТЬ" : "NETWORK ACTIVITY"} unit={ru ? "относительная активность · %" : "relative activity · %"} data={scenario.network} color="#52677f" lang={lang} /></div>
      <div className="sys-demo-columns">
        <section><h4>{ru ? "МОДЕЛЬНЫЕ ЭТАПЫ · ЗНАЧЕНИЯ ПОДГОТОВЛЕНЫ" : "MODEL STAGES · PREPARED VALUES"}</h4>{scenario.modelLayers.map((layer) => <div className="sys-model-row" key={layer.id}><span>{layer.name}</span><b>{layer.displayValue.toFixed(2)}</b><small>{ru ? "не inference" : "not inference"}</small></div>)}</section>
        <section><h4>{ru ? "ЖУРНАЛ СОБЫТИЙ" : "EVENT TIMELINE"}</h4><ol className="sys-event-list">{scenario.events.map((event) => <li className={`level-${event.level}`} key={`${event.second}-${event.level}`}><time>00:{String(event.second).padStart(2, "0")}</time><span>{event.message[ru ? "ru" : "en"]}</span></li>)}</ol></section>
      </div>
      <section className="sys-incident-section"><h4>{ru ? "ИНЦИДЕНТЫ СЦЕНАРИЯ" : "SCENARIO INCIDENTS"}</h4>{scenario.incidents.length ? scenario.incidents.map((incident) => <article key={incident.id}><b>{incident.title[ru ? "ru" : "en"]}</b><span>00:{incident.second}</span><p>{incident.detail[ru ? "ru" : "en"]}</p></article>) : <p>{ru ? "Для базовой фикстуры записей инцидентов нет." : "No incident records in the baseline fixture."}</p>}</section>
      <section className="sys-architecture-map"><h4>{ru ? "АРХИТЕКТУРА ПО АУДИРОВАННОМУ ПРОЕКТУ" : "AUDITED PROJECT ARCHITECTURE"}</h4><div className="sys-architecture-tags"><span>Python / canonical host + ML path</span><span>Rust agent / optional telemetry + shadow metrics</span><span>guard-core / separate bounded helper</span><span>ONNX / optional agent feature + model</span><span>Control Center / Tauri 2 · Rust · Svelte 5</span><span>Fleet Center / separate Tauri · Svelte administration</span></div><p>{ru ? project.architecture[1].ru : project.architecture[1].en} {ru ? "Значения в этом браузерном стенде подготовлены заранее; сбор хоста, eBPF и ONNX inference не запускаются." : "Values in this browser workspace are prepared; host collection, eBPF, and ONNX inference do not run."}</p></section>
    </section>
  </ProjectDetails>;
}
