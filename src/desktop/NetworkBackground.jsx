import { useEffect, useState } from "react";

const nodes = [
  [0.02, 0.59], [0.09, 0.55], [0.16, 0.62], [0.22, 0.49], [0.29, 0.57], [0.36, 0.47],
  [0.44, 0.59], [0.52, 0.49], [0.6, 0.57], [0.68, 0.45], [0.75, 0.55], [0.83, 0.46],
  [0.91, 0.56], [0.98, 0.5], [0.05, 0.72], [0.15, 0.69], [0.27, 0.71], [0.38, 0.68],
  [0.5, 0.72], [0.62, 0.68], [0.74, 0.73], [0.86, 0.68], [0.96, 0.72],
];

const edges = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 11], [11, 12], [12, 13], [0, 14], [1, 15], [2, 15], [2, 16], [4, 16], [4, 17], [6, 17], [6, 18], [8, 18], [8, 19], [10, 19], [10, 20], [12, 20], [12, 21], [13, 22], [14, 15], [15, 16], [16, 17], [17, 18], [18, 19], [19, 20], [20, 21], [21, 22], [3, 15], [5, 17], [7, 19], [9, 20], [11, 21]];

export default function NetworkBackground() {
  const [pointer, setPointer] = useState({ x: 0.5, y: 0.5 });
  useEffect(() => {
    let frame = 0;
    const onMove = (event) => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        setPointer({ x: event.clientX / window.innerWidth, y: event.clientY / window.innerHeight });
        frame = 0;
      });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <svg className="network-background" viewBox="0 0 1440 900" preserveAspectRatio="none" aria-hidden="true" style={{ "--pointer-x": `${pointer.x * 100}%`, "--pointer-y": `${pointer.y * 100}%` }}>
      <g className="network-lines">{edges.map(([a, b], index) => <line key={index} x1={`${nodes[a][0] * 1440}`} y1={`${nodes[a][1] * 900}`} x2={`${nodes[b][0] * 1440}`} y2={`${nodes[b][1] * 900}`} />)}</g>
      <g className="network-nodes">{nodes.map(([x, y], index) => <circle key={index} cx={x * 1440} cy={y * 900} r={index % 4 === 0 ? 2.1 : 1.4} />)}</g>
      <circle className="network-cursor" cx={pointer.x * 1440} cy={pointer.y * 900} r="110" />
    </svg>
  );
}
