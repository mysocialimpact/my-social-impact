"use client";
import { CustomerError } from "@/components/customer-error";
import { useRef, useState, useEffect } from "react";
import type { overview } from "./store";
import { api } from "@/components/session";
import {
  AssessmentFrame,
  Controls,
  Rating,
  Panel,
} from "../components/AssessmentFrame";
import { PILLARS } from "../lib/questions";
import { PillarIcon } from "../components/PillarIcon";
import {
  labels,
  complete,
  result,
  review,
  type Scope,
  type Work,
  type Question,
  type Interview,
} from "./model";
import { Conversation } from "./Conversation";
import s from "../components/assessment.module.css";
import l from "./lite.module.css";

export type Send = (payload: Record<string, unknown>) => Promise<any>;
export type Access = Awaited<ReturnType<typeof overview>>;
export const progress = "/reviews#diagnostic";
export function Lite({
  scope,
  account,
  questions,
  work,
  access,
  initial,
  view,
}: {
  scope: Scope;
  account: string;
  questions: Question[];
  work: Work;
  access: Access;
  initial: Interview | null;
  view?: string;
}) {
  const pillar = PILLARS.find((x) => x.key === scope.pillar)!;
  const [answers, set] = useState(work.answers);
  const [index, move] = useState(
    Math.max(
      0,
      answers.findIndex((a, i) => !complete(a, i)),
    ),
  );
  const [screen, show] = useState(
    initial
      ? "talk"
      : work.answered === 25 && view !== "edit"
        ? view === "talk"
          ? "talk"
          : "result"
        : "questions",
  );
  const [status, note] = useState(""),
    [error, fail] = useState(""),
    [busy, wait] = useState(false);
  const saved = useRef(work.answers),
    revision = useRef(work.revision),
    pending = useRef(Promise.resolve(true)),
    map = useRef<HTMLDialogElement>(null);
  const send: Send = (payload) =>
    api("/api/lite", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        ...scope,
        revision: revision.current,
        ...payload,
      }),
    });
  const a = answers[index],
    q = questions[index],
    score = result(answers),
    count = answers.filter(complete).length;
  function save() {
    pending.current = pending.current.then(async () => {
      if (saved.current === answers) return true;
      try {
        const data = await send({ action: "save", answers });
        saved.current = answers;
        revision.current = data.revision;
        note("Saved");
        fail("");
        return true;
      } catch (e) {
        fail((e as Error).message);
        return false;
      }
    });
    return pending.current;
  }
  useEffect(() => {
    if (saved.current === answers) return;
    const timer = setTimeout(save, 350);
    const protect = (e: BeforeUnloadEvent) => {
      if (saved.current !== answers) e.preventDefault();
    };
    window.addEventListener("beforeunload", protect);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("beforeunload", protect);
    };
  }, [answers]);
  function edit(value: Partial<typeof a>) {
    fail("");
    note("Saving…");
    set(answers.map((v, i) => (i === index ? { ...a, ...value } : v)));
  }
  async function go(n: number) {
    wait(true);
    const ok = await save();
    wait(false);
    if (!ok) return;
    fail("");
    if (n === -1) location.assign(progress);
    else if (n === 25 && score) show("result");
    else move(n === 25 ? answers.findIndex((v, i) => !complete(v, i)) : n);
  }
  const title = "Diagnostic Lite · " + pillar.label;
  const help = (
    <>
      <p>
        Each rating describes your practice. Add your own examples in the last
        five questions. Your answers stay private to you unless you share a
        completed interview with Marcus.
      </p>
    </>
  );
  if (screen === "talk")
    return (
      <Conversation
        {...{ initial, access, scope, send, account, title, questions }}
      />
    );
  if (screen === "result" && score) {
    const history = access.history.filter((x) => x.pillar === scope.pillar);
    const open = history.find((x) => !x.completed_at);
    return (
      <AssessmentFrame
        title={title}
        account={account}
        journey={help}
        exit={() => location.assign(progress)}
      >
        <section className={s.card}>
          <div className={s.kicker}>
            <PillarIcon pillar={scope.pillar} /> Questionnaire complete · 25 of
            25
          </div>
          <h1>
            {score.maturity}{" "}
            <span className={l.flame}>{score.score.toFixed(1)} / 5</span>
          </h1>
          <p>
            Your {pillar.label} self-rating averages 20 scores. Five written
            reflections add context. The interview won’t change your score.
          </p>
          <p>
            This is a different set of questions from the Snapshot. A changed
            perception alone can’t show that outcomes improved.
          </p>
          <div className={l.actions}>
            {open ? (
              <a className={l.primary} href={"?id=" + open.id}>
                Resume with Pinky →
              </a>
            ) : (
              <button className={l.primary} onClick={() => show("talk")}>
                {!access.free && !access.paid
                  ? "Interview options"
                  : history.length
                    ? "Another interview"
                    : "Explore with Pinky"}{" "}
                →
              </button>
            )}
            <button
              onClick={() => {
                move(0);
                show("questions");
              }}
            >
              Review & edit answers
            </button>
            <a href={review}>Ask Marcus for a light-touch review →</a>
          </div>
          {history
            .filter((x) => x.completed_at)
            .map((x) => (
              <a key={x.id} href={"?id=" + x.id}>
                Interview notes ·{" "}
                {new Date(x.started_at).toLocaleString("en-GB", {
                  timeZone: "UTC",
                })}{" "}
                UTC →
              </a>
            ))}
        </section>
      </AssessmentFrame>
    );
  }
  return (
    <AssessmentFrame
      title={title}
      account={account}
      journey={help}
      exit={() => go(-1)}
      busy={busy}
      subtitle={
        <button className={s.help} onClick={() => map.current?.showModal()}>
          All questions
        </button>
      }
      progress={
        <div className={s.segments} style={{ marginTop: 12 }}>
          {answers.map((v, i) => (
            <i key={i} data-done={complete(v, i)} data-here={i === index} />
          ))}
        </div>
      }
      actions={
        <Controls
          back={() => go(index - 1)}
          next={() =>
            complete(a, index)
              ? go(index + 1)
              : fail(
                  index < 20
                    ? "Choose a score first."
                    : "Add your reflection first.",
                )
          }
          first={!index}
          disabled={busy}
          error={error}
          label={
            index === 24
              ? score
                ? "View result"
                : "Find unanswered"
              : "Next question"
          }
        >
          <span role="status">
            {count} of 25 {status && "· " + status}
          </span>
        </Controls>
      }
    >
      <section className={s.card + " " + l.question} key={index}>
        <div className={s.kicker}>
          <PillarIcon pillar={scope.pillar} size="small" /> Question {index + 1}{" "}
          of 25
          <Panel label={index < 20 ? "Why ask?" : "Unscored"} title={q.section}>
            <p>
              {q.prompt ||
                "Reflect in your own words. It’s fine to say you’re unsure."}
            </p>
            {q.why && <p>{q.why}</p>}
          </Panel>
        </div>
        <h1 aria-live="polite">{q.question}</h1>
        {index < 20 ? (
          <>
            <div className={s.extra}>
              <Panel
                label={a.text ? "Edit comment" : "Add a comment"}
                title="Optional comment"
              >
                <textarea
                  maxLength={3000}
                  aria-label="Comment"
                  value={a.text}
                  onChange={(e) => edit({ text: e.target.value })}
                />
                {error ? <CustomerError message={error}/> : <p>{status}</p>}
              </Panel>
              {score && <button onClick={() => go(25)}>View result →</button>}
            </div>
            <Rating
              labels={labels}
              descriptions={q.stars}
              score={a.score}
              choose={(value) => edit({ score: value })}
              disabled={busy}
            />
          </>
        ) : (
          <>
            <p>
              {q.prompt ||
                "Use your own words. If you’re unsure, say what is still unclear."}
            </p>
            <textarea
              aria-label="Your reflection"
              maxLength={3000}
              placeholder="Your reflection…"
              disabled={busy}
              value={a.text}
              onChange={(e) => edit({ text: e.target.value })}
            />
          </>
        )}
      </section>
      <dialog className={s.dialog} ref={map} aria-label="All questions">
        <div>
          <header>
            <h2>All questions</h2>
            <button className={s.close} onClick={() => map.current?.close()}>
              ×
            </button>
          </header>
          <p>20 ratings and five written reflections. {count} complete.</p>
          {[0, 5, 10, 15, 20].map((start) => (
            <div className={s.map} key={start}>
              <strong>{start === 20 ? "Reflections" : "Ratings"}</strong>
              {answers.slice(start, start + 5).map((v, j) => (
                <button
                  key={j}
                  data-done={complete(v, j + start)}
                  aria-current={index === start + j ? "step" : undefined}
                  onClick={() => {
                    map.current?.close();
                    go(start + j);
                  }}
                >
                  {start + j + 1}
                </button>
              ))}
            </div>
          ))}
        </div>
      </dialog>
    </AssessmentFrame>
  );
}
