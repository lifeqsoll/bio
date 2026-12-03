const SAMPLE_COUNT = 60;

function randomSource(seed) {
  let state = (Number(seed) >>> 0) || 1;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 0x1_0000_0000;
  };
}

function createSeries(kind, random, channel) {
  return Array.from({ length: SAMPLE_COUNT }, (_, index) => {
    const wave = Math.sin(index / (channel === "ram" ? 10 : 5) + channel.length) * (channel === "ram" ? 3 : 9);
    const baseline = channel === "cpu" ? 27 : channel === "ram" ? 48 : 18;
    const burst = kind === "anomaly" && index >= 37 && index <= 47
      ? (channel === "cpu" ? 53 : channel === "ram" ? 15 : 46) * Math.max(0.15, 1 - Math.abs(index - 42) / 8)
      : 0;
    const noise = (random() - 0.5) * (channel === "ram" ? 4 : 12);
    return { second: index, value: Math.round(Math.max(0, Math.min(100, baseline + wave + burst + noise)) * 10) / 10 };
  });
}

const eventSet = (kind) => kind === "anomaly"
  ? [
      { second: 0, level: "info", message: { en: "Synthetic replay started", ru: "Начато синтетическое воспроизведение" } },
      { second: 18, level: "info", message: { en: "Baseline window assembled", ru: "Собрано базовое окно" } },
      { second: 37, level: "warn", message: { en: "Prepared CPU burst enters the signal", ru: "В сигнале появляется подготовленный всплеск CPU" } },
      { second: 42, level: "alert", message: { en: "Fixture marks correlated metric deviation", ru: "Фикстура отмечает согласованное отклонение метрик" } },
      { second: 48, level: "info", message: { en: "Synthetic burst returns toward baseline", ru: "Синтетический всплеск возвращается к базовому уровню" } },
      { second: 59, level: "info", message: { en: "Replay window complete", ru: "Окно воспроизведения завершено" } },
    ]
  : [
      { second: 0, level: "info", message: { en: "Synthetic replay started", ru: "Начато синтетическое воспроизведение" } },
      { second: 18, level: "info", message: { en: "Baseline window assembled", ru: "Собрано базовое окно" } },
      { second: 34, level: "info", message: { en: "Metrics remain within fixture baseline", ru: "Метрики остаются в пределах базовой фикстуры" } },
      { second: 59, level: "info", message: { en: "Replay window complete", ru: "Окно воспроизведения завершено" } },
    ];

export function createTelemetryScenario(kind = "normal", seed = 1) {
  if (!new Set(["normal", "anomaly"]).has(kind)) throw new TypeError("Scenario kind must be normal or anomaly");
  const random = randomSource(seed);
  const cpu = createSeries(kind, random, "cpu");
  const ram = createSeries(kind, random, "ram");
  const network = createSeries(kind, random, "network");
  const anomaly = kind === "anomaly";

  return {
    kind,
    seed: Number(seed) >>> 0,
    disclosure: "DEMONSTRATION / SYNTHETIC DATA · NO HOST TELEMETRY",
    units: { cpu: "%", ram: "%", network: "relative activity · %" },
    cpu,
    ram,
    network,
    events: eventSet(kind),
    incidents: anomaly
      ? [{ id: "fixture-incident-01", second: 42, severity: "review", title: { en: "Correlated metric deviation", ru: "Согласованное отклонение метрик" }, detail: { en: "Prepared scenario annotation; not a detected host incident.", ru: "Аннотация подготовленного сценария; это не обнаруженный инцидент хоста." } }]
      : [],
    riskScore: { value: anomaly ? 82 : 14, label: anomaly ? "Elevated fixture signal" : "Baseline fixture signal", source: "synthetic-fixture" },
    modelLayers: [
      { id: "cnn", name: "CNN heatmap path", displayValue: anomaly ? 0.78 : 0.12, source: "prepared-display-value", inferenceRun: false },
      { id: "isolation-forest", name: "Isolation Forest tabular path", displayValue: anomaly ? 0.88 : 0.16, source: "prepared-display-value", inferenceRun: false },
      { id: "fusion", name: "Documented fusion · 0.6 × CNN + 0.4 × Isolation Forest", displayValue: anomaly ? 0.82 : 0.14, source: "prepared-display-value", inferenceRun: false },
    ],
  };
}
