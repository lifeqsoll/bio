import { useCallback, useMemo, useState } from "react";
import { PROJECTS } from "../../data/projects.js";
import ProjectDetails from "../shared/ProjectDetails.jsx";
import ChunkCanvas from "./ChunkCanvas.jsx";
import { createConceptWorld, RUSTCRAFT_DEMO_COPY, updateCamera } from "./world.js";

const ui = {
  en: { workspace: "PSP ENGINE DEBUG VIEW", seed: "CONCEPT SEED", pan: "PAN", zoom: "ZOOM", camera: "CAMERA", reset: "RESET CAMERA", implemented: "IMPLEMENTED FOUNDATIONS", roadmap: "ROADMAP TARGETS", constraints: "PSP CONSTRAINTS", architecture: "PROJECT ARCHITECTURE", controls: "Arrows / WASD pan · + / − zoom · drag to move · touch drag supported", status: "EARLY DEVELOPMENT / NOT PLAYABLE" },
  ru: { workspace: "ОТЛАДОЧНЫЙ ВИД ДВИЖКА PSP", seed: "КОНЦЕПТУАЛЬНЫЙ SEED", pan: "ПЕРЕМЕЩЕНИЕ", zoom: "МАСШТАБ", camera: "КАМЕРА", reset: "СБРОСИТЬ КАМЕРУ", implemented: "РЕАЛИЗОВАННЫЕ ОСНОВЫ", roadmap: "ЦЕЛИ ROADMAP", constraints: "ОГРАНИЧЕНИЯ PSP", architecture: "АРХИТЕКТУРА ПРОЕКТА", controls: "Стрелки / WASD — камера · + / − — масштаб · перетаскивание · поддерживается touch", status: "РАННЯЯ РАЗРАБОТКА / ПОКА НЕИГРАБЕЛЕН" },
};

function FactList({ title, items, locale }) {
  return <section className="rustcraft-fact-section"><h4>{title}</h4><ul>{items.map((item) => <li key={item[locale]}>{item[locale]}</li>)}</ul></section>;
}

export default function RustCraftApp({ lang, onOpen, onDiscoverClue }) {
  const locale = lang === "ru" ? "ru" : "en";
  const text = ui[locale];
  const project = PROJECTS.rustcraft;
  const [seed, setSeed] = useState(17);
  const [camera, setCamera] = useState({ x: 0, y: 0, zoom: 1 });
  const world = useMemo(() => createConceptWorld(seed, { chunkX: -1, chunkZ: -1, columns: 4, rows: 4, chunkSize: 6 }), [seed]);
  const changeCamera = useCallback((input) => setCamera((current) => updateCamera(current, input)), []);

  return <ProjectDetails projectId="rustcraft" lang={lang} onOpen={onOpen} onDiscoverClue={onDiscoverClue} demoKind="concept-illustration">
    <section className="rustcraft-demo" aria-label={locale === "ru" ? "Иллюстрация концепции RustCraft" : "RustCraft concept illustration"}>
      <div className="rustcraft-demo-heading"><div><span className="app-kicker">{text.workspace}</span><h3>RustCraft-PSP</h3></div><span className="rustcraft-status">{text.status}</span></div>
      <p className="rustcraft-concept-disclosure">{RUSTCRAFT_DEMO_COPY[locale]}</p>
      <div className="rustcraft-scene-wrap"><ChunkCanvas world={world} camera={camera} onCameraChange={changeCamera} lang={lang} /></div>
      <div className="rustcraft-controls"><div className="rustcraft-camera-pad" role="group" aria-label={text.pan}><button type="button" aria-label={ruLabel(locale, "Вверх", "Pan up")} onClick={() => changeCamera({ dy: 18 })}>↑</button><div><button type="button" aria-label={ruLabel(locale, "Влево", "Pan left")} onClick={() => changeCamera({ dx: 20 })}>←</button><button type="button" aria-label={ruLabel(locale, "Вниз", "Pan down")} onClick={() => changeCamera({ dy: -18 })}>↓</button><button type="button" aria-label={ruLabel(locale, "Вправо", "Pan right")} onClick={() => changeCamera({ dx: -20 })}>→</button></div></div><div className="rustcraft-zoom-controls"><span>{text.zoom} {camera.zoom.toFixed(1)}×</span><small className="rustcraft-position" aria-live="polite">{text.camera} X {camera.x >= 0 ? "+" : ""}{camera.x.toFixed(0)} / Y {camera.y >= 0 ? "+" : ""}{camera.y.toFixed(0)}</small><button type="button" aria-label="Zoom in" onClick={() => changeCamera({ zoom: 0.1 })}>+</button><button type="button" aria-label="Zoom out" onClick={() => changeCamera({ zoom: -0.1 })}>−</button><button type="button" onClick={() => setCamera({ x: 0, y: 0, zoom: 1 })}>{text.reset}</button></div><div className="rustcraft-seeds"><span>{text.seed}</span>{[17, 41, 82].map((value) => <button type="button" aria-pressed={seed === value} key={value} onClick={() => setSeed(value)}>{value}</button>)}</div></div>
      <p className="rustcraft-input-hint">{text.controls}</p>
      <div className="rustcraft-fact-grid"><FactList title={text.implemented} items={project.implemented} locale={locale} /><FactList title={text.architecture} items={project.architecture} locale={locale} /><FactList title={text.roadmap} items={project.goals} locale={locale} /><section className="rustcraft-fact-section"><h4>{text.constraints}</h4><p>{project.limitations[0][locale]} {locale === "ru" ? "Цель — оптимизировать память и производительность под ограничения PSP; количественные характеристики здесь не приводятся." : "The project targets memory and performance within PSP constraints; this view does not claim specific hardware measurements."}</p><p>{project.limitations[2][locale]}</p></section></div>
    </section>
  </ProjectDetails>;
}

function ruLabel(locale, russian, english) {
  return locale === "ru" ? russian : english;
}
