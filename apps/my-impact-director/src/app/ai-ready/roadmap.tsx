"use client";

import { useState } from "react";
import s from "./ai-ready.module.css";

// Adapted from The Ideas Shed's consultancy process: assess, listen,
// strategise, deliver and evolve.
const stages = [
  [
    "Assess",
    "Take stock of where you are today across seven areas, from strategy and people to trust and impact.",
  ],
  [
    "Understand",
    "Talk through the findings with the people who know the work. Look at what slows them down and what they already do well.",
  ],
  [
    "Prioritise",
    "Choose an opportunity that matters. It might be a slow handover, repeated reporting work or information people struggle to find.",
  ],
  [
    "Plan",
    "Agree what success looks like, who will lead the work and where human review and data safeguards are needed.",
  ],
  [
    "Implement",
    "Start with a small change. Put it into real work and give the people using it time to practise and shape it.",
  ],
  [
    "Improve",
    "Measure what changed for your team and the people you serve. Keep what works, adapt and check your readiness again.",
  ],
];

export function Roadmap() {
  const [current, select] = useState(0);
  return (
    <div className={s.roadmap}>
      <ol aria-label="Steps from readiness to implementation">
        {stages.map(([label], index) => (
          <li key={label}>
            <button
              type="button"
              aria-pressed={current === index}
              aria-controls="readiness-step"
              onClick={() => select(index)}
            >
              {label}
            </button>
          </li>
        ))}
      </ol>
      <div id="readiness-step" aria-live="polite">
        <strong>{stages[current][0]}</strong>
        <p>{stages[current][1]}</p>
      </div>
    </div>
  );
}
