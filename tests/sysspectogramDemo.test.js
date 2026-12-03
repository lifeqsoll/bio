import test from "node:test";
import assert from "node:assert/strict";
import { createTelemetryScenario } from "../src/projects/sysspectogram/telemetry.js";

test("normal and anomaly telemetry fixtures are deterministic and bounded", () => {
  for (const kind of ["normal", "anomaly"]) {
    const first = createTelemetryScenario(kind, 23);
    const second = createTelemetryScenario(kind, 23);
    assert.deepEqual(first, second);
    assert.equal(first.cpu.length, 60);
    assert.equal(first.ram.length, 60);
    assert.equal(first.network.length, 60);
    assert.ok(first.cpu.every(({ value }) => value >= 0 && value <= 100));
    assert.ok(first.ram.every(({ value }) => value >= 0 && value <= 100));
    assert.ok(first.network.every(({ value }) => value >= 0 && value <= 100));
  }
  assert.ok(Math.max(...createTelemetryScenario("anomaly", 23).cpu.map(({ value }) => value)) > Math.max(...createTelemetryScenario("normal", 23).cpu.map(({ value }) => value)));
});

test("scenario labels, events, incidents, and model values disclose prepared synthetic data", () => {
  const normal = createTelemetryScenario("normal", 9);
  const anomaly = createTelemetryScenario("anomaly", 9);
  assert.match(normal.disclosure, /synthetic/i);
  assert.equal(normal.kind, "normal");
  assert.equal(anomaly.kind, "anomaly");
  assert.ok(anomaly.incidents.length > 0);
  assert.ok(normal.events.every((event, index, items) => index === 0 || items[index - 1].second <= event.second));
  assert.ok(anomaly.modelLayers.every((layer) => layer.source === "prepared-display-value"));
  assert.ok(anomaly.modelLayers.every((layer) => layer.inferenceRun === false));
  assert.equal(anomaly.riskScore.source, "synthetic-fixture");
});

test("invalid scenario kinds are rejected", () => {
  assert.throws(() => createTelemetryScenario("live"), /normal|anomaly/);
});
