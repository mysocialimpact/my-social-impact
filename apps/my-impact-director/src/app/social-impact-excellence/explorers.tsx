"use client";

import { useState } from "react";
import Image from "next/image";
import { PILLARS } from "@/sie/lib/questions";
import s from "./excellence.module.css";

// My Social Impact's pillar definitions, paired with the platform's assessment labels.
const pillars = {
  purpose: [
    "Know why you exist.",
    "Define a clear and meaningful purpose, understand the change you are trying to create and make sure that purpose genuinely influences strategy.",
    "If a jobs programme aims for lasting employment, Delivery needs to include support after someone starts work.",
  ],
  leadership: [
    "Make impact everyone’s responsibility.",
    "Create leadership, governance, accountability and a culture where impact matters when decisions are made.",
    "Even excellent Data changes little if nobody at the budget meeting asks which support helps people stay in work.",
  ],
  data: [
    "Know what’s actually happening.",
    "Collect useful evidence, measure what matters and turn information into insight that people can actually use.",
    "Counting job starts alone misses the Purpose of sustained employment. Who is still in work six months later? Whose experience is missing?",
  ],
  delivery: [
    "Turn purpose into outcomes.",
    "Translate ambition into programmes, products, services and activities capable of creating meaningful change.",
    "When people say that shift patterns make coaching inaccessible, Leadership can fund a trial of evening calls.",
  ],
  communication: [
    "Tell the story with substance.",
    "Engage stakeholders and communicate impact clearly, credibly and transparently.",
    "Share results with participants, explain gaps in the Data and invite people to challenge your interpretation before changing the service.",
  ],
};

export function Pillars() {
  const [open, setOpen] = useState<number | null>(null);
  const current = open === null ? null : PILLARS[open];
  const nextIndex = ((open ?? 0) + 1) % PILLARS.length;
  return (
    <section
      id="pillars"
      aria-label="Explore the five interconnected pillars"
      className={s.system}
    >
      <div className={s.wrap}>
        <div className={s.row}>
          {PILLARS.map(({ key, label }, i) => (
            <button
              key={key}
              aria-expanded={i === open}
              aria-controls="pillar-detail"
              onClick={(event) => {
                setOpen(open === i ? null : i);
                if (open !== i)
                  event.currentTarget
                    .closest("section")
                    ?.scrollIntoView({ block: "start" });
              }}
            >
              <Image
                width={44}
                height={44}
                src={`/brand/excellence/${key === "communication" ? "communications" : key}-icon.png`}
                alt=""
              />
              {label}
              <span aria-hidden="true">{i === open ? "−" : "+"}</span>
            </button>
          ))}
        </div>
        <div id="pillar-detail" aria-live="polite" hidden={!current}>
          {current && (
            <div className={s.detail} key={current.key}>
              <div>
                <small className={s.label}>
                  {current.number} / {current.label}
                </small>
                <h2>{pillars[current.key][0]}</h2>
                <p>{pillars[current.key][1]}</p>
              </div>
              <div>
                <small className={s.label}>
                  The system in practice · Employment support
                </small>
                <p>{pillars[current.key][2]}</p>
                <button className={s.next} onClick={() => setOpen(nextIndex)}>
                  Explore {PILLARS[nextIndex].label} →
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

const stages = [
  [
    "Impact Maturity Assessment",
    "Where do you think you are today?",
    "Compare how established practices are across all five pillars. My Impact Director brings team responses together in a maturity profile, so you can spot strengths and differences worth exploring.",
    "A team rates Delivery highly. Advisers disagree about whether they can track sustained employment.",
  ],
  [
    "Diagnostic Lite",
    "How does it work in practice?",
    "Choose any pillar. Reflect on 20 ratings and five written answers. Pinky can ask follow-up questions and organise your words into editable notes. One interview is free per account. You can also request a light-touch professional review.",
    "An adviser explains how staff record job starts. Pinky asks who follows up and how the team knows someone is still in work.",
  ],
  [
    "Diagnostic Deep Dive",
    "Where do perspectives differ?",
    "Marcus Warry, a chartered accountant, and our team explore evidence, culture and constraints with people across your organisation. We challenge assumptions and look for underlying causes. You can come straight to us or share earlier notes to save consultancy time.",
    "Advisers use different definitions of employment. The database records starts, but has no prompt for follow-up.",
  ],
  [
    "Blueprint",
    "What should change and why?",
    "Our specialists turn the findings into practical recommendations. We help you write a Social Impact Excellence Blueprint that fits your purpose, ambitions, circumstances and resources.",
    "The team agrees to track sustained employment at six months, hear from people who left work and review the findings before each funding decision.",
  ],
  [
    "Roadmap",
    "How do you get there?",
    "Turn the Blueprint into a practical sequence of actions. We help set priorities, agree owners, resources and dependencies, and set dates and measures of success.",
    "The service lead agrees a definition this month. We build a follow-up prompt. Two advisers pilot it before a wider rollout.",
  ],
  [
    "Continuous improvement",
    "How do you keep getting better?",
    "Implement the Roadmap. Monitor what changes, learn with beneficiaries and reassess maturity. We help you adapt your systems and agree what to investigate in the next cycle.",
    "Follow-up improves, but night workers rarely respond. The team tests different contact times and checks whose voices are still missing.",
  ],
];

export function Journey() {
  const [index, setIndex] = useState(0);
  const [name, question, copy, example] = stages[index];
  return (
    <div className={s.journey}>
      <div className={s.path} role="group" aria-label="Improvement stages">
        {stages.map(([stage], i) => (
          <button
            key={stage}
            aria-pressed={index === i}
            onClick={() => setIndex(i)}
          >
            <b>0{i + 1}</b>
            <span>{stage}</span>
          </button>
        ))}
      </div>
      <div className={s.stage} aria-live="polite">
        <div key={name}>
          <small className={s.label}>
            0{index + 1} / {name}
          </small>
          <h3>{question}</h3>
          <p>{copy}</p>
          {index === 1 ? (
            <a href="/reviews#diagnostic">Choose a free questionnaire →</a>
          ) : (
            <a
              href={
                "mailto:marcus@mysocialimpact.org?subject=" +
                encodeURIComponent(name)
              }
            >
              Ask Marcus about this stage →
            </a>
          )}
          <aside>
            <strong>Employment support in practice</strong>
            {example}
          </aside>
        </div>
        <button
          className={s.next}
          onClick={() => setIndex((index + 1) % stages.length)}
        >
          {index === stages.length - 1
            ? "Reassess maturity →"
            : stages[index + 1][0] + " →"}
        </button>
      </div>
    </div>
  );
}
