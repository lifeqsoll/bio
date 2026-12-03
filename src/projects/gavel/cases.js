export const GAVEL_DISCLOSURE = Object.freeze({
  en: "PREPARED RESULTS / ILLUSTRATIVE SAMPLES. No model runs here. Signals are not an authenticity verdict.",
  ru: "ПОДГОТОВЛЕННЫЕ РЕЗУЛЬТАТЫ / ИЛЛЮСТРАТИВНЫЕ ПРИМЕРЫ. Модель здесь не запускается. Сигналы не являются вердиктом о подлинности.",
});

export const GAVEL_LIMITATIONS = Object.freeze({
  en: "This browser only displays authored sample records. The Python analysis and OpenCLIP model are not run in the browser; every signal and fusion note below is a prepared result, not a fresh inference.",
  ru: "Этот браузер показывает только подготовленные записи примеров. Анализ Python и модель OpenCLIP здесь не запускаются; каждый сигнал и пояснение объединения ниже подготовлены заранее и не являются новым inference.",
});

const source = "prepared-case-record";
const layers = (records) => Object.fromEntries(Object.entries(records).map(([id, record]) => [id, { source, ...record }]));

export const GAVEL_CASES = Object.freeze([
  {
    id: "case-01",
    sampleName: { en: "Coastal composition", ru: "Прибрежная композиция" },
    sampleAsset: new URL("./assets/sample-01.svg", import.meta.url).href,
    prepared: true,
    summary: { en: "Prepared example with a possible-generation-associated global signal; this is not a finding about origin.", ru: "Подготовленный пример с общим сигналом, связанным с возможной генерацией; это не вывод о происхождении." },
    layers: layers({
      globalOpenClip: { status: "available", model: "Frozen OpenCLIP ViT-L/14 + logistic-regression probe", displayStrength: 0.74, signal: "possible-generation-associated" },
      anatomy: { status: "skipped", skipReason: { en: "No person is annotated in this prepared case.", ru: "В этой подготовленной записи человек не аннотирован." } },
      artifact: { status: "available", cue: "soft residual cue", displayStrength: 0.31, votes: false },
      geometry: { status: "skipped", skipReason: { en: "No critical perspective evidence is annotated.", ru: "Критическое свидетельство перспективы не аннотировано." } },
      physicsLight: { status: "explanatory-only", note: { en: "Light direction is shown as context only.", ru: "Направление света показано только как контекст." }, votes: false },
    }),
    fusionA: { displayOutcome: "possible-generation-associated signal in this prepared example", evidenceInputs: ["globalOpenClip"], softArtifactCanOverturnGlobalReal: false, lightingVotes: false, geometryVotesOnlyWithCriticalEvidence: true, explanation: { en: "The sample record emphasizes the global signal. The soft artifact cue cannot independently decide the case.", ru: "Запись примера подчёркивает общий сигнал. Мягкий сигнал артефактов не может самостоятельно решить случай." } },
    evidenceJSON: { case_id: "case-01", sample: "coastal-composition", provenance: "portfolio-authored illustrative fixture", model_execution: false, prepared_global_signal: "possible-generation-associated", prepared_fusion_note: "review required; no authenticity verdict" },
  },
  {
    id: "case-02",
    sampleName: { en: "Illustrative portrait", ru: "Иллюстративный портрет" },
    sampleAsset: new URL("./assets/sample-02.svg", import.meta.url).href,
    prepared: true,
    summary: { en: "Prepared example where a global signal and local layers remain mixed and inconclusive.", ru: "Подготовленный пример, где общий сигнал и локальные слои остаются неоднозначными." },
    layers: layers({
      globalOpenClip: { status: "available", model: "Frozen OpenCLIP ViT-L/14 + logistic-regression probe", displayStrength: 0.48, signal: "mixed prepared signal" },
      anatomy: { status: "available", note: { en: "Prepared symbolic layer includes a review flag.", ru: "Подготовленный символьный слой содержит отметку для проверки." }, displayStrength: 0.56 },
      artifact: { status: "available", cue: "soft residual cue", displayStrength: 0.22, votes: false },
      geometry: { status: "available", criticalEvidence: false, note: { en: "No critical geometry vote is present in this fixture.", ru: "В этой фикстуре нет критического голоса геометрии." } },
      physicsLight: { status: "explanatory-only", note: { en: "Lighting context does not vote in fusion.", ru: "Контекст освещения не участвует в голосовании при объединении." }, votes: false },
    }),
    fusionA: { displayOutcome: "inconclusive prepared example", evidenceInputs: ["globalOpenClip", "anatomy"], softArtifactCanOverturnGlobalReal: false, lightingVotes: false, geometryVotesOnlyWithCriticalEvidence: true, explanation: { en: "The authored record keeps the mixed signals visible and leaves the result inconclusive for human review.", ru: "Подготовленная запись показывает смешанные сигналы и оставляет итог неопределённым для ручной проверки." } },
    evidenceJSON: { case_id: "case-02", sample: "illustrative-portrait", provenance: "portfolio-authored illustrative fixture", model_execution: false, prepared_global_signal: "mixed", prepared_anatomy_signal: "review-flag", prepared_fusion_note: "inconclusive; human review required" },
  },
  {
    id: "case-03",
    sampleName: { en: "Geometric room", ru: "Геометрическая комната" },
    sampleAsset: new URL("./assets/sample-03.svg", import.meta.url).href,
    prepared: true,
    summary: { en: "Prepared example with no generation-associated signal shown in this fixture; it does not establish that an image is authentic.", ru: "Подготовленный пример без показанного в фикстуре сигнала генерации; он не доказывает подлинность изображения." },
    layers: layers({
      globalOpenClip: { status: "available", model: "Frozen OpenCLIP ViT-L/14 + logistic-regression probe", displayStrength: 0.16, signal: "no generation-associated signal shown in fixture" },
      anatomy: { status: "skipped", skipReason: { en: "No person is annotated in this prepared case.", ru: "В этой подготовленной записи человек не аннотирован." } },
      artifact: { status: "available", cue: "soft residual cue", displayStrength: 0.08, votes: false },
      geometry: { status: "available", criticalEvidence: false, note: { en: "No critical geometry evidence is prepared for a vote.", ru: "Критическое свидетельство геометрии для голосования не подготовлено." } },
      physicsLight: { status: "explanatory-only", note: { en: "Scene light is explanatory context only.", ru: "Освещение сцены — только поясняющий контекст." }, votes: false },
    }),
    fusionA: { displayOutcome: "no signal shown in this prepared example", evidenceInputs: ["globalOpenClip"], softArtifactCanOverturnGlobalReal: false, lightingVotes: false, geometryVotesOnlyWithCriticalEvidence: true, explanation: { en: "The prepared record shows no generation-associated signal. That does not prove an image is authentic or establish its origin.", ru: "В подготовленной записи не показан сигнал генерации. Это не доказывает подлинность изображения и не устанавливает его происхождение." } },
    evidenceJSON: { case_id: "case-03", sample: "geometric-room", provenance: "portfolio-authored illustrative fixture", model_execution: false, prepared_global_signal: "no-signal-shown", prepared_fusion_note: "not an authenticity verdict" },
  },
]);
