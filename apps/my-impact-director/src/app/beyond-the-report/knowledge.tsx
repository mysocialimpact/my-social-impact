"use client";
import { useRef, useState } from "react";
import { useStage } from "./studio";
import s from "./knowledge.module.css";
import { kpis } from "./indicators";
import { roles } from "./remit";
import { Arrow } from "./contents";
import f from "./feature.module.css";

export const sources = [
  {
    name: "Your strategy",
    tag: "Purpose",
    text: "Start with the change you want to make. Use it to decide what deserves attention.",
    ability: "test progress against your priorities",
  },
  {
    name: "Your evidence",
    tag: "Evidence",
    text: "Agree which records AI can use. Check definitions and flag where the information falls short.",
    ability: "check the evidence behind a claim",
  },
  {
    name: "People’s voices",
    tag: "Voices",
    text: "Include what people tell you. Look for experiences that challenge the average.",
    ability: "bring dissenting voices into the room",
  },
  {
    name: "AI handover",
    tag: "Handover",
    text: "Already using AI? Bring a handover your team has checked, including decisions, definitions and open questions.",
    ability: "pick up questions from earlier work",
  },
];
export type InputProps = { inputs: boolean[]; toggle: (i: number) => void };
const tau = Math.PI * 2;
function position(i: number, compact: boolean) {
  return {
    x: i % 2 === 0 ? (compact ? 0.235 : 0.14) : compact ? 0.765 : 0.86,
    y: i < 2 ? (compact ? 0.077 : 0.235) : compact ? 0.923 : 0.765,
  };
}

