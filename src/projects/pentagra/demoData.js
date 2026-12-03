const freeze = (value) => {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    Object.values(value).forEach(freeze);
  }
  return value;
};

export const workspacePolicy = freeze({ mode: "prepared-local-only", scanning: false, externalTools: false, targetConnections: false });

export const assets = freeze([
  { id: "asset-edge-node", type: "asset", name: "edge-node", role: "Synthetic application host", synthetic: true, description: { en: "Fictional edge service node in the prepared workspace.", ru: "Вымышленный узел edge-сервиса в подготовленной среде." } },
  { id: "asset-vault-node", type: "asset", name: "vault-node", role: "Synthetic data host", synthetic: true, description: { en: "Fictional data node used to illustrate graph relationships.", ru: "Вымышленный узел данных для демонстрации связей графа." } },
  { id: "asset-ops-node", type: "asset", name: "ops-node", role: "Synthetic operations host", synthetic: true, description: { en: "Fictional operations node with prepared service records.", ru: "Вымышленный операционный узел с подготовленными записями сервисов." } },
]);

export const services = freeze([
  { id: "service-portal", type: "service", name: "portal-api", role: "Synthetic HTTP service", synthetic: true, description: { en: "Prepared service record; no endpoint is contacted.", ru: "Подготовленная запись сервиса; никакой endpoint не запрашивается." } },
  { id: "service-inventory", type: "service", name: "inventory-store", role: "Synthetic data service", synthetic: true, description: { en: "Prepared service relationship in the local graph.", ru: "Подготовленная связь сервиса в локальном графе." } },
  { id: "service-review", type: "service", name: "review-console", role: "Synthetic admin service", synthetic: true, description: { en: "Prepared administrative service record.", ru: "Подготовленная запись административного сервиса." } },
]);

export const findings = freeze([
  { id: "finding-session-config", type: "finding", name: "Session policy needs review", severity: "medium", evidenceIds: ["evidence-session"], synthetic: true, description: { en: "Example observation for the fictional portal service; not a verified vulnerability.", ru: "Пример наблюдения для вымышленного portal-сервиса; это не подтверждённая уязвимость." } },
  { id: "finding-inventory-note", type: "finding", name: "Data boundary review note", severity: "low", evidenceIds: ["evidence-boundary"], synthetic: true, description: { en: "Prepared note about a hypothetical trust boundary.", ru: "Подготовленная заметка о гипотетической границе доверия." } },
  { id: "finding-log-retention", type: "finding", name: "Audit retention question", severity: "info", evidenceIds: ["evidence-retention"], synthetic: true, description: { en: "Example review question; no external system was inspected.", ru: "Пример вопроса для проверки; внешние системы не исследовались." } },
]);

export const evidence = freeze([
  { id: "evidence-session", findingId: "finding-session-config", title: "Session fixture", provenance: "prepared-demo-fixture", excerpt: { en: "cookie_policy: review_required", ru: "cookie_policy: review_required" }, confidence: "illustrative", synthetic: true },
  { id: "evidence-boundary", findingId: "finding-inventory-note", title: "Boundary fixture", provenance: "prepared-demo-fixture", excerpt: { en: "data_boundary: unverified_example", ru: "data_boundary: unverified_example" }, confidence: "illustrative", synthetic: true },
  { id: "evidence-retention", findingId: "finding-log-retention", title: "Retention fixture", provenance: "prepared-demo-fixture", excerpt: { en: "retention_policy: example_only", ru: "retention_policy: example_only" }, confidence: "illustrative", synthetic: true },
]);

export const auditHistory = freeze([
  { id: "audit-003", date: "2026-11-18", label: { en: "Workspace review · 03", ru: "Проверка среды · 03" }, summary: { en: "Three prepared observations reviewed; no tools executed.", ru: "Проверены три подготовленных наблюдения; инструменты не запускались." }, synthetic: true },
  { id: "audit-002", date: "2026-11-12", label: { en: "Evidence provenance check · 02", ru: "Проверка происхождения evidence · 02" }, summary: { en: "Fixture provenance and confidence labels inspected locally.", ru: "Локально проверены метки происхождения и достоверности фикстур." }, synthetic: true },
  { id: "audit-001", date: "2026-11-04", label: { en: "Graph workspace seed · 01", ru: "Начальная настройка графа · 01" }, summary: { en: "Prepared fictional assets and service relationships loaded.", ru: "Загружены подготовленные вымышленные активы и связи сервисов." }, synthetic: true },
]);

export const reports = freeze([
  { id: "report-workspace", title: { en: "Prepared workspace summary", ru: "Сводка подготовленной среды" }, findingIds: ["finding-session-config", "finding-inventory-note", "finding-log-retention"], synthetic: true, body: { en: "A local-only example report preserving fixture provenance, illustrative confidence and graph relationships. No target assessment was performed.", ru: "Пример отчёта только для локальной среды, сохраняющий происхождение фикстур, иллюстративную достоверность и связи графа. Оценка целей не проводилась." } },
  { id: "report-provenance", title: { en: "Evidence provenance sample", ru: "Пример происхождения evidence" }, findingIds: ["finding-session-config"], synthetic: true, body: { en: "Demonstrates how a normalized report can retain where an observation came from and how certain it is.", ru: "Показывает, как нормализованный отчёт может сохранять источник наблюдения и степень уверенности." } },
]);

const edges = freeze([
  ["asset-edge-node", "service-portal"],
  ["asset-edge-node", "service-inventory"],
  ["asset-vault-node", "service-inventory"],
  ["asset-vault-node", "service-review"],
  ["asset-ops-node", "service-review"],
  ["service-portal", "finding-session-config"],
  ["service-inventory", "finding-inventory-note"],
  ["service-review", "finding-session-config"],
  ["service-review", "finding-log-retention"],
]);

export function getRelationships(nodeId) {
  return edges.filter(([left, right]) => left === nodeId || right === nodeId).map((edge) => [...edge]);
}
