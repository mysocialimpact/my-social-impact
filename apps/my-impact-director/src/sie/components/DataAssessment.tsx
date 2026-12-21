"use client";
import {responseMessage} from "@/lib/customer-message";

import Link from "next/link";
import { AssessmentFrame, Controls, Rating, Panel } from "./AssessmentFrame";
import s from "./assessment.module.css";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { VoiceTextarea } from "@/sie/components/VoiceTextarea";
import { DATA_CHAPTERS, DATA_GUIDANCE } from "@/sie/lib/data-guidance";
import {
  DATA_QUESTIONS,
  DATA_SCALE,
  type DataAnswer,
  type DataTiming,
  type DataWorkspace,
} from "@/sie/lib/data";

const INACTIVITY_MS = 60_000;
const ANOMALY_MS = 20 * 60_000;

type TimingSession = {
  startedAt: number;
  lastTickAt: number;
  lastActivityAt: number;
  engagedMs: number;
  interruptions: number;
  inactive: boolean;
};

function newTimingSession(): TimingSession {
  const now = Date.now();
  return {
    startedAt: now,
    lastTickAt: now,
    lastActivityAt: now,
    engagedMs: 0,
    interruptions: 0,
    inactive: false,
  };
}

export function DataAssessment({
  principalId,
  organisationId,
  initial,
  accountLabel,
  journeyNavigation,
}: {
  principalId: string;
  organisationId: string;
  initial: DataWorkspace;
  accountLabel: string;
  journeyNavigation?: ReactNode;
}) {
  const router = useRouter();
  const [answers, setAnswers] = useState<DataAnswer[]>(initial.answers);
  const [questionIndex, setQuestionIndex] = useState(
    Math.max(0, Math.min(24, initial.currentQuestion - 1)),
  );
  const [saving, setSaving] = useState(false);
  const [voiceBusy, setVoiceBusy] = useState(false);
  const [introductionOpen, setIntroductionOpen] = useState(
    initial.status === "not_started",
  );
  const [chapterOpen, setChapterOpen] = useState(
    initial.status === "not_started",
  );
  const seenChapters = useRef(
    new Set(
      DATA_CHAPTERS.filter(
        (chapter) => chapter.start < initial.currentQuestion - 1,
      ).map((chapter) => chapter.start),
    ),
  );
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [error, setError] = useState("");
  const timing = useRef<TimingSession>(newTimingSession());

  const recordActivity = useCallback(() => {
    const now = Date.now();
    if (
      timing.current.inactive ||
      now - timing.current.lastActivityAt >= INACTIVITY_MS
    )
      timing.current.interruptions += 1;
    timing.current.inactive = false;
    timing.current.lastActivityAt = now;
  }, []);

  useEffect(() => {
    if (chapterOpen || introductionOpen || initial.status === "complete")
      return;
    const tick = window.setInterval(() => {
      const now = Date.now();
      const current = timing.current;
      const active =
        document.visibilityState === "visible" &&
        document.hasFocus() &&
        now - current.lastActivityAt < INACTIVITY_MS;
      if (active) current.engagedMs += now - current.lastTickAt;
      else if (!current.inactive) current.inactive = true;
      current.lastTickAt = now;
    }, 1000);
    const interrupt = () => {
      if (document.visibilityState === "hidden" && !timing.current.inactive) {
        timing.current.interruptions += 1;
        timing.current.inactive = true;
      }
      timing.current.lastTickAt = Date.now();
    };
    document.addEventListener("visibilitychange", interrupt);
    window.addEventListener("blur", interrupt);
    window.addEventListener("focus", recordActivity);
    document.addEventListener("pointerdown", recordActivity);
    document.addEventListener("keydown", recordActivity);
    return () => {
      window.clearInterval(tick);
      document.removeEventListener("visibilitychange", interrupt);
      window.removeEventListener("blur", interrupt);
      window.removeEventListener("focus", recordActivity);
      document.removeEventListener("pointerdown", recordActivity);
      document.removeEventListener("keydown", recordActivity);
    };
  }, [recordActivity, chapterOpen, introductionOpen, initial.status]);

  useEffect(() => {
    headingRef.current?.focus();
  }, [questionIndex, chapterOpen, introductionOpen]);

  if (initial.status === "complete")
    return (
      <AssessmentFrame
        title="Data Diagnostic"
        account={accountLabel}
        journey={journeyNavigation}
      >
        <section className={s.card}>
          <div className={s.kicker}>
            Assessment complete · {initial.score?.toFixed(1)} out of 5
          </div>
          <h1>Thank you, {initial.respondent.firstName}.</h1>
          <p>
            This is your individual Data maturity perspective. It remains
            attached to your account and contributes to{" "}
            {initial.organisationName}’s collective understanding without
            replacing anyone else’s answers.
          </p>
          <Link className={s.next} href="/excellence/dashboard">
            Return to dashboard →
          </Link>
        </section>
      </AssessmentFrame>
    );

  const question = DATA_QUESTIONS[questionIndex];
  const answer = answers[questionIndex];
  const chapterIndex = DATA_CHAPTERS.findIndex(
    (chapter) => questionIndex >= chapter.start && questionIndex < chapter.end,
  );
  const chapter = DATA_CHAPTERS[chapterIndex];

  function updateAnswer(patch: Partial<DataAnswer>) {
    setAnswers((current) =>
      current.map((item, index) =>
        index === questionIndex ? { ...item, ...patch } : item,
      ),
    );
    setError("");
  }

  function timingSnapshot(): Omit<DataTiming, "visitCount"> {
    const now = Date.now();
    const current = timing.current;
    let engagedMs = current.engagedMs;
    if (
      document.visibilityState === "visible" &&
      document.hasFocus() &&
      now - current.lastActivityAt < INACTIVITY_MS
    )
      engagedMs += now - current.lastTickAt;
    const elapsedMs = Math.max(0, now - current.startedAt);
    return {
      questionNumber: questionIndex + 1,
      elapsedMs,
      engagedMs: Math.min(elapsedMs, Math.max(0, engagedMs)),
      interruptionCount: current.interruptions,
      anomalyCount: elapsedMs >= ANOMALY_MS ? 1 : 0,
    };
  }

  async function save(action: "draft" | "submit", targetQuestion: number) {
    setSaving(true);
    setError("");
    try {
      const response = await fetch("/excellence/api/data", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          principalId,
          organisationId,
          answers,
          action,
          currentQuestion: targetQuestion,
          timing:
            chapterOpen || introductionOpen ? undefined : timingSnapshot(),
        }),
      });
      const result = await response.json();
      if (!response.ok)
        throw new Error(responseMessage(result, "Unable to save your Data assessment."));
      return result.workspace as DataWorkspace;
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Unable to save your Data assessment.",
      );
      return null;
    } finally {
      setSaving(false);
    }
  }

  async function move(targetIndex: number) {
    if (voiceBusy || saving) return;
    const movingForward = targetIndex > questionIndex;
    if (movingForward && question.type === "scored" && answer.score === null) {
      setError(
        "Choose the maturity level that most closely reflects your perspective before continuing.",
      );
      return;
    }
    if (
      movingForward &&
      question.type === "reflection" &&
      !answer.answer.trim()
    ) {
      setError(
        "Add your reflection before continuing. You can type it or use the microphone.",
      );
      return;
    }
    const finalQuestion =
      questionIndex === DATA_QUESTIONS.length - 1 &&
      targetIndex > questionIndex;
    const saved = await save(
      finalQuestion ? "submit" : "draft",
      Math.max(1, Math.min(25, targetIndex + 1)),
    );
    if (!saved) return;
    if (finalQuestion) {
      router.push("/excellence/dashboard");
      router.refresh();
      return;
    }
    timing.current = newTimingSession();
    const nextChapter = DATA_CHAPTERS.find(
      (item) => item.start === targetIndex,
    );
    setChapterOpen(
      Boolean(
        movingForward &&
        nextChapter &&
        !seenChapters.current.has(nextChapter.start),
      ),
    );
    setQuestionIndex(targetIndex);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function saveAndExit() {
    if (voiceBusy || saving) return;
    const saved = await save("draft", questionIndex + 1);
    if (saved) {
      router.push("/excellence/dashboard");
      router.refresh();
    }
  }

  const intro = introductionOpen || chapterOpen;
  const disabled = saving || voiceBusy;
  return (
    <AssessmentFrame
      title="Data Diagnostic"
      journey={journeyNavigation}
      account={accountLabel}
      exit={saveAndExit}
      busy={disabled}
      subtitle={!intro ? `Question ${question.number} of 25` : ""}
      actions={
        <Controls
          first={introductionOpen}
          disabled={disabled}
          error={error}
          back={() => {
            setError("");
            if (chapterOpen) {
              if (!questionIndex) setIntroductionOpen(true);
              else {
                setChapterOpen(false);
                setQuestionIndex(questionIndex - 1);
                timing.current = newTimingSession();
              }
            } else if (questionIndex === 0) setChapterOpen(true);
            else void move(questionIndex - 1);
          }}
          next={() => {
            if (introductionOpen) setIntroductionOpen(false);
            else if (chapterOpen) {
              seenChapters.current.add(chapter.start);
              timing.current = newTimingSession();
              setChapterOpen(false);
            } else void move(questionIndex + 1);
          }}
          label={
            saving
              ? "Saving…"
              : introductionOpen
                ? "Explore the sections"
                : chapterOpen
                  ? "Begin section"
                  : questionIndex === 24
                    ? "Complete Data Assessment"
                    : "Next question"
          }
        />
      }
    >
      <section className={s.card} key={question.id}>
        {introductionOpen ? (
          <>
            <div className={s.kicker}>Your individual perspective</div>
            <h1 ref={headingRef} tabIndex={-1}>
              From a snapshot to a deeper understanding.
            </h1>
            <p>
              The Maturity Assessment gave us a subjective starting point. This
              Data Diagnostic goes deeper into your organisation’s actual
              practices and evidence.
            </p>
            <p>
              Thanks, {initial.respondent.firstName}. Answer from your own
              perspective. Your responses will help identify strengths, gaps and
              opportunities to examine together.
            </p>
          </>
        ) : chapterOpen ? (
          <>
            <div className={s.kicker}>
              Section {chapterIndex + 1} of 6 · Questions {chapter.start + 1}–
              {chapter.end}
            </div>
            <strong>{chapter.title}</strong>
            <h1 ref={headingRef} tabIndex={-1}>
              {chapter.heading}
            </h1>
            <p>{chapter.introduction}</p>
          </>
        ) : (
          <>
            <div className={s.kicker}>
              {question.section} · {question.id}
            </div>
            <h1 ref={headingRef} tabIndex={-1}>
              {question.question}
            </h1>
            <p className={s.prompt}>{question.prompt}</p>
            {question.type === "scored" && question.stars ? (
              <Rating
                labels={DATA_SCALE}
                descriptions={question.stars}
                score={answer.score}
                choose={(score) => updateAnswer({ score })}
                disabled={disabled}
              />
            ) : (
              <label>
                Your reflection
                <VoiceTextarea
                  onBusyChange={setVoiceBusy}
                  label={`Response to question ${question.number}`}
                  value={answer.answer}
                  onChange={(value) => updateAnswer({ answer: value })}
                  rows={4}
                  placeholder="Write or dictate your response here…"
                />
              </label>
            )}
            <div className={s.extra}>
              <Panel title="Why we ask" label="Why we ask">
                <p className={s.prompt}>{question.prompt}</p>
                <p>{DATA_GUIDANCE[question.number]}</p>
              </Panel>
              {question.type === "scored" && (
                <Panel
                  label={answer.comment ? "Edit comment" : "Add comment"}
                  title="Optional comment"
                  disabled={voiceBusy}
                >
                  <VoiceTextarea
                    onBusyChange={setVoiceBusy}
                    label={`Optional comment for question ${question.number}`}
                    value={answer.comment}
                    onChange={(comment) => updateAnswer({ comment })}
                    rows={4}
                    placeholder="Add an example or some context…"
                  />
                </Panel>
              )}
            </div>
          </>
        )}
      </section>
    </AssessmentFrame>
  );
}