export function Knowledge({
  inputs,
  toggle,
  aim,
  role,
  focus,
  setFocus,
}: InputProps & {
  aim: string;
  role: number;
  focus: number;
  setFocus: (i: number) => void;
}) {
  const [selected, select] = useState(3);
  const [over, setOver] = useState(false);
  const drag = useRef<{
    x: number;
    y: number;
    i: number;
    moved: boolean;
  } | null>(null);
  const now = useRef({ mix: inputs.map(Number), theta: 0, aim: 0 });
  const { ref, render } = useStage((ctx, w, h, t, dt, still) => {
    const compact = window.innerWidth <= 834,
      size = compact
        ? Math.min(w * 0.385, h * 0.286)
        : Math.min(w * 0.217, h * 0.39);
    const a = now.current,
      ease = still ? 1 : 1 - Math.exp(-dt * 9);
    a.theta += (a.aim - a.theta) * ease;
    const turn = a.theta + t * 0.14;
    const centre = { x: w / 2, y: h / 2 };
    for (let i = 0; i < 4; i++) {
      a.mix[i] += (+inputs[i] - a.mix[i]) * ease;
      const spot = position(i, compact),
        move =
          drag.current?.i === i && drag.current.moved ? drag.current : null;
      const x = spot.x * w,
        y = spot.y * h;
      const X = move ? move.x : w / 2,
        Y = move ? move.y : h / 2;
      const r = a.mix[i],
        mx = x + (X - x) * 0.69,
        my = y + (Y - y) * 0.12;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(mx, my, X, Y);
      ctx.lineWidth = move ? 2 : 1.25;
      ctx.strokeStyle = move || r > 0.5 ? "#fc5121" : "#aaa9a4";
      ctx.setLineDash(r > 0.5 || move ? [] : [3, 6]);
      ctx.stroke();
      ctx.setLineDash([]);
      if (r > 0.1 && !still) {
        for (let j = 0; j < 14; j++) {
          const v = (j / 14 + t * 0.48) % 1,
            u = 1 - v;
          ctx.fillStyle = "#ff5220";
          ctx.beginPath();
          ctx.arc(
            x * u * u + 2 * u * v * mx + X * v * v,
            y * u * u + 2 * u * v * my + Y * v * v,
            1 + r * Math.sin(v * Math.PI) * 2,
            0,
            tau,
          );
          ctx.fill();
        }
      }
      if (move) {
        ctx.fillStyle = "#111";
        ctx.beginPath();
        ctx.arc(X, Y, 15, 0, tau);
        ctx.fill();
      }
    }
    ctx.save();
    ctx.translate(centre.x, centre.y);
    const [purpose, proof, people, ai] = a.mix;
    const amount = (purpose + proof + people + ai) / 4;
    const radius = size * (0.73 + 0.28 * amount + (over ? 0.07 : 0));
    ctx.strokeStyle = "#b5b4ad";
    ctx.lineWidth = 1;
    for (let k = 0; k < 96; k++) {
      const b = (k * tau) / 96;
      const extent = size * 1.21;
      ctx.beginPath();
      ctx.moveTo(extent * Math.cos(b), extent * Math.sin(b));
      ctx.lineTo(
        (extent - (k % 8 === 0 ? 10 : 3)) * Math.cos(b),
        (extent - (k % 8 === 0 ? 10 : 3)) * Math.sin(b),
      );
      ctx.stroke();
    }
    // Rotate a family of distorted sections around the same axis. Each source
    // controls a different harmonic, changing both the silhouette and its weave.
    const loops = compact ? 88 : 138;
    const mesh: { z: number; path: Path2D; colour: string; weight: number }[] =
      [];
    for (let j = 0; j < loops; j++) {
      const u = (j * tau) / loops,
        phi = u + turn;
      const path = new Path2D();
      const S = Math.sin(phi),
        C = Math.cos(phi);
      const R =
        0.67 +
        0.1 * Math.sin(u * 3 + turn) * purpose +
        0.09 * people * Math.cos(2 * u);
      const width =
        0.253 + 0.095 * proof + 0.045 * Math.sin(u * 5 + turn * 2) * ai;
      const lift =
        (0.14 + people * 0.18) * Math.sin(2 * u + turn) +
        ai * 0.14 * Math.cos(3 * u);
      const twist =
        0.4 +
        purpose * 0.7 * Math.cos(2 * u + turn) +
        proof * 0.45 * Math.sin(3 * u);
      const U = Math.sin(twist),
        V = Math.cos(twist);
      for (let i = 0; i <= 68; i++) {
        const v = (i * tau) / 68;
        const a = width * Math.cos(v),
          b = (0.225 + 0.16 * ai) * Math.sin(v);
        const r = R + a * V - b * U;
        const x = r * C,
          y = r * S,
          z = lift + b * V + a * U;
        const px = (x * 0.9 - y * 0.26 + z * 0.35) * radius;
        const py = (x * 0.28 + y * 0.63 - z * 0.73) * radius;
        if (i === 0) path.moveTo(px, py);
        else path.lineTo(px, py);
      }
      path.closePath();
      mesh.push({
        path,
        z: R * S + lift,
        colour:
          Math.sin(2 * u + 0.3) > 0.87 - amount * 0.9 ? "#ff5421" : "#131313",
        weight: 1 + amount * 0.6,
      });
    }
    mesh.sort((a, b) => a.z - b.z);
    for (const layer of mesh) {
      ctx.fillStyle = "#f6f5f0";
      ctx.fill(layer.path);
      ctx.strokeStyle = layer.colour;
      ctx.lineWidth = layer.weight;
      ctx.stroke(layer.path);
    }
    ctx.restore();
  });
  const count = inputs.filter(Boolean).length;
  const skip = useRef(false);
  function change(i: number) {
    setDetails(false);
    select(i);
    toggle(i);
    now.current.aim += 1.4;
  }
  const [details, setDetails] = useState(false);
  return (
    <section className={s.room} id="context">
      <div className={f.wrap}>
        <div className={f.label}>Illustrative role · In development</div>
        <div className={s.intro}>
          <h2>
            BRING YOUR OWN
            <br />
            INTELLIGENCE.
          </h2>
          <p>
            Your organisation. Your priorities. Your Impact Director. Drag or
            tap to combine what your team knows.
          </p>
        </div>
        <div
          className={s.stage}
          onPointerMove={(e) => {
            const box = e.currentTarget.getBoundingClientRect();
            const x = e.clientX - box.x,
              y = e.clientY - box.y;
            const obj = drag.current;
            if (obj) {
              if (!obj.moved && Math.hypot(obj.x - x, obj.y - y) < 6) return;
              obj.x = x;
              obj.y = y;
              obj.moved = true;
              setOver(
                Math.hypot(x - box.width / 2, y - box.height / 2) <
                  Math.min(box.width * 0.32, box.height * 0.45),
              );
            } else if (e.pointerType === "mouse")
              now.current.aim = (x / box.width - 0.5) * 3;
            render.current();
          }}
        >
          <canvas ref={ref} aria-hidden="true" />
          {sources.map((v, i) => (
            <button
              key={i}
              aria-pressed={inputs[i]}
              data-point={i}
              className={s.source}
              onPointerDown={(e) => {
                if (!e.isPrimary || e.button !== 0) return;
                skip.current = false;
                const box =
                  e.currentTarget.parentElement!.getBoundingClientRect();
                drag.current = {
                  x: e.clientX - box.x,
                  y: e.clientY - box.y,
                  i,
                  moved: false,
                };
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerCancel={() => {
                drag.current = null;
                setOver(false);
                render.current();
              }}
              onPointerUp={() => {
                if (drag.current?.moved) {
                  skip.current = true;
                  if (over !== inputs[i]) change(i);
                  else if (over) select(i);
                }
                drag.current = null;
                setOver(false);
                render.current();
              }}
              onClick={(e) => {
                if (!skip.current || !e.detail) change(i);
                skip.current = false;
              }}
            >
              <i aria-hidden="true">
                {inputs[i] ? (
                  <svg
                    viewBox="0 0 20 20"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="m3 11 4 4 10-10" />
                  </svg>
                ) : (
                  "+"
                )}
              </i>
              {v.name}
            </button>
          ))}
          <button
            className={s.centre}
            data-over={over}
            onClick={() => {
              toggle(-1);
              now.current.aim += 1.6;
              setDetails(true);
            }}
          >
            <strong>
              {count}
              <small>/4</small>
            </strong>
            <span>{count === 4 ? "Clear" : "Combine all"}</span>
            <span
              style={{
                position: "absolute",
                width: 1,
                height: 1,
                overflow: "hidden",
                clipPath: "inset(100%)",
              }}
            >
              {" "}
              sources
            </span>
          </button>
        </div>
        <div className={s.output} aria-live="polite">
          <button aria-expanded={details} onClick={() => setDetails(!details)}>
            {details ? "Your context" : sources[selected].name}
            <span>{details ? "−" : "+"}</span>
          </button>
          <p key={selected + count * 4 + Number(details)}>
            {details
              ? count
                ? "Your team sets the boundaries. Check who can see each source, how current it is and which decisions need approval."
                : "No agreed inputs. Your team would first choose which information to share."
              : sources[selected].text}
          </p>
        </div>
        <div className={s.contract}>
          <div>
            <div className={f.label}>Your evolving job description</div>
            <h3>{aim}</h3>
            <p>
              Agree access and security rules. Check information quality. Refine
              the job as you learn.
            </p>
          </div>
          <div>
            <strong>Priority</strong>
            <div className={s.choose}>
              {kpis.map((v, i) => (
                <button
                  key={i}
                  aria-pressed={focus === i}
                  onPointerUp={(e) => {
                    // Some touch browsers suppress the compatibility click after a drag.
                    if (e.pointerType !== "touch" || !e.isPrimary) return;
                    const b = e.currentTarget.getBoundingClientRect();
                    if (
                      e.clientX >= b.left &&
                      e.clientX <= b.right &&
                      e.clientY >= b.top &&
                      e.clientY <= b.bottom
                    )
                      setFocus(i);
                  }}
                  onClick={() => setFocus(i)}
                >
                  {v.name}
                </button>
              ))}
            </div>
            <p aria-live="polite">
              <b>{roles[role].goal}.</b> {kpis[focus].prompt}{" "}
              {count
                ? "AI could " +
                  new Intl.ListFormat("en-GB").format(
                    sources.filter((v, i) => inputs[i]).map((v) => v.ability),
                  ) +
                  "."
                : "Agree information sources first."}
            </p>
            <a href="#dashboard">
              Take this role to the dashboard <Arrow angle={90} />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
