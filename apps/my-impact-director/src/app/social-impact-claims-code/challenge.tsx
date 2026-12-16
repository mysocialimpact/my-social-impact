"use client";

import { useRef, useState } from "react";
import { Arrow, DocumentIcon } from "@/components/icons";
import s from "./code.module.css";

const principles = [
  ["Evidence", "Check what happened, what changed and how you know."],
  ["Proportion", "Match the strength of your wording to the evidence."],
  ["Transparency", "Show your sources, methods, assumptions and limits."],
  ["Balance", "Include mixed results, missing voices and unintended effects."],
  ["Learning", "Use the findings to decide what to keep, change or test."],
];

const sources = [
  [
    "Attendance records",
    "120 people attended. This tells us who took part. It tells us nothing about their employment afterwards.",
  ],
  [
    "Skills assessments",
    "80 people took the same test before and after the workshops. 52 scored higher. That measures a change in test scores. It cannot tell us who found work.",
  ],
  [
    "Follow-up survey",
    "50 people responded. 18 said they had started paid work. These are self-reported outcomes. We don’t know what would have happened without the workshops.",
  ],
];

const outcome = "said they had started paid work.";
const wordings = [
  [
    "Our workshops helped 18 people find work.",
    "Even “helped” implies a contribution. We’d need evidence about the role of the workshops and other support.",
  ],
  [
    `18 people ${outcome}`,
    "This reports what people told us. Showing that the workshops caused the change would need stronger evidence.",
  ],
  [
    "Some people attended our workshops.",
    "True, but we can say more. The survey gives us a specific outcome we can report in participants’ own terms.",
  ],
];

const limits = [
  [
    "70 participants didn’t respond.",
    "Their experiences may differ from those of the 50 respondents.",
  ],
  [
    "The other 32 respondents were unemployed.",
    "We can’t infer this. Someone could already have been working when the workshops began.",
  ],
  [
    "Other support may have played a part.",
    "The survey doesn’t isolate the effect of the workshops.",
  ],
];

const improvements = [
  [
    "Follow up with more participants.",
    "Offer a phone call as well as a survey. Compare later responses with the first 50 to see whose experiences were missing.",
  ],
  [
    "Ask what other support helped people find work.",
    "Ask about employers, advisers and other courses. Ask what people think would have happened without the workshops.",
  ],
];

function SurveyClaim({ count, source }: { count: boolean; source: boolean }) {
  return (
    <>
      18 {count && <mark>of the 50 </mark>}people{" "}
      {source && <mark>who answered our follow-up survey </mark>}
      {outcome}
    </>
  );
}

