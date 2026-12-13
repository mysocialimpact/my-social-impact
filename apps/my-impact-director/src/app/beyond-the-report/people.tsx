"use client";

import Image from "next/image";
import { useRef, useState, type CSSProperties, type PointerEvent } from "react";
import s from "./people.module.css";

export const challenges = [
  "What can we honestly claim from this evidence?",
  "Whose perspective could change our decision?",
];

const people = [
  {
    name: "Marcus Warry",
    image: "/brand/marcus-warry.jpg",
    bio: "I’m a chartered accountant and social impact consultant. I help organisations design and adopt AI for impact.",
  },
  {
    name: "Dr Chris Arnold",
    image: "/brand/chris-arnold.webp",
    bio: "My co-founder at My Social Impact, Chris brings behavioural insight and creative strategy. He was a creative and board director at Saatchi & Saatchi.",
  },
];

export function People({
  voice,
  onVoice,
}: {
  voice: number;
  onVoice: (i: number) => void;
}) {
  const [split, setSplit] = useState<number | null>(null);
  const grab = useRef({ pointer: -1, x: 0, origin: 0, dragged: false });
  const position = split ?? (voice === 0 ? 59 : 41);
  const current = position === 50 ? voice : position > 50 ? 0 : 1;

  function drag(e: PointerEvent<HTMLDivElement>) {
    const g = grab.current;
    if (e.pointerId !== g.pointer) return;
    const delta = e.clientX - g.x;
    if (Math.abs(delta) < 5 && !g.dragged) return;
    g.dragged = true;
    setSplit(
      Math.max(
        38,
        Math.min(62, g.origin + (100 * delta) / e.currentTarget.offsetWidth),
      ),
    );
  }
  function drop(e: PointerEvent<HTMLDivElement>) {
    if (e.pointerId !== grab.current.pointer) return;
    grab.current.pointer = -1;
    if (grab.current.dragged && e.type === "pointerup") onVoice(current);
    setSplit(null);
  }

  return (
    <section id="people" className={s.people} aria-labelledby="people-title">
      <div
        className={s.duo}
        data-dragging={split !== null}
        style={{ "--split": position + "%" } as CSSProperties}
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) return;
          grab.current = {
            pointer: e.pointerId,
            x: e.clientX,
            origin: position,
            dragged: false,
          };
          (e.target as Element).setPointerCapture(e.pointerId);
        }}
        onPointerMove={drag}
        onPointerUp={drop}
        onPointerCancel={drop}
        onLostPointerCapture={drop}
      >
        <div className={s.direction}>
          <h2 id="people-title">Human judgement</h2>
          <span>Drag the divide or choose a portrait</span>
        </div>
        {people.map((p, i) => (
          <button
            type="button"
            className={s.face}
            key={p.name}
            aria-pressed={current === i}
            aria-controls="meeting-question"
            onClick={(e) => {
              if (!e.detail || !grab.current.dragged) onVoice(i);
            }}
          >
            <span className={s.exposure}>
              <Image
                src={p.image}
                loading="eager"
                alt=""
                width={1122}
                height={1402}
                sizes="(max-width: 660px) 98vw, 70vw"
                draggable={false}
              />
            </span>
            <span className={s.name}>
              <svg
                width="32"
                height="32"
                viewBox="0 0 32 32"
                fill="none"
                stroke="currentColor"
                aria-hidden="true"
              >
                <circle cx="16" cy="16" r="15" />
                <path
                  d={current === i ? "M9 16l5 5 9-10" : "M9 16h14M16 9v14"}
                  strokeWidth="2.4"
                />
              </svg>
              <span>{p.name}</span>
            </span>
          </button>
        ))}
        <div className={s.seam}>
          <button
            type="button"
            className={s.grip}
            aria-label="Switch human perspective"
            onClick={(e) => {
              if (!e.detail || !grab.current.dragged) onVoice(1 - voice);
            }}
          >
            <svg
              width="40"
              height="24"
              viewBox="0 0 40 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M11 5 4 12l7 7M29 5l7 7-7 7M4 12h32" />
            </svg>
          </button>
        </div>
      </div>
      <div
        id="meeting-question"
        className={s.output}
        aria-live="polite"
        aria-atomic="true"
      >
        <div>
          <div className={s.status}>For your dashboard and take-away brief</div>
          <h3 key={current}>{challenges[current]}</h3>
          <a href="#dashboard">
            Back to your dashboard
            <svg
              width="18"
              height="18"
              viewBox="0 0 18 18"
              aria-hidden="true"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
            >
              <path d="M9 16V2M3 8l6-6 6 6" />
            </svg>
          </a>
        </div>
        <div className={s.bio}>
          <p key={current}>{people[current].bio}</p>
          <p>We offer both social impact consultancy and AI consultancy.</p>
          <a href="/services/human-director">
            Ongoing human support available now{" "}
            <svg
              width="18"
              height="18"
              viewBox="0 0 18 18"
              aria-hidden="true"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
            >
              <path d="M3 15 15 3M4 3h11v11" />
            </svg>
          </a>
        </div>
      </div>
    </section>
  );
}
