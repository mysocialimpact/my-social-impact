"use client";

import { memo, useId, useRef, useState, type PointerEvent } from "react";
import s from "./methods.module.css";

export const methods = [
  {
    name: "Social Impact Claims Code",
    focus: "Claims",
    question: "Is each claim fair and backed by evidence?",
  },
  {
    name: "Social Impact Excellence",
    focus: "Management",
    question: "How does the report show we manage impact?",
  },
  {
    name: "Impact Design Review",
    focus: "Design",
    question: "Do the words, layout and charts make sense?",
  },
];

// All three engravings have the same registration point. The scale turns
// with the hand, while the lens turns against it to produce parallax.
const Scale = memo(function Scale() {
  return (
    <svg viewBox="-320 -320 640 640" aria-hidden="true">
      <circle r="306" fill="none" stroke="#999" strokeWidth=".8" />
      {Array.from({ length: 180 }, (_, i) => (
        <path
          key={i}
          transform={`rotate(${i * 2})`}
          d={
            i % 60 === 0
              ? "M0 -303v24"
              : i % 5 === 0
                ? "M0 -302v19"
                : "M0 -302v9"
          }
          stroke={i % 60 === 0 ? "#ff592b" : "#eee"}
          strokeWidth={i % 60 === 0 ? 5 : i % 5 === 0 ? 2 : 1}
        />
      ))}
      {methods.map(({ focus }, i) => (
        <g key={focus} transform={`rotate(${i * 120})`}>
          <text
            y="-252"
            textAnchor="middle"
            fill="#fff"
            fontWeight="800"
            letterSpacing="2.3"
            fontSize="19"
          >
            0{i + 1} / {focus.toUpperCase()}
          </text>
          <g transform="rotate(60)" fill="none" stroke="#eee" strokeWidth="1.8">
            <path d="M-30 -260h60m-49 -9-11 9 11 9m38-18 11 9-11 9" />
          </g>
        </g>
      ))}
      <circle r="240" fill="none" stroke="#777" />
    </svg>
  );
});

const engraving = [
  // Traces connect the rim of the instrument to its centre.
  { count: 84, d: "M0 -123 C75 -169 182 -141 194 -220", width: 5 },
  { count: 48, d: "M0 -126 Q201 -297 42 -64 Q-39 -229 8 -238", width: 3.8 },
  { count: 36, d: "M0 -96 L0 -244 L14 -244 L14 -97 M28 -154V-246", width: 5.5 },
];

const Aperture = memo(function Aperture({ index }: { index: number }) {
  const id = useId();
  const plate = engraving[index];
  return (
    <svg viewBox="-235 -235 470 470" aria-hidden="true" key={index}>
      <defs>
        <path
          id={id}
          d={plate.d}
          strokeWidth={plate.width}
          stroke="currentColor"
          fill="none"
        />
      </defs>
      {Array.from({ length: plate.count }, (_, i) => (
        <use
          key={i}
          href={"#" + id}
          transform={`rotate(${(i * 360) / plate.count})`}
        />
      ))}
    </svg>
  );
});

const wrap = (n: number) => ((n % 3) + 3) % 3;
const closest = (from: number, to: number) => from + wrap(to - from + 1) - 1;

