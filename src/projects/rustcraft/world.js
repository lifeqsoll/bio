export const RUSTCRAFT_DEMO_COPY = Object.freeze({
  en: "CONCEPT ILLUSTRATION / This browser scene is not a PSP build and not a Minecraft world.",
  ru: "ИЛЛЮСТРАЦИЯ КОНЦЕПЦИИ / Эта сцена в браузере не является сборкой для PSP и не является миром Minecraft.",
});

function clamp(value, minimum, maximum) {
  return Math.max(minimum, Math.min(maximum, value));
}

function finiteOr(value, fallback) {
  return Number.isFinite(Number(value)) ? Number(value) : fallback;
}

function hashBlock(seed, x, z) {
  let value = (seed ^ Math.imul(x + 0x1_0000, 0x45d9f3b) ^ Math.imul(z - 0x1_0000, 0x119de1f3)) >>> 0;
  value = Math.imul(value ^ (value >>> 16), 0x45d9f3b) >>> 0;
  value = Math.imul(value ^ (value >>> 16), 0x45d9f3b) >>> 0;
  return (value ^ (value >>> 16)) >>> 0;
}

export function createConceptWorld(seed = 17, region = {}) {
  const chunkX = Math.trunc(finiteOr(region.chunkX, 0));
  const chunkZ = Math.trunc(finiteOr(region.chunkZ, 0));
  const columns = clamp(Math.trunc(finiteOr(region.columns, 4)), 1, 6);
  const rows = clamp(Math.trunc(finiteOr(region.rows, 4)), 1, 6);
  const chunkSize = clamp(Math.trunc(finiteOr(region.chunkSize, 6)), 2, 12);
  const normalizedSeed = (Math.trunc(finiteOr(seed, 17)) >>> 0) || 1;
  const chunks = [];
  const blocks = [];

  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const cx = chunkX + column;
      const cz = chunkZ + row;
      const startX = cx * chunkSize;
      const startZ = cz * chunkSize;
      const chunk = { id: `chunk-${cx}-${cz}`, chunkX: cx, chunkZ: cz, startX, startZ, size: chunkSize };
      chunks.push(chunk);

      for (let dz = 0; dz < chunkSize; dz += 1) {
        for (let dx = 0; dx < chunkSize; dx += 1) {
          const x = startX + dx;
          const z = startZ + dz;
          const hash = hashBlock(normalizedSeed, x, z);
          const height = 1 + (hash % 3);
          const material = height === 1 && hash % 7 === 0 ? "water" : height === 3 && hash % 4 === 0 ? "stone" : hash % 5 === 0 ? "soil" : "moss";
          blocks.push({ x, z, height, material, chunkId: chunk.id });
        }
      }
    }
  }

  return {
    kind: "concept-illustration",
    label: "DETERMINISTIC BROWSER CONCEPT · NOT PROJECT RUNTIME",
    seed: normalizedSeed,
    region: { chunkX, chunkZ, columns, rows, chunkSize },
    chunks,
    blocks,
  };
}

export function updateCamera(camera = {}, input = {}, bounds = {}) {
  const minX = finiteOr(bounds.minX, -180);
  const maxX = finiteOr(bounds.maxX, 180);
  const minY = finiteOr(bounds.minY, -140);
  const maxY = finiteOr(bounds.maxY, 140);
  const minZoom = finiteOr(bounds.minZoom, 0.65);
  const maxZoom = finiteOr(bounds.maxZoom, 2.1);
  return {
    x: clamp(finiteOr(camera.x, 0) + finiteOr(input.dx, 0), minX, maxX),
    y: clamp(finiteOr(camera.y, 0) + finiteOr(input.dy, 0), minY, maxY),
    zoom: clamp(finiteOr(camera.zoom, 1) + finiteOr(input.zoom, 0), minZoom, maxZoom),
  };
}
