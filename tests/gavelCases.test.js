import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { GAVEL_CASES, GAVEL_DISCLOSURE, GAVEL_LIMITATIONS } from "../src/projects/gavel/cases.js";

test("each prepared Gavel case references a local illustrative SVG", async () => {
  assert.equal(GAVEL_CASES.length, 3);
  for (const item of GAVEL_CASES) {
    const asset = new URL(item.sampleAsset);
    assert.equal(asset.protocol, "file:");
    assert.match(await readFile(asset, "utf8"), /<svg[\s>]/i);
    assert.equal(item.prepared, true);
    assert.ok(item.sampleName);
  }
});

test("prepared result layers include optional skip reasons and explicit provenance", () => {
  const layerIds = ["globalOpenClip", "anatomy", "artifact", "geometry", "physicsLight"];
  for (const item of GAVEL_CASES) {
    assert.match(item.summary.en, /prepared|illustrative/i);
    assert.match(item.summary.ru, /подготов|иллюстрац/i);
    assert.deepEqual(Object.keys(item.layers).sort(), [...layerIds].sort());
    for (const layer of Object.values(item.layers)) assert.equal(layer.source, "prepared-case-record");
    for (const layer of Object.values(item.layers).filter(({ status }) => status === "skipped")) assert.ok(layer.skipReason.en && layer.skipReason.ru);
  }
});

test("Fusion A constraints and non-verdict language are explicit", () => {
  assert.equal(GAVEL_CASES.every(({ fusionA }) => fusionA.softArtifactCanOverturnGlobalReal === false), true);
  assert.equal(GAVEL_CASES.every(({ fusionA }) => fusionA.lightingVotes === false), true);
  assert.equal(GAVEL_CASES.every(({ fusionA }) => fusionA.geometryVotesOnlyWithCriticalEvidence === true), true);
  assert.match(GAVEL_DISCLOSURE.en, /not an authenticity verdict/i);
  assert.match(GAVEL_DISCLOSURE.ru, /не.*вердикт.*подлинност/i);
  assert.match(GAVEL_LIMITATIONS.en, /not run in the browser/i);
});
