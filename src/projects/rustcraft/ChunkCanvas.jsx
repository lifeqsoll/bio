import { useCallback, useEffect, useRef } from "react";

const MATERIAL_COLOR = { moss: "#7e9b83", soil: "#a1876c", stone: "#89999a", water: "#83aeba" };

function polygon(ctx, points, fill, stroke = "#506b73") {
  ctx.beginPath();
  points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 0.65;
  ctx.stroke();
}

export default function ChunkCanvas({ world, camera, onCameraChange, lang }) {
  const canvasRef = useRef(null);
  const drag = useRef(null);
  const ru = lang === "ru";

  const pan = useCallback((event, dx, dy) => {
    if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") { event.preventDefault(); onCameraChange({ dx: 20, dy: 0 }); }
    if (event.key === "ArrowRight" || event.key.toLowerCase() === "d") { event.preventDefault(); onCameraChange({ dx: -20, dy: 0 }); }
    if (event.key === "ArrowUp" || event.key.toLowerCase() === "w") { event.preventDefault(); onCameraChange({ dx: 0, dy: 16 }); }
    if (event.key === "ArrowDown" || event.key.toLowerCase() === "s") { event.preventDefault(); onCameraChange({ dx: 0, dy: -16 }); }
    if (event.key === "+" || event.key === "=") { event.preventDefault(); onCameraChange({ zoom: 0.1 }); }
    if (event.key === "-") { event.preventDefault(); onCameraChange({ zoom: -0.1 }); }
  }, [onCameraChange]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    const container = canvas?.parentElement;
    if (!canvas || !ctx || !container) return undefined;
    let frame = 0;
    const render = () => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height || document.visibilityState === "hidden") return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.floor(rect.width * dpr);
      const height = Math.floor(rect.height * dpr);
      if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "#dbe6e6";
      ctx.fillRect(0, 0, rect.width, rect.height);

      const fitScale = Math.max(0.62, Math.min(1, rect.width / 520));
      const renderZoom = camera.zoom * fitScale;
      const tileW = 18 * renderZoom;
      const tileH = 9 * renderZoom;
      const stepH = 7 * renderZoom;
      const { chunkSize } = world.region;
      const midX = world.region.chunkX * chunkSize + (world.region.columns * chunkSize) / 2;
      const midZ = world.region.chunkZ * chunkSize + (world.region.rows * chunkSize) / 2;
      const project = (x, z, elevation = 0) => [rect.width / 2 + camera.x + ((x - z) - (midX - midZ)) * tileW / 2, rect.height / 2 + camera.y + ((x + z) - (midX + midZ)) * tileH / 2 - elevation * stepH];

      const blocks = world.blocks.slice().sort((a, b) => (a.x + a.z) - (b.x + b.z) || a.x - b.x);
      for (const block of blocks) {
        const [x, y] = project(block.x + 0.5, block.z + 0.5, block.height);
        const halfW = tileW / 2;
        const halfH = tileH / 2;
        const bottomY = y + block.height * stepH;
        const top = [[x, y - halfH], [x + halfW, y], [x, y + halfH], [x - halfW, y]];
        const base = MATERIAL_COLOR[block.material];
        polygon(ctx, [[x, y + halfH], [x + halfW, y], [x + halfW, y + block.height * stepH], [x, bottomY + halfH]], block.material === "water" ? "#789ca8" : "#667d79", "#5d7376");
        polygon(ctx, [[x + halfW, y], [x, y + halfH], [x, bottomY + halfH], [x + halfW, y + block.height * stepH]], block.material === "water" ? "#72939d" : "#728777", "#5d7376");
        polygon(ctx, top, base, "#506b73");
      }

      ctx.save();
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 1;
      ctx.strokeStyle = "rgba(42, 74, 84, .72)";
      for (const chunk of world.chunks) {
        const corners = [project(chunk.startX, chunk.startZ, 0), project(chunk.startX + chunk.size, chunk.startZ, 0), project(chunk.startX + chunk.size, chunk.startZ + chunk.size, 0), project(chunk.startX, chunk.startZ + chunk.size, 0)];
        ctx.beginPath();
        corners.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
        ctx.closePath();
        ctx.stroke();
      }
      ctx.restore();
      ctx.fillStyle = "rgba(247, 250, 249, .84)";
      ctx.fillRect(8, 8, Math.min(rect.width - 16, 260), 22);
      ctx.fillStyle = "#5c737a";
      ctx.font = "8px monospace";
      ctx.fillText(`${ru ? "КОНЦЕПТ · ЧАНКИ" : "CONCEPT · CHUNKS"} ${world.chunks.length} / SEED ${world.seed} / ZOOM ${camera.zoom.toFixed(1)}×`, 14, 22);
    };
    const schedule = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(render); };
    const observer = new ResizeObserver(schedule);
    observer.observe(container);
    const onVisibility = () => document.visibilityState === "visible" && schedule();
    document.addEventListener("visibilitychange", onVisibility);
    schedule();
    return () => { cancelAnimationFrame(frame); observer.disconnect(); document.removeEventListener("visibilitychange", onVisibility); };
  }, [world, camera, ru]);

  const onPointerDown = (event) => { event.currentTarget.setPointerCapture(event.pointerId); drag.current = { x: event.clientX, y: event.clientY }; };
  const onPointerMove = (event) => {
    if (!drag.current) return;
    const dx = event.clientX - drag.current.x;
    const dy = event.clientY - drag.current.y;
    drag.current = { x: event.clientX, y: event.clientY };
    onCameraChange({ dx, dy });
  };
  const onPointerEnd = () => { drag.current = null; };

  return <canvas ref={canvasRef} className="rustcraft-canvas" tabIndex={0} role="img" aria-label={ru ? "Иллюстрация чанков. Стрелки или WASD перемещают камеру, плюс и минус меняют масштаб; можно перетаскивать сцену." : "Chunk concept illustration. Arrow keys or WASD move the camera, plus and minus zoom; drag the scene to pan."} onKeyDown={pan} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerEnd} onPointerCancel={onPointerEnd} />;
}
