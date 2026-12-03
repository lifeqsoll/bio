function deepFreeze(value) {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const child of Object.values(value)) deepFreeze(child);
  }
  return value;
}

const bilingual = (en, ru) => ({ en, ru });

export const PROJECTS = deepFreeze({
  sysspectogram: {
    id: "sysspectogram",
    folderName: "SysSpectogram",
    name: "SysSpectogram",
    revision: "9684c417d4d5c479ea0f8fda15e15232d9e6cb95",
    status: bilingual("Active · v1.6.0 at audited revision", "Активная разработка · v1.6.0 на проверенной ревизии"),
    purpose: bilingual(
      "A self-hosted Linux VPS and host guard that combines telemetry, anomaly scoring, and response orchestration; it is not a full SIEM.",
      "Самостоятельно развёртываемый монитор и защитный слой для Linux VPS/хостов, объединяющий телеметрию, оценку аномалий и оркестрацию реакции; это не полноценная SIEM.",
    ),
    problem: bilingual(
      "Give an operator local visibility into host signals and suspicious changes, with a documented ML path and optional Rust telemetry agent.",
      "Дать оператору локальную видимость сигналов хоста и подозрительных изменений, с документированным ML-процессом и дополнительным Rust-агентом телеметрии.",
    ),
    currentWork: bilingual(
      "The audited repository revision is v1.6.0. The Python host/ML path remains canonical; Rust telemetry, guard-core, and desktop management are separate components.",
      "Проверенная ревизия репозитория — v1.6.0. Python-путь хоста и ML остаётся основным; Rust-телеметрия, guard-core и настольные панели являются отдельными компонентами.",
    ),
    implemented: [
      bilingual("Python is the canonical CSV collector and host-ML path. One-second metric rates form the default 60-second window.", "Python — основной сборщик CSV и ML-путь хоста. Метрики с секундной частотой формируют окно по умолчанию длительностью 60 секунд."),
      bilingual("The CNN consumes a heatmap tensor; Isolation Forest scores tabular statistics. When model artifacts/runtime are available, the documented fusion is 0.6 × CNN probability + 0.4 × Isolation Forest score.", "CNN получает тензор тепловой карты; Isolation Forest оценивает табличные статистики. При наличии артефактов и среды моделей документированное объединение: 0,6 × вероятность CNN + 0,4 × оценка Isolation Forest."),
      bilingual("A separate Rust guard-core binary exposes metrics and bounded parsing helpers and can serve rule/risk requests over a Unix socket.", "Отдельный бинарный Rust guard-core предоставляет метрики и ограниченные по объёму функции разбора, а также может обслуживать запросы правил и риска через Unix-сокет."),
      bilingual("Control Center is a Tauri 2/Rust/Svelte 5 desktop client; Fleet Center is a separate Tauri/Svelte administration app.", "Control Center — настольный клиент на Tauri 2/Rust/Svelte 5; Fleet Center — отдельное приложение администрирования на Tauri/Svelte."),
    ],
    architecture: [
      bilingual("Python owns canonical host collection, CSV/ML input, response policy, ban decisions, Telegram handling, and host-loop orchestration.", "Python отвечает за основной сбор данных хоста, входные данные CSV/ML, политику реакции, решения о блокировке, Telegram и оркестрацию цикла хоста."),
      bilingual("The optional Rust agent adds host telemetry and optional eBPF/procfs signals. Its metric-shadow path compares with Python and does not replace Python's ML input.", "Дополнительный Rust-агент собирает телеметрию хоста и необязательные сигналы eBPF/procfs. Его теневой путь сравнивает метрики с Python и не заменяет входные данные ML-пути Python."),
      bilingual("Optional agent ONNX scoring requires an optional build feature and model; guard-core remains a distinct helper service.", "Дополнительная оценка ONNX в агенте требует необязательной функции сборки и модели; guard-core остаётся отдельным вспомогательным сервисом."),
      bilingual("Control Center reads selected SQLite/JSONL data and invokes fixed local CLI/helper operations; Fleet Center manages paired remote hosts through SSH pairing and device tokens.", "Control Center читает выбранные данные SQLite/JSONL и запускает фиксированные локальные CLI/helper-операции; Fleet Center управляет подключёнными удалёнными хостами через SSH pairing и токены устройств."),
    ],
    technologies: ["Python", "Rust", "ONNX (optional)", "Tauri 2", "Svelte 5", "TypeScript", "SQLite", "JSONL", "eBPF (optional)"],
    decisions: [
      bilingual("Keep Python as the canonical ML input and response-policy owner; Rust telemetry does not silently replace it.", "Оставить Python основным входом для ML и владельцем политики реакции; Rust-телеметрия не подменяет его незаметно."),
      bilingual("Prefer ONNX in the host runtime, but keep a metrics-only path when model files or runtime are unavailable.", "Предпочитать ONNX в среде хоста, сохраняя режим только с метриками, если файлы моделей или runtime недоступны."),
      bilingual("Keep guard-core, Control Center, and Fleet Center as separate components with explicit boundaries.", "Сохранять guard-core, Control Center и Fleet Center отдельными компонентами с явными границами ответственности."),
    ],
    limitations: [
      bilingual("Host ML is optional/experimental. Missing model artifacts leave the real host path metrics-only.", "ML хоста необязателен и экспериментален. При отсутствии артефактов моделей реальный путь хоста работает только с метриками."),
      bilingual("The browser portfolio telemetry and scores are deterministic synthetic data; they do not collect visitor-host metrics or run ONNX/eBPF inference.", "Телеметрия и оценки в портфолио — детерминированные синтетические данные; они не собирают метрики компьютера посетителя и не запускают ONNX/eBPF inference."),
      bilingual("The hosted repository demo is a synthetic v1.5.0 presentation and does not run host metrics, models, or Telegram actions.", "Размещённая демонстрация репозитория — синтетическая презентация v1.5.0; она не запускает метрики хоста, модели и действия Telegram."),
    ],
    goals: [
      bilingual("Continue hardening the host guard and optional telemetry/inference paths according to the repository roadmap.", "Продолжать укрепление защиты хоста и дополнительных путей телеметрии/inference согласно roadmap репозитория."),
    ],
    technologiesNote: bilingual("Technology names describe repository components at the audited revision.", "Названия технологий описывают компоненты репозитория на проверенной ревизии."),
    documents: ["README.md", "ARCHITECTURE.md", "FEATURES.md", "DEMO.md", "technology-stack.md", "links.json", "launch.app"],
    repository: "https://github.com/lifeqsoll/SysSpectogram",
    release: { version: "v1.6.0", url: null },
    demo: { url: "https://lifeqsoll.github.io/SysSpectogram/demo/", dataKind: "synthetic", version: "v1.5.0" },
  },
  pentagra: {
    id: "pentagra",
    folderName: "PENTAGRA",
    name: "PENTAGRA",
    revision: "8bc21a6ad818bee8d3b0a3d421e7cb2aea64ed7a",
    status: bilingual("Active development", "Активная разработка"),
    purpose: bilingual(
      "A local-first Go workspace for authorized infrastructure assessment, combining scoped orchestration, evidence records, audit history, and an interactive knowledge graph.",
      "Локальная Go-среда для авторизованной оценки инфраструктуры: ограниченная областью оркестрация, записи доказательств, история аудитов и интерактивный граф знаний.",
    ),
    problem: bilingual(
      "Organize authorized security assessment work and preserve the origin, confidence, and relationships of observations in reusable reports.",
      "Организовать авторизованную оценку безопасности и сохранять происхождение, достоверность и связи наблюдений в переиспользуемых отчётах.",
    ),
    currentWork: bilingual(
      "Developing a Go-based framework for authorized penetration testing, infrastructure intelligence, security assessment automation, and interactive knowledge graphs.",
      "Разрабатываю фреймворк на Go для авторизованного тестирования на проникновение, сбора данных об инфраструктуре, автоматизации оценки безопасности и интерактивных графов знаний.",
    ),
    implemented: [
      bilingual("A Cobra CLI and Bubble Tea TUI organize local assessment workflows.", "CLI на Cobra и TUI на Bubble Tea организуют локальный процесс оценки."),
      bilingual("Scope/profile validation, registered tool adapters, and a bounded scheduler/orchestrator constrain authorized runs.", "Проверка области и профиля, зарегистрированные адаптеры инструментов и ограниченный планировщик/оркестратор ограничивают авторизованные запуски."),
      bilingual("SQLite stores local history; report normalization preserves evidence provenance and confidence; an embedded Sigma.js dashboard visualizes relationships.", "SQLite хранит локальную историю; нормализация отчётов сохраняет происхождение и достоверность доказательств; встроенная панель Sigma.js визуализирует связи."),
    ],
    architecture: [
      bilingual("Go CLI/TUI feeds scope-validated tasks through bounded orchestration and registered adapters into normalized local reports.", "Go CLI/TUI передаёт проверенные по области задачи через ограниченную оркестрацию и зарегистрированные адаптеры в нормализованные локальные отчёты."),
      bilingual("The embedded dashboard reads saved SQLite reports and does not start a scan.", "Встроенная панель читает сохранённые отчёты SQLite и не запускает сканирование."),
      bilingual("Graph relationships, audit history, comparisons, findings, evidence, and reports are derived from saved workspace data.", "Связи графа, история аудитов, сравнения, находки, доказательства и отчёты строятся по сохранённым данным рабочей среды."),
    ],
    technologies: ["Go", "Cobra", "Bubble Tea", "SQLite", "Sigma.js"],
    decisions: [
      bilingual("Keep the project local-first and require explicit scope/profile validation before authorized tool runs.", "Сохранять локальный подход и требовать явную проверку области и профиля перед авторизованным запуском инструментов."),
      bilingual("Preserve provenance and confidence so observations are not presented as verified vulnerabilities without evidence.", "Сохранять происхождение и достоверность, чтобы не выдавать наблюдения за подтверждённые уязвимости без доказательств."),
      bilingual("Separate the saved-report dashboard from real scan execution.", "Отделять панель сохранённых отчётов от выполнения реального сканирования."),
    ],
    limitations: [
      bilingual("The portfolio workspace uses only prepared synthetic assets, services, findings, evidence, history, and reports; it does not scan targets or execute external tools.", "Рабочая среда портфолио использует только подготовленные синтетические активы, сервисы, находки, доказательства, историю и отчёты; она не сканирует цели и не запускает внешние инструменты."),
      bilingual("Real tool execution in the source project is limited to explicitly authorized scope and is not part of this browser demo.", "Реальный запуск инструментов в исходном проекте ограничен явно авторизованной областью и не является частью браузерной демонстрации."),
    ],
    goals: [
      bilingual("Continue developing authorized assessment workflows, infrastructure intelligence, automation, and graph-based research views.", "Продолжать развивать авторизованные процессы оценки, сбор данных об инфраструктуре, автоматизацию и графовые представления исследований."),
    ],
    documents: ["README.md", "ARCHITECTURE.md", "FEATURES.md", "DEMO.md", "technology-stack.md", "links.json", "launch.app"],
    repository: "https://github.com/lifeqsoll/pentagra",
    release: { version: null, url: null },
    demo: { url: null, dataKind: "synthetic", version: null },
  },
  gavel: {
    id: "gavel",
    folderName: "Gavel-AI",
    name: "Gavel AI",
    revision: "3592f522fd9a7d4d5a834d2a270ad1e4e16c0bd",
    status: bilingual("Open-source prototype · Apache-2.0", "Открытый прототип · Apache-2.0"),
    license: "Apache-2.0",
    purpose: bilingual(
      "A Python/Gradio prototype that looks for signals associated with AI-generated images and supports human review.",
      "Прототип на Python/Gradio, который ищет признаки, связанные с AI-generated изображениями, и помогает ручной проверке.",
    ),
    problem: bilingual(
      "Combine a learned global image signal with local visual evidence while keeping uncertainty and skipped stages visible to reviewers.",
      "Объединить общий обученный сигнал изображения с локальными визуальными признаками и показывать проверяющему неопределённость и пропущенные этапы.",
    ),
    currentWork: bilingual(
      "An Apache-2.0 prototype whose prepared outputs require manual verification; this portfolio shows fixed examples rather than running inference.",
      "Прототип под Apache-2.0, результаты которого требуют ручной проверки; портфолио показывает подготовленные примеры, а не запускает inference.",
    ),
    implemented: [
      bilingual("The global L0 path uses frozen OpenCLIP ViT-L/14 features with a logistic-regression probe.", "Глобальный путь L0 использует замороженные признаки OpenCLIP ViT-L/14 с логистической регрессией."),
      bilingual("Local layers inspect anatomy with MediaPipe, artifact residual kurtosis as a soft cue, perspective geometry with LSD/Hough and RANSAC, and lighting/shadows as an explanatory cue.", "Локальные слои анализируют анатомию с MediaPipe, куртозис остаточных артефактов как мягкий сигнал, геометрию перспективы через LSD/Hough и RANSAC, а освещение/тени — как поясняющий сигнал."),
      bilingual("Fusion A uses hard-layer signals with a clean face-free hand veto for a known global false positive; soft artifact cues cannot overturn a global real decision.", "Fusion A использует жёсткие сигналы слоёв и veto для изображения без лиц с чистой анатомией рук при известном ложном срабатывании глобальной модели; мягкие артефактные сигналы не могут отменить глобальное решение real."),
      bilingual("Stages may be skipped with recorded reasons; outputs can be possible-generation signal, no signal, or inconclusive.", "Этапы могут пропускаться с указанием причины; результатом может быть сигнал возможной генерации, отсутствие сигнала или неопределённый вывод."),
    ],
    architecture: [
      bilingual("The Python pipeline combines global frozen CLIP features with symbolic local anatomy, artifacts, geometry, and physics/light analysis.", "Пайплайн на Python объединяет глобальные признаки замороженной CLIP-модели с символьным анализом анатомии, артефактов, геометрии и физики/освещения."),
      bilingual("Geometry votes only for critical evidence; lighting/shadows do not vote in fusion; stages can report skip reasons.", "Геометрия голосует только при критических доказательствах; освещение/тени не голосуют при объединении; этапы могут указывать причины пропуска."),
    ],
    technologies: ["Python", "Gradio", "OpenCLIP ViT-L/14", "Logistic regression", "MediaPipe", "LSD/Hough", "RANSAC"],
    decisions: [
      bilingual("Treat anatomy and critical geometry as explicit symbolic layers beside the learned global path.", "Использовать анатомию и критическую геометрию как явные символьные слои рядом с обученным глобальным путём."),
      bilingual("Keep artifact residuals a soft cue and lighting/shadows explanatory rather than voting signals.", "Оставлять остаточные артефакты мягким сигналом, а освещение/тени — поясняющими, а не голосующими признаками."),
      bilingual("Report uncertainty and skipped layers rather than forcing a binary authenticity decision.", "Показывать неопределённость и пропущенные слои, не навязывая бинарный вердикт о подлинности."),
    ],
    limitations: [
      bilingual("Signals do not prove image authenticity or origin; outputs require manual review.", "Сигналы не доказывают подлинность или происхождение изображения; результаты требуют ручной проверки."),
      bilingual("The portfolio contains fixed prepared examples; the Python model and analysis stages do not run in the browser.", "Портфолио содержит фиксированные подготовленные примеры; модель Python и этапы анализа не выполняются в браузере."),
    ],
    goals: [
      bilingual("Improve the research prototype and preserve its uncertainty-aware review workflow.", "Развивать исследовательский прототип и сохранять его процесс проверки с учётом неопределённости."),
    ],
    documents: ["README.md", "ARCHITECTURE.md", "FEATURES.md", "DEMO.md", "technology-stack.md", "links.json", "launch.app"],
    repository: "https://github.com/lifeqsoll/gavel-ai",
    release: { version: null, url: null },
    demo: { url: null, dataKind: "prepared-results", version: null },
  },
  rustcraft: {
    id: "rustcraft",
    folderName: "RustCraft-PSP",
    name: "RustCraft-PSP",
    revision: "887dec61ff30afabc86e1f92986b27c0382bdc88",
    status: bilingual("Early development · not playable", "Ранняя разработка · пока неиграбелен"),
    purpose: bilingual(
      "An independent Rust port project targeting Minecraft Java Edition 1.5.2 behavior on Sony PlayStation Portable.",
      "Независимый проект переноса на Rust с целью воспроизвести поведение Minecraft Java Edition 1.5.2 на Sony PlayStation Portable.",
    ),
    problem: bilingual(
      "Explore whether the game's systems can be progressively rebuilt within the PSP's limited performance and memory budget.",
      "Проверить, можно ли постепенно восстановить игровые системы в условиях ограничений производительности и памяти PSP.",
    ),
    currentWork: bilingual(
      "Developing a full-featured Rust port of Minecraft 1.5.2 for Sony PSP, targeting complete gameplay parity, redstone mechanics and virtually infinite procedural worlds. These are development targets; the current repository is still an early platform-qualification and partial-core project.",
      "Разрабатываю полноценный Rust-порт Minecraft 1.5.2 для Sony PSP с целью добиться полного соответствия игровым механикам, редстоуна и практически бесконечных процедурных миров. Это цели разработки; текущий репозиторий пока находится на раннем этапе квалификации платформы и частичной реализации ядра.",
    ),
    implemented: [
      bilingual("The Cargo workspace separates portable no_std game-core primitives, a platform API, PSP backend, and a deterministic desktop/headless runner.", "Cargo workspace разделяет переносимые примитивы no_std игрового ядра, платформенный API, PSP backend и детерминированный desktop/headless runner."),
      bilingual("Partial foundations include bounded input/tick scheduling, coordinate and section/region primitives, block-state storage, ray/AABB math, generational chunk/section storage, and a bounded generation queue.", "Частичные основы включают ограниченную обработку ввода и тактов, координаты и примитивы секций/регионов, хранение состояний блоков, математику ray/AABB, generational-хранилище чанков/секций и ограниченную очередь генерации."),
      bilingual("Current diagnostics include opaque section mesh fixtures and a synthetic four-chunk rendering exercise; this is not a Minecraft world.", "Текущая диагностика включает фикстуры opaque section mesh и синтетическое упражнение рендеринга четырёх чанков; это не мир Minecraft."),
    ],
    architecture: [
      bilingual("The workspace separates no_std game-core, platform API, PSP backend, and deterministic desktop/headless execution.", "Workspace разделяет no_std игровое ядро, платформенный API, PSP backend и детерминированный desktop/headless запуск."),
      bilingual("Early player camera/input, chunk storage, bounded generation, rendering and audio diagnostics are platform foundations, not complete game systems.", "Ранние камера/ввод игрока, хранение чанков, ограниченная генерация, диагностика рендеринга и аудио являются платформенными основами, а не полноценными игровыми системами."),
    ],
    technologies: ["Rust", "Cargo workspace", "no_std", "PSP backend", "Desktop/headless runner"],
    decisions: [
      bilingual("Keep portable game-core separate from platform backends and qualify the PSP path incrementally.", "Отделять переносимое игровое ядро от платформенных backend и постепенно проверять путь PSP."),
      bilingual("Use deterministic desktop/headless runs to exercise early systems before full hardware validation.", "Использовать детерминированные desktop/headless-запуски для проверки ранних систем до полноценной аппаратной валидации."),
    ],
    limitations: [
      bilingual("There is no complete Minecraft world or playable Minecraft-compatible PSP build in the audited revision.", "В проверенной ревизии нет полноценного мира Minecraft или играбельной совместимой с Minecraft сборки для PSP."),
      bilingual("Survival/Creative, crafting, entities, redstone, persistence, full historical gameplay systems, and complete compatibility remain unfinished.", "Survival/Creative, крафт, сущности, редстоун, сохранения, все исторические игровые системы и полная совместимость ещё не реализованы."),
      bilingual("Physical PSP-3000 validation was still pending in the audited repository status.", "В проверенном статусе репозитория физическая проверка на PSP-3000 ещё ожидалась."),
      bilingual("The browser voxel scene is a concept illustration, not a PSP build or playable port.", "Браузерная воксельная сцена — иллюстрация концепции, а не сборка для PSP или играбельный порт."),
    ],
    goals: [
      bilingual("Reach gameplay parity with Minecraft 1.5.2, including survival/creative modes, crafting, entities, and redstone.", "Достичь соответствия игровым механикам Minecraft 1.5.2, включая survival/creative, крафт, сущности и редстоун."),
      bilingual("Build virtually infinite procedural worlds with chunk streaming.", "Создать практически бесконечные процедурные миры с потоковой загрузкой чанков."),
      bilingual("Optimize performance and memory use for PSP constraints and complete physical hardware validation.", "Оптимизировать производительность и память под ограничения PSP и завершить проверку на физическом оборудовании."),
    ],
    documents: ["README.md", "ARCHITECTURE.md", "FEATURES.md", "DEMO.md", "ROADMAP.md", "technology-stack.md", "links.json", "launch.app"],
    repository: "https://github.com/lifeqsoll/rustcraft-psp",
    release: { version: null, url: null },
    demo: { url: null, dataKind: "concept-illustration", version: null },
  },
});

export function getProject(id) {
  return PROJECTS[id] ?? null;
}
