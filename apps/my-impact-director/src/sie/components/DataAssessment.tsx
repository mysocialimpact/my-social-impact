"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { VoiceTextarea } from "@/sie/components/VoiceTextarea";
import { DATA_CHAPTERS, DATA_GUIDANCE } from "@/sie/lib/data-guidance";
import { DATA_QUESTIONS, DATA_SCALE, type DataAnswer, type DataTiming, type DataWorkspace } from "@/sie/lib/data";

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
  return { startedAt: now, lastTickAt: now, lastActivityAt: now, engagedMs: 0, interruptions: 0, inactive: false };
}

export function DataAssessment({ principalId, organisationId, initial, accountLabel, journeyNavigation }: { principalId: string; organisationId: string; initial: DataWorkspace; accountLabel: string; journeyNavigation?: ReactNode }) {
  const router = useRouter();
  const [answers, setAnswers] = useState<DataAnswer[]>(initial.answers);
  const [questionIndex, setQuestionIndex] = useState(Math.max(0, Math.min(24, initial.currentQuestion - 1)));
  const [saving, setSaving] = useState(false);
  const [voiceBusy, setVoiceBusy] = useState(false);
  const [introductionOpen, setIntroductionOpen] = useState(initial.status === "not_started");
  const [chapterOpen, setChapterOpen] = useState(initial.status === "not_started");
  const seenChapters = useRef(new Set(DATA_CHAPTERS.filter((chapter) => chapter.start < initial.currentQuestion - 1).map((chapter) => chapter.start)));
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [error, setError] = useState("");
  const timing = useRef<TimingSession>(newTimingSession());

  const recordActivity = useCallback(() => {
    const now = Date.now();
    if (timing.current.inactive || now - timing.current.lastActivityAt >= INACTIVITY_MS) timing.current.interruptions += 1;
    timing.current.inactive = false;
    timing.current.lastActivityAt = now;
  }, []);

  useEffect(() => {
    if (chapterOpen || introductionOpen || initial.status === "complete") return;
    const tick = window.setInterval(() => {
      const now = Date.now();
      const current = timing.current;
      const active = document.visibilityState === "visible" && document.hasFocus() && now - current.lastActivityAt < INACTIVITY_MS;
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

  useEffect(() => { headingRef.current?.focus(); }, [questionIndex, chapterOpen, introductionOpen]);

  if (initial.status === "complete") return <main className="purpose-assessment-page data-assessment-page">
    <div className="assessment-navigation-stack"><header className="purpose-tool-header data-tool-header"><Link href="/excellence/dashboard"><img src="/sie/my-social-impact-wordmark.png" alt="My Social Impact" /></Link><span>{accountLabel}<small>Data Assessment</small></span><Link href="/excellence/dashboard">Dashboard</Link></header>{journeyNavigation}</div>
    <section className="purpose-complete-panel data-complete-panel">
      <p className="data-kicker">Data assessment complete</p>
      <div className="purpose-score-badge"><strong>{initial.score?.toFixed(1)}</strong><span>out of 5</span></div>
      <h1>Thank you, {initial.respondent.firstName}.</h1>
      <p>This is your individual Data maturity perspective. It remains attached to your account and contributes to {initial.organisationName}’s collective understanding without replacing anyone else’s answers.</p>
      <div className="hero-actions"><Link className="button data-button" href="/excellence/dashboard">Return to {initial.organisationName} dashboard</Link></div>
    </section>
  </main>;

  const question = DATA_QUESTIONS[questionIndex];
  const answer = answers[questionIndex];
  const chapterIndex = DATA_CHAPTERS.findIndex((chapter) => questionIndex >= chapter.start && questionIndex < chapter.end);
  const chapter = DATA_CHAPTERS[chapterIndex];
  const percentage = Math.round(((questionIndex + 1) / DATA_QUESTIONS.length) * 100);

  function updateAnswer(patch: Partial<DataAnswer>) {
    setAnswers((current) => current.map((item, index) => index === questionIndex ? { ...item, ...patch } : item));
    setError("");
  }

  function timingSnapshot(): Omit<DataTiming, "visitCount"> {
    const now = Date.now();
    const current = timing.current;
    let engagedMs = current.engagedMs;
    if (document.visibilityState === "visible" && document.hasFocus() && now - current.lastActivityAt < INACTIVITY_MS) engagedMs += now - current.lastTickAt;
    const elapsedMs = Math.max(0, now - current.startedAt);
    return {
      questionNumber: questionIndex + 1,
      elapsedMs,
      engagedMs: Math.min(elapsedMs, Math.max(0, engagedMs)),
      interruptionCount: current.interruptions,
      anomalyCount: elapsedMs >= ANOMALY_MS ? 1 : 0
    };
  }

  async function save(action: "draft" | "submit", targetQuestion: number) {
    setSaving(true);
    setError("");
    try {
      const response = await fetch("/excellence/api/data", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ principalId, organisationId, answers, action, currentQuestion: targetQuestion, timing: chapterOpen || introductionOpen ? undefined : timingSnapshot() })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to save your Data assessment.");
      return result.workspace as DataWorkspace;
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to save your Data assessment.");
      return null;
    } finally {
      setSaving(false);
    }
  }

  async function move(targetIndex: number) {
    if (voiceBusy || saving) return;
    const movingForward = targetIndex > questionIndex;
    if (movingForward && question.type === "scored" && answer.score === null) {
      setError("Choose the maturity level that most closely reflects your perspective before continuing.");
      return;
    }
    if (movingForward && question.type === "reflection" && !answer.answer.trim()) {
      setError("Add your reflection before continuing. You can type it or use the microphone.");
      return;
    }
    const finalQuestion = questionIndex === DATA_QUESTIONS.length - 1 && targetIndex > questionIndex;
    const saved = await save(finalQuestion ? "submit" : "draft", Math.max(1, Math.min(25, targetIndex + 1)));
    if (!saved) return;
    if (finalQuestion) {
      router.push("/excellence/dashboard");
      router.refresh();
      return;
    }
    timing.current = newTimingSession();
    const nextChapter = DATA_CHAPTERS.find((item) => item.start === targetIndex);
    setChapterOpen(Boolean(movingForward && nextChapter && !seenChapters.current.has(nextChapter.start)));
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

  return <main className="purpose-assessment-page data-assessment-page">
    <div className="assessment-navigation-stack"><header className="purpose-tool-header data-tool-header"><Link href="/excellence/dashboard"><img src="/sie/my-social-impact-wordmark.png" alt="My Social Impact" /></Link><span>{accountLabel}<small>Data Assessment</small></span><button type="button" onClick={saveAndExit} disabled={saving || voiceBusy}>Save &amp; exit</button></header>{journeyNavigation}</div>
    <div className="purpose-tool-progress data-tool-progress"><span>{String(questionIndex + 1).padStart(2, "0")} / 25</span><div><i style={{ width: `${percentage}%` }} /></div><strong>{percentage}%</strong></div>
    <section className="data-assessment-shell">
      {introductionOpen ? <section className="data-chapter data-introduction" aria-labelledby="data-introduction-title">
        <p className="data-kicker">Data Diagnostic · {initial.organisationName}</p>
        <p className="data-chapter-name">Your individual perspective</p>
        <h1 id="data-introduction-title" ref={headingRef} tabIndex={-1}>From a snapshot to a deeper understanding.</h1>
        <p className="data-chapter-introduction">The Maturity Assessment gave us a subjective starting point. This Data Diagnostic goes deeper into your organisation’s actual practices and evidence.</p>
        <p className="data-chapter-introduction">Thanks, {initial.respondent.firstName}. Answer from your own perspective. Your responses will help identify strengths, gaps and opportunities to examine together.</p>
        <button type="button" className="button data-button" onClick={() => setIntroductionOpen(false)}>Explore the sections →</button>
      </section> : chapterOpen ? <section className="data-chapter" aria-labelledby="data-chapter-title">
        <p className="data-kicker">Section {String(chapterIndex + 1).padStart(2, "0")} / 06 · Questions {chapter.start + 1}–{chapter.end}</p>
        <p className="data-chapter-name">{chapter.title}</p>
        <h1 id="data-chapter-title" ref={headingRef} tabIndex={-1}>{chapter.heading}</h1>
        <p className="data-chapter-introduction">{chapter.introduction}</p>
        <button type="button" className="button data-button" onClick={() => { seenChapters.current.add(chapter.start); timing.current = newTimingSession(); setChapterOpen(false); }}>Begin section →</button>
        {questionIndex > 0 && <button type="button" className="text-button" onClick={() => { setChapterOpen(false); setQuestionIndex(questionIndex - 1); timing.current = newTimingSession(); }}>← Previous question</button>}
        {error && <p className="form-error" role="alert">{error}</p>}
      </section> : <section className="data-question-stage" aria-labelledby="data-question-title" key={question.id}>
        <div className="data-question-meta"><span>{question.section}</span><code>{question.id}</code></div>
        <p className="data-sequence">Question {String(question.number).padStart(2, "0")}</p>
        <h1 id="data-question-title" ref={headingRef} tabIndex={-1}>{question.question}</h1>
        <p className="data-question-prompt">{question.prompt}</p>

        <details className="data-context" open><summary>Why are we asking this?</summary><p>{DATA_GUIDANCE[question.number]}</p></details>
        {question.type === "scored" && question.stars && <>
          <fieldset className="data-star-fieldset"><legend>Choose the description that comes closest to your current practice</legend>
            <div className="data-star-options">{question.stars.map((description, index) => {
              const value = index + 1;
              const selected = answer.score === value;
              return <button type="button" role="radio" aria-checked={selected} className={selected ? "selected" : ""} onClick={() => updateAnswer({ score: value })} key={value}>
                <span className="data-stars" aria-hidden="true">{"★".repeat(value)}<i>{"★".repeat(5 - value)}</i></span>
                <span className="data-level"><strong>{value}</strong><b>{DATA_SCALE[index]}</b></span>
                <small>{description}</small>
              </button>;
            })}</div>
          </fieldset>
          <label className="data-response-label">Anything you would like to add? <span>Optional</span>
            <VoiceTextarea onBusyChange={setVoiceBusy} label={`Optional comment for question ${question.number}`} value={answer.comment} onChange={(comment) => updateAnswer({ comment })} rows={4} placeholder="Add an example or some context — or use the microphone…" />
          </label>
        </>}

        {question.type === "reflection" && <label className="data-response-label data-reflection-label">Your reflection
          <VoiceTextarea onBusyChange={setVoiceBusy} label={`Response to question ${question.number}`} value={answer.answer} onChange={(value) => updateAnswer({ answer: value })} rows={9} placeholder="Write or dictate your response here…" />
        </label>}

        {error && <p className="form-error" role="alert">{error}</p>}
      </section>}
    </section>
    {!chapterOpen && !introductionOpen && <nav className="data-fixed-actions" aria-label="Question navigation"><button type="button" className="text-button" disabled={questionIndex === 0 || saving || voiceBusy} onClick={() => move(questionIndex - 1)}>← Previous Question</button><span>Question {questionIndex + 1} of 25 · Automatically saved</span><button type="button" className="button data-button" disabled={saving || voiceBusy} onClick={() => move(questionIndex + 1)}>{saving ? "Saving…" : questionIndex === 24 ? "Complete Data Assessment →" : "Next Question →"}</button></nav>}
  </main>;
}
