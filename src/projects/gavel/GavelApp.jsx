import { useState } from "react";
import ProjectDetails from "../shared/ProjectDetails.jsx";
import { GAVEL_CASES, GAVEL_DISCLOSURE, GAVEL_LIMITATIONS } from "./cases.js";

const copy = {
  en: { workspace: "IMAGE EVIDENCE WORKSPACE", selected: "PREPARED SAMPLE", openClip: "GLOBAL OPENCLIP SIGNAL", anatomy: "ANATOMY", artifact: "ARTIFACT RESIDUALS", geometry: "PERSPECTIVE GEOMETRY", physicsLight: "PHYSICS / LIGHT", fusion: "FUSION A · PREPARED EXPLANATION", json: "VIEW EVIDENCE JSON", hide: "HIDE EVIDENCE JSON", skipped: "SKIPPED", value: "Prepared display value", noInference: "No inference was run", soft: "Soft cue · does not vote", geometryRule: "Geometry votes only with critical evidence", lightRule: "Explanatory only · no vote", choose: "SELECT A SAMPLE" },
  ru: { workspace: "СРЕДА АНАЛИЗА ИЗОБРАЖЕНИЙ", selected: "ПОДГОТОВЛЕННЫЙ ПРИМЕР", openClip: "ОБЩИЙ СИГНАЛ OPENCLIP", anatomy: "АНАТОМИЯ", artifact: "ОСТАТКИ АРТЕФАКТОВ", geometry: "ГЕОМЕТРИЯ ПЕРСПЕКТИВЫ", physicsLight: "ФИЗИКА / СВЕТ", fusion: "FUSION A · ПОДГОТОВЛЕННОЕ ПОЯСНЕНИЕ", json: "ПОКАЗАТЬ EVIDENCE JSON", hide: "СКРЫТЬ EVIDENCE JSON", skipped: "ПРОПУЩЕН", value: "Подготовленное отображаемое значение", noInference: "Inference не запускался", soft: "Мягкий сигнал · не участвует в голосовании", geometryRule: "Геометрия учитывается только при критическом evidence", lightRule: "Только поясняющий сигнал · без голоса", choose: "ВЫБЕРИ ПРИМЕР" },
};
const layerOrder = ["globalOpenClip", "anatomy", "artifact", "geometry", "physicsLight"];
const layerNames = { globalOpenClip: "openClip", anatomy: "anatomy", artifact: "artifact", geometry: "geometry", physicsLight: "physicsLight" };

function displayLayer(layer, locale, labels) {
  if (layer.status === "skipped") return layer.skipReason[locale];
  if (layer.displayStrength !== undefined) return `${labels.value}: ${layer.displayStrength.toFixed(2)} · ${labels.noInference}`;
  if (layer.criticalEvidence !== undefined) return locale === "ru" ? (layer.criticalEvidence ? "Критическое evidence подготовлено" : "Критическое evidence для голоса не подготовлено") : (layer.criticalEvidence ? "Critical evidence prepared" : "No critical evidence prepared for a vote");
  return layer.note?.[locale] ?? layer.cue;
}

export default function GavelApp({ lang, onOpen, onDiscoverClue }) {
  const locale = lang === "ru" ? "ru" : "en";
  const labels = copy[locale];
  const [caseId, setCaseId] = useState(GAVEL_CASES[0].id);
  const [showEvidence, setShowEvidence] = useState(false);
  const current = GAVEL_CASES.find((item) => item.id === caseId);

  return <ProjectDetails projectId="gavel" lang={lang} onOpen={onOpen} onDiscoverClue={onDiscoverClue} demoKind="prepared-results">
    <section className="gavel-demo" aria-label={labels.workspace}>
      <div className="gavel-demo-heading"><div><span className="app-kicker">{labels.workspace}</span><h3>{labels.choose}</h3></div><span className="gavel-prepared-tag">{GAVEL_DISCLOSURE[locale]}</span></div>
      <div className="gavel-case-tabs" role="group" aria-label={labels.choose}>{GAVEL_CASES.map((item, index) => <button type="button" aria-pressed={caseId === item.id} key={item.id} onClick={() => { setCaseId(item.id); setShowEvidence(false); }}><small>0{index + 1}</small><span>{item.sampleName[locale]}</span><i>PREPARED</i></button>)}</div>
      <div className="gavel-selected-case"><figure className="gavel-sample"><div><span>{labels.selected}</span><small>{current.sampleName[locale]}</small></div><img src={current.sampleAsset} alt={current.sampleName[locale]} /><figcaption>{current.summary[locale]}</figcaption></figure>
        <section className="gavel-layers" aria-label={locale === "ru" ? "Слои анализа" : "Analysis layers"}><h4>{locale === "ru" ? "ПОДГОТОВЛЕННЫЕ СЛОИ" : "PREPARED SIGNAL LAYERS"}</h4>{layerOrder.map((id) => { const layer = current.layers[id]; return <article className={`gavel-layer ${layer.status === "skipped" ? "is-skipped" : ""}`} key={id}><div><strong>{labels[layerNames[id]]}</strong><span>{layer.status === "skipped" ? labels.skipped : layer.status.toUpperCase()}</span></div><p>{displayLayer(layer, locale, labels)}</p>{layer.cue && <small>{layer.cue} · {labels.soft}</small>}{id === "geometry" && layer.status !== "skipped" && <small>{labels.geometryRule}</small>}{id === "physicsLight" && <small>{labels.lightRule}</small>}</article>; })}</section></div>
      <section className="gavel-fusion"><div><span className="app-kicker">{labels.fusion}</span><strong>{current.fusionA.displayOutcome}</strong></div><p>{current.fusionA.explanation[locale]}</p><div className="gavel-fusion-rules"><span>{labels.soft}</span><span>{labels.geometryRule}</span><span>{labels.lightRule}</span></div><p className="gavel-limitations">{GAVEL_LIMITATIONS[locale]}</p></section>
      <section className="gavel-evidence"><button type="button" aria-expanded={showEvidence} onClick={() => setShowEvidence((value) => !value)}>{showEvidence ? labels.hide : labels.json}</button>{showEvidence && <pre aria-label="Prepared evidence JSON">{JSON.stringify(current.evidenceJSON, null, 2)}</pre>}</section>
      <p className="gavel-uncertainty">{locale === "ru" ? "Gavel ищет сигналы, связанные с AI-generated изображениями. Сигналы могут ошибаться и не устанавливают подлинность или происхождение." : "Gavel looks for signals associated with AI-generated images. Signals can be wrong and do not establish authenticity or origin."}</p>
    </section>
  </ProjectDetails>;
}
