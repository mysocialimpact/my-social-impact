"use client";

import { useRef, useState } from "react";
import { useStage } from "./studio";
import s from "./purpose.module.css";

export const aims = [
  "Whose lives do we want to change?",
  "What will we do differently?",
  "How will we know what changed?",
  "Where should we put more effort?",
];
const verbs = ["Define.", "Make.", "Measure.", "Make greater impact."];
const wrap = (n: number) => ((n % 4) + 4) % 4;
const tau = Math.PI * 2;

// A two-sided print for a continuous ribbon. The reverse is printed upside
// down so its type stays upright when a fold exposes the back of the sheet.
function print(reverse: boolean) {
  const strip = document.createElement("canvas");
  strip.width = 5000;
  strip.height = 160;
  const pen = strip.getContext("2d")!;
  if (reverse) {
    pen.translate(0, 160);
    pen.scale(1, -1);
  }
  pen.fillStyle = reverse ? "#fffdf5" : "#101010";
  pen.fillRect(0, 0, 5000, 160);
  pen.fillStyle = reverse ? "#0c0c0c" : "#fff";
  pen.font = '800 139px "DM Sans",sans-serif';
  pen.letterSpacing = "-9px";
  let x = 24;
  for (const verb of verbs) {
    pen.fillText(verb.toUpperCase(), x, 129);
    x += pen.measureText(verb.toUpperCase()).width + 36;
  }
  // Crop to the final full stop, regardless of fallback font metrics.
  const ink = document.createElement("canvas");
  ink.width = Math.min(strip.width, Math.round(x));
  ink.height = strip.height;
  ink.getContext("2d")!.drawImage(strip, 0, 0);
  return ink;
}

// Project both edges of a strip twisted about its path. Its centre of mass
// follows a closed loop. The visitor controls the phase of the twist.
function knot(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  angle: number,
  ink: HTMLCanvasElement[],
) {
  const { sin, cos } = Math;
  const count = 520;
  angle += 5.25;
  const phase = angle * 0.5;
  const scale = Math.min(w, h) * 0.332;
  function point(a: number, side: number) {
    const bend = a + phase - 0.7;
    const r = 0.94 + 0.055 * cos(a * 3 + angle * 0.5);
    const k = 0.79 * cos(3 * a + angle * 0.5);
    const dr = 0.36 * side * cos(bend),
      dz = (0.36 * side * sin(bend)) / Math.hypot(k, 1);
    const x = (r + dr) * cos(a) + k * dz * sin(a);
    const y = (r + dr) * sin(a) - k * dz * cos(a);
    const z = 0.26 * sin(3 * a + angle * 0.5) + dz;
    const py = y * 0.78 - z * 0.6258,
      pz = y * 0.6258 + z * 0.78;
    const size = (scale * 4.6) / (4.6 - pz);
    return {
      x: w * 0.5 + (x * 0.866 + py * 0.5) * size,
      y: h * 0.5 + (py * 0.866 - x * 0.5) * size,
      z: pz,
    };
  }
  const faces = Array.from({ length: count }, (_, i) => {
    const a = (i / count) * tau;
    const u = point(a, 1),
      v = point(a, -1);
    return { u, v, i, z: u.z + v.z };
  });
  const sorted = faces.slice().sort((a, b) => a.z - b.z);
  for (const { u, v, i } of sorted) {
    const next = faces[(i + 1) % count];
    const du = next.u,
      dv = next.v;
    const dx = (du.x - u.x + dv.x - v.x) / 2;
    const dy = (du.y - u.y + dv.y - v.y) / 2;
    const vx = v.x - u.x,
      vy = v.y - u.y;
    const back = dx * vy - dy * vx < 0;
    const texture = ink[back ? 1 : 0];
    const length = texture.width / count;
    const offset =
      ((i / count + (angle / tau) * 0.47 + 10000) % 1) * texture.width;
    const overlap = 1 + 1.8 / Math.max(0.25, Math.hypot(dx, dy));
    ctx.save();
    ctx.transform(dx * overlap, dy * overlap, vx, vy, u.x, u.y);
    ctx.drawImage(
      texture,
      Math.min(offset, texture.width - length),
      0,
      length,
      texture.height,
      0,
      0,
      1,
      1,
    );
    ctx.restore();
  }
}

export function Purpose({
  stage,
  choose,
}: {
  stage: number;
  choose: (i: number) => void;
}) {
  const drag = useRef<number | null>(null);
  const moved = useRef(false);
  const [offset, setOffset] = useState(0);
  const preview = wrap(stage + Math.round(offset));
  const turn = useRef(stage);
  const textures = useRef<HTMLCanvasElement[]>([]);
  const { ref } = useStage((ctx, w, h, t, dt, still) => {
    if (!textures.current.length)
      textures.current = [print(false), print(true)];
    const diff = wrap(stage + offset - turn.current + 2) - 2;
    turn.current +=
      diff * (still || drag.current !== null ? 1 : 1 - Math.exp(-8 * dt));
    knot(
      ctx,
      w,
      h,
      (turn.current * tau) / 4 + (still ? 0 : 0.33 * (1 - Math.exp(-t * 1.9))),
      textures.current,
    );
  });
  return (
    <section id="purpose" className={s.purpose} aria-labelledby="our-purpose">
      <div className={s.stage}>
        <h2 id="our-purpose">Our purpose</h2>
        <div
          className={s.type}
          role="group"
          aria-label="Choose a focus for your dashboard"
        >
          {verbs.map((verb, i) => (
            <button
              key={verb}
              onClick={() => choose(i)}
              aria-pressed={stage === i}
              data-active={i === preview}
            >
              <span>{verb}</span>
            </button>
          ))}
        </div>
        <button
          className={s.art}
          aria-label="Drag to explore. Change purpose."
          onPointerDown={(e) => {
            if (!e.isPrimary || e.button !== 0) return;
            drag.current = e.clientX;
            moved.current = false;
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (!e.isPrimary || drag.current === null) return;
            const delta = e.clientX - drag.current;
            if (Math.abs(delta) > 6) moved.current = true;
            if (moved.current)
              setOffset((-delta * 3) / e.currentTarget.clientWidth);
          }}
          onPointerUp={() => {
            if (drag.current !== null && moved.current) choose(preview);
            drag.current = null;
            setOffset(0);
          }}
          onLostPointerCapture={() => {
            drag.current = null;
            setOffset(0);
          }}
          onClick={(e) => {
            if (!e.detail || !moved.current) choose(wrap(stage + 1));
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
              e.preventDefault();
              choose(wrap(stage + (e.key === "ArrowRight" ? 1 : -1)));
            }
          }}
        >
          <canvas ref={ref} aria-hidden="true" />
          <span>
            <svg
              viewBox="0 0 30 16"
              width="29"
              height="16"
              stroke="currentColor"
              strokeWidth="1.6"
              fill="none"
              aria-hidden="true"
            >
              <path d="M1 8h28M8 1 1 8l7 7m14-14 7 7-7 7" />
            </svg>
            Drag to explore
          </span>
        </button>
        <div className={s.output} aria-live="polite">
          <div>Dashboard focus</div>
          <p key={preview}>{aims[preview]}</p>
        </div>
      </div>
    </section>
  );
}
