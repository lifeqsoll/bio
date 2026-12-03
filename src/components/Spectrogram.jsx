import { useEffect, useRef } from "react";
import { getAnimationPolicy } from "../boot/bootState.js";
import { pointerBoost, sample } from "../field.js";

const PALETTE = {
  bg: "#061018",
  low: [8, 24, 44],
  mid: [28, 104, 196],
  high: [214, 232, 255],
};

function mix(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function colorAt(value) {
  const t = Math.max(0, Math.min(1, value));
  const rgb = t < 0.55 ? mix(PALETTE.low, PALETTE.mid, t / 0.55) : mix(PALETTE.mid, PALETTE.high, (t - 0.55) / 0.45);
  const alpha = 0.18 + t * 0.82;
  return `rgba(${rgb[0] | 0},${rgb[1] | 0},${rgb[2] | 0},${alpha.toFixed(3)})`;
}

export default function Spectrogram({ enabled = true }) {
  const canvasRef = useRef(null);
  const pointer = useRef({ x: 0.62, y: 0.38 });
  const trail = useRef([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d", { alpha: false });
    if (!canvas || !ctx || !enabled) return undefined;

    let frame = 0;
    let disposed = false;
    let reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    const paint = (time) => {
      if (disposed || document.visibilityState === "hidden") return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = window.innerWidth;
      const height = window.innerHeight;
      const pixelWidth = Math.floor(width * dpr);
      const pixelHeight = Math.floor(height * dpr);
      if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
        canvas.width = pixelWidth;
        canvas.height = pixelHeight;
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = PALETTE.bg;
      ctx.fillRect(0, 0, width, height);

      const cols = width < 720 ? 36 : 64;
      const rows = width < 720 ? 16 : 26;
      const gap = 3;
      const cellW = width / cols;
      const cellH = height / rows;
      const stamp = reducedMotion.matches ? 12000 : time;
      for (const point of trail.current) point.life *= 0.9;

      for (let row = 0; row < rows; row += 1) {
        for (let col = 0; col < cols; col += 1) {
          const nx = (col + 0.5) / cols;
          const ny = (row + 0.5) / rows;
          let { v } = sample(nx, ny, stamp, window.scrollY);
          if (!reducedMotion.matches) {
            v += pointerBoost(nx, ny, pointer.current.x, pointer.current.y);
            for (const point of trail.current) {
              v += pointerBoost(nx, ny, point.x, point.y) * point.life * 0.45;
            }
          }
          ctx.fillStyle = colorAt(v);
          ctx.fillRect(gap / 2 + col * cellW, gap / 2 + row * cellH, Math.max(1, cellW - gap), Math.max(1, cellH - gap));
        }
      }
      if (getAnimationPolicy({ visible: true, reducedMotion: reducedMotion.matches }) === "continuous") {
        frame = requestAnimationFrame(paint);
      }
    };

    const schedule = () => {
      cancelAnimationFrame(frame);
      if (document.visibilityState === "hidden") return;
      if (getAnimationPolicy({ visible: true, reducedMotion: reducedMotion.matches }) === "static") paint(12000);
      else frame = requestAnimationFrame(paint);
    };
    const onPointerMove = (event) => {
      if (reducedMotion.matches) return;
      const x = event.clientX / window.innerWidth;
      const y = event.clientY / window.innerHeight;
      pointer.current = { x, y };
      trail.current.push({ x, y, life: 1 });
      if (trail.current.length > 14) trail.current.shift();
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        cancelAnimationFrame(frame);
        return;
      }
      schedule();
    };

    document.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("resize", schedule, { passive: true });
    reducedMotion.addEventListener?.("change", schedule);
    schedule();

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      document.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("resize", schedule);
      reducedMotion.removeEventListener?.("change", schedule);
    };
  }, [enabled]);

  return <canvas ref={canvasRef} className={`spectrogram${enabled ? " is-ready" : ""}`} aria-hidden="true" />;
}