export function Methods({
  method,
  onMethod,
}: {
  method: number;
  onMethod: (method: number) => void;
}) {
  const [turn, setTurn] = useState(method);
  const [drag, setDrag] = useState<number | null>(null);
  const pointer = useRef<{
    angle: number;
    delta: number;
    x: number;
    y: number;
  } | null>(null);
  const dragged = useRef(false);
  const settled = closest(turn, method);
  const rotation = drag ?? settled;
  const preview = wrap(Math.round(rotation));

  function setLens(next: number) {
    setTurn(next);
    onMethod(wrap(next));
  }
  function begin(e: PointerEvent<HTMLButtonElement>) {
    if (!e.isPrimary || e.button !== 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = rect.x + rect.width / 2,
      y = rect.y + rect.height / 2;
    dragged.current = false;
    if (Math.hypot(e.clientX - x, e.clientY - y) < rect.width * 0.15) return;
    pointer.current = {
      x,
      y,
      angle: Math.atan2(e.clientY - y, e.clientX - x),
      delta: 0,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent<HTMLButtonElement>) {
    const p = pointer.current;
    if (!p || !e.isPrimary) return;
    // Integrate successive angles, including crossings at the -π / π seam.
    const a = Math.atan2(e.clientY - p.y, e.clientX - p.x);
    const diff = a - p.angle;
    p.delta -= (Math.atan2(Math.sin(diff), Math.cos(diff)) * 1.5) / Math.PI;
    p.angle = a;
    if (Math.abs(p.delta) > 0.035) dragged.current = true;
    if (dragged.current) setDrag(settled + p.delta);
  }
  function release(cancelled: boolean) {
    const p = pointer.current;
    pointer.current = null;
    if (p && dragged.current && !cancelled) {
      const step =
        Math.abs(p.delta) > 0.23
          ? Math.sign(p.delta) * Math.max(1, Math.round(Math.abs(p.delta)))
          : 0;
      setLens(settled + step);
    }
    setDrag(null);
  }
  return (
    <section id="methods" className={s.station} aria-labelledby="methods-title">
      <div className={s.stage}>
        <div className={s.title}>
          <div className={s.chapter}>
            The expertise behind it · Specialist methods
          </div>
          <h2 id="methods-title">
            CHANGE
            <br />
            THE LENS<span>.</span>
          </h2>
          <p>
            A conversation starts with a prompt. We start with a consistent set
            of tests. Turn the dial to choose one for your brief.
          </p>
        </div>
        <div className={s.instrument}>
          <button
            className={s.dial}
            onPointerDown={begin}
            onPointerMove={move}
            onPointerUp={() => release(false)}
            onLostPointerCapture={() => release(true)}
            onPointerCancel={() => release(true)}
            onClick={(e) => {
              if (!dragged.current || !e.detail) {
                const box = e.currentTarget.getBoundingClientRect();
                const x = e.clientX - box.left - box.width / 2;
                const y = e.clientY - box.top - box.height / 2;
                // On the engraved rim, let a tap select a particular label.
                // Centre taps and keyboard activation cycle the instrument.
                const step =
                  e.detail &&
                  Math.hypot(x, y) > box.width * 0.38 &&
                  x < 0 &&
                  y > 0
                    ? -1
                    : 1;
                setLens(settled + step);
              }
              dragged.current = false;
            }}
            onKeyDown={(e) => {
              if (
                !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(
                  e.key,
                )
              )
                return;
              e.preventDefault();
              setLens(
                settled +
                  (e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 1),
              );
            }}
            data-dragging={drag !== null}
          >
            <span
              className={s.wheel}
              style={{ transform: `rotate(${rotation * -120}deg)` }}
            >
              <span
                style={{
                  position: "absolute",
                  width: 1,
                  height: 1,
                  overflow: "hidden",
                  clipPath: "inset(100%)",
                }}
              >
                Turn the dial. {methods[method].name}.
              </span>
              <Scale />
            </span>
            <span
              className={s.iris}
              style={{ transform: `rotate(${rotation * 87}deg)` }}
            >
              <Aperture index={preview} />
            </span>
            <span className={s.centre} aria-live="polite">
              <span key={preview}>{methods[preview].question}</span>
            </span>
          </button>
        </div>
        <div className={s.panel} role="group" aria-label="Select a method">
          {methods.map(({ name }, i) => (
            <button
              key={name}
              onClick={() => setLens(closest(settled, i))}
              aria-pressed={i === method}
              data-selected={i === preview}
            >
              <span>0{i + 1}</span>
              {name}
            </button>
          ))}
        </div>
        <div className={s.note}>
          <p>
            Consistent criteria help us assess reports more objectively and
            improve them over time. Comparable evidence and permission could
            enable benchmarking. Report scores don’t rank actual impact.
          </p>
          <a href="/methodology">
            Explore the methods{" "}
            <svg
              aria-hidden="true"
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
            >
              <path d="M2 14 14 2M3 2h11v11" />
            </svg>
          </a>
        </div>
      </div>
    </section>
  );
}
