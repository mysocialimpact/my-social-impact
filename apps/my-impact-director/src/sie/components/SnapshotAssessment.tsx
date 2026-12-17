"use client";

import { AssessmentFrame, Controls, Rating } from "./AssessmentFrame";
import s from "./assessment.module.css";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { PILLARS, QUESTIONS } from "@/sie/lib/questions";
import {
  SNAPSHOT_MATURITY,
  SNAPSHOT_MATURITY_LABELS,
} from "@/sie/lib/snapshot-maturity";
import {
  mergeSnapshotDrafts,
  pendingSnapshotKey,
  readSnapshotDraft,
  snapshotStorageKey,
  type SnapshotDraft,
} from "@/sie/lib/snapshot-draft";

const scaleLabels = SNAPSHOT_MATURITY_LABELS;
function persistSignedInDraft(draft: SnapshotDraft, scope: string) {
  return fetch("/excellence/api/assessment-draft", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...draft, scope }),
    keepalive: true,
  })
    .then((response) => response.ok)
    .catch(() => false);
}

export function SnapshotAssessment({
  scope,
  organisationName,
  accountLabel,
  userId,
  serverDraft = null,
  journeyNavigation,
}: {
  scope: string;
  organisationName?: string;
  accountLabel?: string;
  userId?: string;
  serverDraft?: SnapshotDraft | null;
  journeyNavigation?: ReactNode;
}) {
  const router = useRouter();
  const [exiting, setExiting] = useState(false);
  const map = useRef<HTMLDialogElement>(null);
  const [loaded, setLoaded] = useState(false);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>(
    Array(25).fill(null),
  );
  const [error, setError] = useState("");
  const [draft, setDraft] = useState<SnapshotDraft | null>(null);

  const contentRef = useRef<HTMLHeadingElement>(null);
  const question = QUESTIONS[index];
  const pillarIndex = Math.floor(index / 5);
  const storageKey = snapshotStorageKey(scope);

  useEffect(() => {
    let saved: SnapshotDraft | null = null;
    try {
      const local = readSnapshotDraft(storageKey);
      saved = mergeSnapshotDrafts(
        [local, serverDraft].filter((candidate): candidate is SnapshotDraft =>
          Boolean(candidate),
        ),
      );
      if (saved) localStorage.setItem(storageKey, JSON.stringify(saved));
    } catch {
      saved = serverDraft;
      setError(
        "Your answers are shown below, but this browser isn’t allowing progress to be saved. Enable site storage before continuing.",
      );
    }
    const now = new Date().toISOString();
    const initial = saved || {
      requestId: crypto.randomUUID(),
      route: "assessment" as const,
      answers: Array(25).fill(null),
      index: 0,
      startedAt: now,
      updatedAt: now,
    };
    setDraft(initial);
    setAnswers(initial.answers);
    setIndex(initial.index);

    setLoaded(true);
    if (userId && saved) void persistSignedInDraft(saved, scope);
  }, [storageKey, userId, scope, serverDraft]);

  useEffect(() => {
    if (!loaded) return;
    contentRef.current?.focus({ preventScroll: true });
  }, [loaded, index]);

  function save(nextAnswers: (number | null)[], nextIndex = index) {
    if (!draft) return false;
    const nextDraft = {
      ...draft,
      route: "assessment" as const,
      answers: nextAnswers,
      index: nextIndex,
      updatedAt: new Date().toISOString(),
    };
    setDraft(nextDraft);
    try {
      localStorage.setItem(storageKey, JSON.stringify(nextDraft));
      if (userId) void persistSignedInDraft(nextDraft, scope);
      return true;
    } catch {
      setError(
        "This browser isn’t allowing progress to be saved. Enable site storage before continuing so your answers survive sign-up.",
      );
      return false;
    }
  }

  function choose(value: number) {
    const nextAnswers = answers.map((answer, answerIndex) =>
      answerIndex === index ? value : answer,
    );
    setAnswers(nextAnswers);
    setError("");
    save(nextAnswers);
  }

  async function exit() {
    if (!draft) return;
    setExiting(true);
    if (userId && !(await persistSignedInDraft(draft, scope))) {
      setExiting(false);
      setError(
        "Couldn’t save to your account. Check your connection and try again.",
      );
      return;
    }
    router.push("/social-impact-excellence");
    router.refresh();
  }

  function next() {
    if (!answers[index])
      return setError("Choose the response that is true most of the time.");
    if (index < 24) {
      const nextIndex = index + 1;
      setIndex(nextIndex);
      save(answers, nextIndex);
      return;
    }
    const missing = answers.findIndex((answer) => answer === null);
    if (missing !== -1) {
      setIndex(missing);
      save(answers, missing);
      return setError("Answer this question to complete all 25 responses.");
    }
    if (!draft || !save(answers)) return;
    try {
      localStorage.setItem(
        pendingSnapshotKey + "_" + scope,
        JSON.stringify({
          ...draft,
          route: "assessment",
          answers,
          completedAt: new Date().toISOString(),
        }),
      );
      router.push("/excellence/snapshot/results");
    } catch {
      setError(
        "Your answers could not be saved on this device. Enable site storage and try again.",
      );
    }
  }

  function move(nextIndex: number) {
    setError("");
    setIndex(nextIndex);
    save(answers, nextIndex);
  }

  const hasEarlierGap = answers.slice(0, index).includes(null);
  const answered = answers.filter((value) => value !== null).length;
  const progress = (
    <nav className={s.pillars} aria-label="Choose a pillar">
      {PILLARS.map(({ key, label }, i) => {
        const section = answers.slice(i * 5, i * 5 + 5);
        const incomplete = section.indexOf(null);
        return (
          <button
            key={key}
            disabled={!loaded || exiting}
            aria-label={`${label}, ${section.filter(Boolean).length} of 5 answered`}
            aria-current={i === pillarIndex ? "step" : undefined}
            onClick={() => move(i * 5 + Math.max(incomplete, 0))}
          >
            <img alt="" src={`/brand/pillars/${key}.png`} />
            <span>{label}</span>
            <span className={s.segments}>
              {section.map((answer, j) => (
                <i
                  key={j}
                  data-done={answer !== null}
                  data-here={index === i * 5 + j}
                />
              ))}
            </span>
          </button>
        );
      })}
    </nav>
  );
  return (
    <AssessmentFrame
      title="Impact Maturity Assessment"
      account={accountLabel || organisationName}
      journey={journeyNavigation}
      exit={exit}
      returnToWebsite
      busy={!loaded || exiting}
      progress={progress}
      subtitle={
        <button
          className={s.help}
          disabled={!loaded || exiting}
          onClick={() => map.current?.showModal()}
          aria-haspopup="dialog"
        >
          <svg width="17" height="17" viewBox="0 0 17 17" aria-hidden="true">
            {Array.from({ length: 9 }, (_, i) => (
              <rect
                key={i}
                width="4"
                height="4"
                x={(i % 3) * 6}
                y={Math.floor(i / 3) * 6}
                fill="currentColor"
              />
            ))}
          </svg>
          All questions
        </button>
      }
      actions={
        <Controls
          first={index === 0}
          disabled={!loaded || exiting}
          next={next}
          back={() => move(index - 1)}
          error={error}
          label={
            exiting
              ? "Saving…"
              : index === 24
                ? hasEarlierGap
                  ? "Find unanswered"
                  : "Complete assessment"
                : "Next question"
          }
        >
          <span role="status">{answered} of 25 answered</span>
        </Controls>
      }
    >
      {!loaded ? (
        <p>Loading your assessment…</p>
      ) : (
        <section
          className={s.card}
          aria-labelledby="current-assessment-question"
        >
          <div className={s.kicker}>
            <span>{PILLARS[pillarIndex].label}</span> Question{" "}
            {String(index + 1).padStart(2, "0")} of 25
          </div>
          <h1 id="current-assessment-question" ref={contentRef} tabIndex={-1}>
            {question.statement}
          </h1>
          <p>{question.meaning}</p>
          <Rating
            key={index}
            labels={scaleLabels}
            descriptions={SNAPSHOT_MATURITY[question.id]}
            score={answers[index]}
            choose={choose}
            disabled={exiting}
          />
        </section>
      )}
      <dialog className={s.dialog} ref={map} aria-label="All questions">
        <div>
          <header>
            <h2>All questions</h2>
            <button
              className={s.close}
              aria-label="Close"
              onClick={() => map.current?.close()}
            >
              ×
            </button>
          </header>
          <p>{answered} of 25 answered. Choose a question to jump to it.</p>
          {PILLARS.map((pillar, i) => (
            <div className={s.map} key={pillar.key}>
              <strong>{pillar.label}</strong>
              {Array.from({ length: 5 }, (_, j) => i * 5 + j).map((n) => (
                <button
                  key={n}
                  aria-label={`Question ${n + 1}, ${answers[n] === null ? "unanswered" : "answered"}`}
                  data-done={answers[n] !== null}
                  aria-current={index === n ? "step" : undefined}
                  onClick={() => {
                    map.current?.close();
                    move(n);
                  }}
                >
                  {n + 1}
                </button>
              ))}
            </div>
          ))}
        </div>
      </dialog>
    </AssessmentFrame>
  );
}
