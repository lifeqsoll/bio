import test from "node:test";
import assert from "node:assert/strict";
import { createConceptWorld, RUSTCRAFT_DEMO_COPY, updateCamera } from "../src/projects/rustcraft/world.js";

test("concept world is deterministic by seed and region", () => {
  const region = { chunkX: -1, chunkZ: 2, columns: 3, rows: 2, chunkSize: 6 };
  assert.deepEqual(createConceptWorld(41, region), createConceptWorld(41, region));
  assert.notDeepEqual(createConceptWorld(41, region).blocks, createConceptWorld(42, region).blocks);
});

test("chunk boundaries and generated concept blocks stay within the requested region", () => {
  const world = createConceptWorld(9, { chunkX: 1, chunkZ: -2, columns: 2, rows: 3, chunkSize: 4 });
  assert.equal(world.chunks.length, 6);
  assert.ok(world.chunks.every(({ startX, startZ, size }) => size === 4 && Number.isInteger(startX) && Number.isInteger(startZ)));
  assert.ok(world.blocks.every(({ x, z, height, material }) => x >= 4 && x < 12 && z >= -8 && z < 4 && height >= 1 && height <= 3 && ["moss", "stone", "soil", "water"].includes(material)));
});

test("camera pan and zoom respond to input while respecting bounds", () => {
  const camera = { x: 0, y: 0, zoom: 1 };
  const bounds = { minX: -50, maxX: 50, minY: -40, maxY: 40, minZoom: 0.7, maxZoom: 1.8 };
  assert.deepEqual(updateCamera(camera, { dx: 12, dy: -7, zoom: 0.2 }, bounds), { x: 12, y: -7, zoom: 1.2 });
  assert.deepEqual(updateCamera(camera, { dx: 500, dy: -500, zoom: 5 }, bounds), { x: 50, y: -40, zoom: 1.8 });
  assert.deepEqual(updateCamera(camera, { dx: -500, dy: 500, zoom: -5 }, bounds), { x: -50, y: 40, zoom: 0.7 });
});

test("concept copy distinguishes the illustration from a PSP build and Minecraft world", () => {
  assert.match(RUSTCRAFT_DEMO_COPY.en, /not a PSP build/i);
  assert.match(RUSTCRAFT_DEMO_COPY.en, /not a PSP build or Minecraft world/i);
  assert.match(RUSTCRAFT_DEMO_COPY.ru, /не.*сборк.*PSP/i);
  assert.match(RUSTCRAFT_DEMO_COPY.ru, /не.*мир.*Minecraft/i);
});
