"use client";
import { useRef, useState } from "react";
import { useStage } from "./studio";
import f from "./feature.module.css";
import s from "./remit.module.css";

export const roles = [
  {
    name: "Prepare",
    goal: "Organise the evidence",
    human: "Choose what matters.",
    work: "Bring scattered knowledge together. Trace each finding to a source and flag what’s missing.",
  },
  {
    name: "Question",
    goal: "Challenge the picture",
    human: "Weigh the trade-offs.",
    work: "Compare the evidence with your priorities. Look for contradictions and prepare questions for the room.",
  },
  {
    name: "Follow through",
    goal: "Keep decisions moving",
    human: "Decide what changes.",
    work: "After you agree an action, track it, check for new evidence and bring it back to your next meeting.",
  },
];
const fragments = [
  "Notes",
  "Priorities",
  "Decisions",
  "Interviews",
  "Drafts",
  "Strategy",
  "Evidence",
  "Follow-up",
  "Reflections",
  "Budgets",
  "Outcomes",
  "Measures",
  "Gaps",
  "Ideas",
  "Questions",
];
export function Remit({
  role,
  choose,
  expert,
  support,
}: {
  role: number;
  choose: (i: number) => void;
  expert: boolean;
  support: () => void;
}) {
  const [manual, move] = useState<number | null>(null);
  const blade = manual ?? [0.21, 0.5, 0.79][role];
  const a = useRef({ phase: 1, shift: 0.5 });
  const { ref } = useStage((ctx, w, h, t, dt, still) => {
    const { current } = a;
    const k = still ? 1 : 1 - Math.exp(-dt * 9);
    current.phase += (role - current.phase) * k;
    current.shift += (blade - current.shift) * k;
    const phase = current.phase;
    const mid = w * blade;
    const amp = h * 0.41;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, mid, h);
    ctx.clip();
    // The strands emerge from one side of the movable boundary.
    ctx.globalCompositeOperation = "lighter";
    const strands = w < 700 ? 66 : 118;
    for (let i = 0; i < strands; i++) {
      const v = i / strands;
      ctx.strokeStyle =
        i % 12 ? "rgba(249,55,12,.58)" : "rgba(255,226,180,.75)";
      ctx.lineWidth = 0.65 + v * 0.34;
      ctx.beginPath();
      for (let j = 0; j <= 198; j++) {
        const x = (mid * j) / 198;
        const u = x / Math.max(mid, 1);
        const q = t * 0.59 + u * 5.7 + v * 4.1 + phase * 1.4;
        const y =
          h / 2 +
          amp *
            ((0.4 + 0.23 * phase) *
              Math.cos(q + Math.sin(v * 2.7)) *
              Math.cos(1.5 * u + v * 1.1 + phase) +
              0.3 * Math.sin(u * 10.2 + v * 4.1 - t * 0.54) +
              0.16 * Math.sin(v * 6.28 + t)) *
            Math.pow(1 - u, 0.34);
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.restore();
    ctx.save();
    ctx.beginPath();
    ctx.rect(mid, 0, w - mid, h);
    ctx.clip();
    ctx.textBaseline = "middle";
    const qty = w < 700 ? 6 : 10;
    for (let j = 0; j < qty; j++) {
      const offset = j % 2 ? 0.33 : 0;
      const y = ((j + 0.5) * h) / qty;
      const font = Math.min(42, (h / qty) * 0.76);
      ctx.font = "700 " + font + 'px "DM Sans",sans-serif';
      let x = w + ((j * 47) % 150);
      for (let i = 0; i < 12; i++) {
        const label = fragments[(i * 7 + j * 4) % fragments.length];
        const distance = ctx.measureText(label).width;
        x -= distance + font * 0.4;
        const fraction = Math.max(0, (x - mid) / (w - mid));
        const da = y - h / 2;
        ctx.save();
        ctx.translate(
          x,
          h / 2 +
            da * Math.pow(fraction, 0.37) +
            Math.sin(i + j + t) * 0.025 * h,
        );
        ctx.rotate(0.08 * Math.cos(i * 2 + j + t * 0.7) + (da / h) * 0.51);
        ctx.fillStyle =
          "rgba(235,235,235," +
          (0.22 +
            offset +
            0.25 * Math.pow(Math.sin(j * 3.2 + i + t * 0.8), 2)) +
          ")";
        ctx.fillText(label, 0, 0);
        ctx.restore();
        if (x < mid) break;
      }
    }
    ctx.restore();
  });
  function set(x: number) {
    const m = Math.max(0.12, Math.min(0.88, x));
    move(m);
    choose(m < 0.36 ? 0 : m < 0.64 ? 1 : 2);
  }
  function drag(e: React.PointerEvent<HTMLDivElement>) {
    const b = e.currentTarget.getBoundingClientRect();
    set((e.clientX - b.x) / b.width);
  }
  return (
    <section className={s.remit} id="brief">
      <div className={f.wrap}>
        <div className={s.title}>
          <h2>
            THREE KINDS OF
            <br />
            INTELLIGENCE<span>.</span>
          </h2>
          <p>
            Your team knows the organisation. We help you design and adopt AI
            that extends their expertise. Drag the line to explore what AI
            changes.
          </p>
        </div>
      </div>
      <div
        className={s.field}
        onPointerDown={(e) => {
          if (e.button !== 0 || !e.isPrimary) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          drag(e);
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) drag(e);
        }}
        onLostPointerCapture={() => move(null)}
      >
        <canvas aria-hidden="true" ref={ref} />
        <button
          role="slider"
          aria-label="Scope of AI role"
          aria-valuemin={1}
          aria-valuemax={3}
          aria-valuenow={role + 1}
          aria-valuetext={roles[role].name}
          style={{
            left: blade * 100 + "%",
            transition:
              manual === null ? "left .42s cubic-bezier(.24,.8,.42,1)" : "none",
          }}
          className={s.blade}
          onKeyDown={(e) => {
            if (
              [
                "ArrowLeft",
                "ArrowDown",
                "ArrowRight",
                "ArrowUp",
                "Home",
                "End",
              ].includes(e.key)
            ) {
              e.preventDefault();
              choose(
                e.key === "Home"
                  ? 0
                  : e.key === "End"
                    ? 2
                    : Math.max(
                        0,
                        Math.min(
                          2,
                          role +
                            (["ArrowLeft", "ArrowDown"].includes(e.key)
                              ? -1
                              : 1),
                        ),
                      ),
              );
            }
          }}
        >
          <svg
            width="37"
            height="25"
            viewBox="0 0 37 25"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path d="M11 4 3 12l8 8m15-16 8 8-8 8M3 12h31" />
          </svg>
        </button>
      </div>
      <div className={f.wrap}>
        <div className={s.labels}>
          {roles.map((v, i) => (
            <button key={i} onClick={() => choose(i)} aria-pressed={role === i}>
              <span>0{i + 1}</span> {v.name}
            </button>
          ))}
        </div>
        <div className={s.response} aria-live="polite" key={role}>
          <div>
            <strong>AI capability</strong>
            <p>{roles[role].work}</p>
          </div>
          <div>
            <strong>Your people</strong>
            <h3>{roles[role].human}</h3>
            <p>Bring experience and judgement.</p>
          </div>
          <div>
            <strong>Our expertise</strong>
            <p>Social impact and AI consultancy, from design to adoption.</p>
            <button role="switch" aria-checked={expert} onClick={support}>
              <i /> Ongoing support
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
