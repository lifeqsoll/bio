const LABELS = {
  synthetic: { en: "DEMONSTRATION / SYNTHETIC DATA", ru: "ДЕМОНСТРАЦИЯ / СИНТЕТИЧЕСКИЕ ДАННЫЕ" },
  "prepared-results": { en: "PREPARED RESULTS / NO LIVE INFERENCE", ru: "ПОДГОТОВЛЕННЫЕ РЕЗУЛЬТАТЫ / БЕЗ INFERENCE" },
  "concept-illustration": { en: "CONCEPT ILLUSTRATION / NOT A PSP BUILD", ru: "ИЛЛЮСТРАЦИЯ КОНЦЕПЦИИ / НЕ СБОРКА ДЛЯ PSP" },
};

export default function DemoDisclosure({ kind = "synthetic", lang = "en", children }) {
  const locale = lang === "ru" ? "ru" : "en";
  return <div className="demo-disclosure" role="note"><span className="demo-indicator" aria-hidden="true" />{children ?? LABELS[kind]?.[locale] ?? LABELS.synthetic[locale]}</div>;
}
