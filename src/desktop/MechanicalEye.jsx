import { useEffect, useRef } from "react";

const tickAngles = Array.from({ length: 72 }, (_, index) => index * 5);

export default function MechanicalEye({ reducedMotion = false, lifecycle = "DESKTOP" }) {
  const rootRef = useRef(null);
  const pupilRef = useRef(null);
  const isStandalone = ["SCREENSAVER", "LOCKED", "SHUTDOWN"].includes(lifecycle);

  useEffect(() => {
    const root = rootRef.current;
    const pupil = pupilRef.current;
    if (!root || !pupil) return undefined;
    let frame = 0;
    let nextWaypoint = 0;
    let nextX = 0;
    let nextY = 0;
    let autoX = 0;
    let autoY = 0;
    let gazeX = 0;
    let gazeY = 0;
    let targetGazeX = 0;
    let targetGazeY = 0;
    let pointerAt = 0;
    let lastPaint = 0;
    const reduced = reducedMotion || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const chooseWaypoint = (now) => {
      if (!isStandalone || reduced || now < nextWaypoint) return;
      const rect = root.getBoundingClientRect();
      const marginX = rect.width / 2 + 24;
      const marginY = rect.height / 2 + 34;
      nextX = (Math.random() * 2 - 1) * Math.max(0, (window.innerWidth - marginX * 2) / 2);
      nextY = (Math.random() * 2 - 1) * Math.max(0, (window.innerHeight - marginY * 2) / 2);
      nextWaypoint = now + 3600 + Math.random() * 4900;
    };
    const onPointerMove = (event) => {
      const rect = root.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      targetGazeX = Math.max(-1, Math.min(1, (event.clientX - centerX) / Math.max(1, rect.width * 0.46)));
      targetGazeY = Math.max(-1, Math.min(1, (event.clientY - centerY) / Math.max(1, rect.height * 0.46)));
      pointerAt = performance.now();
      if (!frame) frame = window.requestAnimationFrame(render);
    };
    const onVisibility = () => {
      if (document.hidden && frame) { window.cancelAnimationFrame(frame); frame = 0; }
      else if (!document.hidden && isStandalone && !frame) frame = window.requestAnimationFrame(render);
    };
    function render(now) {
      frame = 0;
      if (document.hidden) return;
      const dt = Math.min(48, now - (lastPaint || now));
      lastPaint = now;
      chooseWaypoint(now);
      const ease = 1 - Math.pow(0.94, dt / 16.7);
      autoX += (nextX - autoX) * ease;
      autoY += (nextY - autoY) * ease;
      if (now - pointerAt > 6500) {
        targetGazeX = isStandalone && !reduced ? Math.max(-.6, Math.min(.6, autoX / Math.max(1, window.innerWidth * .42))) : 0;
        targetGazeY = isStandalone && !reduced ? Math.max(-.5, Math.min(.5, autoY / Math.max(1, window.innerHeight * .42))) : 0;
      }
      gazeX += (targetGazeX - gazeX) * ease;
      gazeY += (targetGazeY - gazeY) * ease;
      root.style.setProperty("--auto-x", `${autoX.toFixed(2)}px`);
      root.style.setProperty("--auto-y", `${autoY.toFixed(2)}px`);
      pupil.setAttribute("transform", `translate(${(gazeX * 5).toFixed(2)} ${(gazeY * 5).toFixed(2)})`);
      if ((isStandalone && !reduced) || Math.abs(targetGazeX - gazeX) > .01 || Math.abs(targetGazeY - gazeY) > .01) frame = window.requestAnimationFrame(render);
    }
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    if (isStandalone && !reduced) frame = window.requestAnimationFrame(render);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("visibilitychange", onVisibility);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [isStandalone, reducedMotion]);

  return (
    <div ref={rootRef} className={`mechanical-eye${reducedMotion ? " is-static" : ""}${isStandalone ? " is-standalone" : ""}${lifecycle === "SHUTDOWN" ? " is-shutting-down" : ""}`} aria-hidden="true">
      <svg viewBox="0 0 420 420" role="presentation">
        <circle className="eye-guide" cx="210" cy="210" r="201" />
        <g className="eye-rotor eye-rotor-slow"><circle className="eye-dash-ring" cx="210" cy="210" r="182" />{tickAngles.map((angle) => <line key={angle} className={angle % 15 === 0 ? "eye-major-tick" : "eye-tick"} x1="210" y1="19" x2="210" y2={angle % 15 === 0 ? "35" : "27"} transform={`rotate(${angle} 210 210)`} />)}</g>
        <circle className="eye-orbit" cx="210" cy="210" r="157" />
        <g className="eye-rotor eye-rotor-fast"><circle className="eye-segment-ring" cx="210" cy="210" r="144" /><circle className="eye-segment-ring eye-segment-inner" cx="210" cy="210" r="119" /></g>
        <path className="eye-arm" d="M111 124 C75 142 63 165 64 194 C65 222 77 246 110 263" />
        <path className="eye-arm" d="M309 124 C345 142 357 165 356 194 C355 222 343 246 310 263" />
        <path className="eye-lower-arm" d="M173 278 C174 324 181 343 210 357 C239 343 246 324 247 278" />
        <circle className="eye-iris-track" cx="210" cy="210" r="99" />
        <circle className="eye-iris-track eye-iris-inner" cx="210" cy="210" r="78" />
        <g ref={pupilRef} className="eye-pupil"><circle className="eye-pupil-outer" cx="210" cy="210" r="59" /><circle className="eye-pupil-mid" cx="210" cy="210" r="44" /><circle className="eye-pupil-core" cx="210" cy="210" r="31" /></g>
        <circle className="eye-fastener" cx="210" cy="55" r="5" /><circle className="eye-fastener" cx="74" cy="290" r="5" /><circle className="eye-fastener" cx="346" cy="290" r="5" />
      </svg>
    </div>
  );
}