export function Challenge() {
  const [step, setStep] = useState(0);
  const [opened, setOpened] = useState<number[]>([]);
  const [wording, setWording] = useState<number>();
  const [count, setCount] = useState(false);
  const [source, setSource] = useState(false);
  const [checked, setChecked] = useState<number[]>([]);
  const [learning, setLearning] = useState<number>();
  const heading = useRef<HTMLHeadingElement>(null);
  const finished = step === principles.length;
  const complete = [
    opened.length === sources.length,
    wording === 1,
    source && count,
    checked.includes(0) && checked.includes(2) && !checked.includes(1),
    learning !== undefined,
  ];
  const revised = step > 1 || (step === 1 && complete[1]);
  const showSource = step >= 2 && source;
  const showCount = step >= 2 && count;
  const missing = step >= 3 && checked.includes(0);
  const otherSupport = step >= 3 && checked.includes(2);

  function move(next: number) {
    setStep(next);
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: "start", behavior: "instant" });
  }

  function restart() {
    setOpened([]);
    setWording(undefined);
    setCount(false);
    setSource(false);
    setChecked([]);
    setLearning(undefined);
    move(0);
  }

  return (
    <section className={s.challenge} aria-labelledby="try-the-code">
      <div className={s.frame}>
        <h2 tabIndex={-1} ref={heading} id="try-the-code">
          Would you publish <span>this claim?</span>
        </h2>
        <ol className={s.progress}>
          {principles.map(([name, summary], i) => (
            <li key={name} aria-current={i === step ? "step" : undefined}>
              <strong>
                <b>{i < step ? "✓" : `0${i + 1}`}</b>
                {name}
              </strong>
              <span>{summary}</span>
            </li>
          ))}
        </ol>

        {finished ? (
          <div className={s.finish}>
            <div className={s.comparison}>
              <div className={s.paper}>
                <strong>Original claim</strong>
                <blockquote>
                  “<del>Our workshops got</del> 18 people into work.”
                </blockquote>
              </div>
              <div className={s.paper}>
                <strong>Revised claim</strong>
                <blockquote>
                  “<SurveyClaim count source />”
                </blockquote>
              </div>
            </div>
            <p>
              <strong>Alongside the claim</strong> — 70 participants didn’t
              respond. Other support may have helped people find work.
            </p>
            {learning !== undefined && (
              <p>
                <strong>Next time</strong> — {improvements[learning][0]}
              </p>
            )}
            <button className={s.primary} onClick={restart}>
              Try again <span aria-hidden="true">↻</span>
            </button>
          </div>
        ) : (
          <div className={s.workbench}>
            <div className={s.paper} aria-live="polite" aria-atomic="true">
              <strong>
                Fictional example · {revised ? "Revised" : "Original"} claim
              </strong>
              <blockquote key={`${revised}-${showCount}-${showSource}`}>
                “
                {revised ? (
                  step === 1 ? (
                    <mark>{wordings[1][0]}</mark>
                  ) : (
                    <SurveyClaim count={showCount} source={showSource} />
                  )
                ) : (
                  <>
                    Our workshops{" "}
                    <span className={opened.includes(2) ? s.cause : undefined}>
                      got
                    </span>{" "}
                    18 people into work.
                  </>
                )}
                ”
              </blockquote>
              {(missing || otherSupport) && (
                <p>
                  {missing && "70 participants didn’t respond. "}
                  {otherSupport &&
                    "Other support may have helped people find work."}
                </p>
              )}
              {step === 4 && learning !== undefined && (
                <p>
                  <b>Next time</b> — {improvements[learning][0]}
                </p>
              )}
            </div>
            <div className={s.task} key={step}>
              <h3>{principles[step][0]}</h3>
              <p className={s.mobileSummary}>{principles[step][1]}</p>
              {step === 0 && (
                <>
                  <p>Open all three records. What can each one tell you?</p>
                  {sources.map(([name, detail], i) => (
                    <details
                      key={name}
                      onToggle={(e) => {
                        if (e.currentTarget.open)
                          setOpened((old) =>
                            old.includes(i) ? old : [...old, i],
                          );
                      }}
                    >
                      <summary>
                        <DocumentIcon />
                        {name}
                        {opened.includes(i) && (
                          <span role="img" aria-label="Reviewed">
                            ✓
                          </span>
                        )}
                      </summary>
                      <p>{detail}</p>
                    </details>
                  ))}
                  <div role="status">
                    {complete[0] &&
                      "The word “got” gives the workshops credit for the jobs. Only the survey mentions paid work, and it doesn’t establish a cause."}
                  </div>
                </>
              )}
              {step === 1 && (
                <>
                  <p>Choose the strongest wording the evidence supports.</p>
                  {wordings.map(([label], i) => (
                    <button
                      key={label}
                      className={s.choice}
                      aria-pressed={wording === i}
                      onClick={() => setWording(i)}
                    >
                      {label}
                    </button>
                  ))}
                  <div role="status">
                    {wording !== undefined && wordings[wording][1]}
                  </div>
                </>
              )}
              {step === 2 && (
                <>
                  <p>Add both details so readers can trace the result.</p>
                  <label>
                    <input
                      type="checkbox"
                      checked={source}
                      onChange={(e) => setSource(e.target.checked)}
                    />
                    Name the follow-up survey
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      checked={count}
                      onChange={(e) => setCount(e.target.checked)}
                    />
                    Include all 50 responses
                  </label>
                  <div role="status">
                    {source &&
                      "Naming the survey shows how you collected the evidence. "}
                    {count &&
                      "The response count puts 18 in context. It’s 18 of 50 respondents, out of 120 participants."}
                  </div>
                </>
              )}
              {step === 3 && (
                <>
                  <p>
                    Which two limitations should appear alongside the result?
                  </p>
                  {limits.map(([label], i) => (
                    <label key={label}>
                      <input
                        type="checkbox"
                        checked={checked.includes(i)}
                        onChange={(e) =>
                          setChecked(
                            e.target.checked
                              ? [...checked, i]
                              : checked.filter((item) => item !== i),
                          )
                        }
                      />
                      {label}
                    </label>
                  ))}
                  <div role="status">
                    {checked.includes(1)
                      ? limits[1][1]
                      : checked.map((i) => limits[i][1]).join(" ")}
                  </div>
                </>
              )}
              {step === 4 && (
                <>
                  <p>Choose one way to improve the evidence next time.</p>
                  {improvements.map(([label], i) => (
                    <button
                      key={label}
                      className={s.choice}
                      aria-pressed={learning === i}
                      onClick={() => setLearning(i)}
                    >
                      {label}
                    </button>
                  ))}
                  <div role="status">
                    {learning !== undefined && improvements[learning][1]}
                  </div>
                </>
              )}
              <div className={s.controls}>
                {step > 0 && (
                  <button className={s.back} onClick={() => move(step - 1)}>
                    Back
                  </button>
                )}
                <button
                  className={s.primary}
                  disabled={!complete[step]}
                  onClick={() => move(step + 1)}
                >
                  {step === 4
                    ? "Compare claims"
                    : `Next · ${principles[step + 1][0]}`}{" "}
                  <Arrow />
                </button>
              </div>
            </div>
          </div>
        )}
        <details className={s.reference}>
          <summary>All five principles</summary>
          <dl>
            {principles.map(([name, summary]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{summary}</dd>
              </div>
            ))}
          </dl>
        </details>
      </div>
    </section>
  );
}
