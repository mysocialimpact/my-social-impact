"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { PILLARS, QUESTIONS } from "@/sie/lib/questions";
import { SNAPSHOT_MATURITY, SNAPSHOT_MATURITY_LABELS } from "@/sie/lib/snapshot-maturity";
import { mergeSnapshotDrafts, pendingSnapshotKey, readSnapshotDraft, snapshotStorageKey, type SnapshotDraft } from "@/sie/lib/snapshot-draft";

const scaleLabels = SNAPSHOT_MATURITY_LABELS;
const reassurance = [
  "Don't overthink this. Choose the answer that feels most accurate most of the time.",
  "There are no perfect answers. An honest first impression is enough.",
  "This is a starting point, not an audit. You can explore the detail when it helps.",
  "Keep going. Your progress is saved on this device.",
  "Choose what is generally true today, rather than what you hope will be true soon."
];

function persistSignedInDraft(draft: SnapshotDraft, scope: string) {
  return fetch("/excellence/api/assessment-draft", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({...draft, scope}),
    keepalive: true
  });
}

export function SnapshotAssessment({ scope, organisationName, accountLabel, userId, serverDraft = null, journeyNavigation }: { scope: string; organisationName?: string; accountLabel?: string; userId?: string; serverDraft?: SnapshotDraft | null; journeyNavigation?: ReactNode }) {
  const router = useRouter();
  const [started, setStarted] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>(Array(25).fill(null));
  const [error, setError] = useState("");
  const [draft, setDraft] = useState<SnapshotDraft | null>(null);
  const [guidanceOpen, setGuidanceOpen] = useState(false);
  const contentRef = useRef<HTMLElement>(null);
  const question = QUESTIONS[index];
  const pillarIndex = Math.floor(index / 5);
  const storageKey = snapshotStorageKey(scope);

  useEffect(() => {
    let saved: SnapshotDraft | null = null;
    try {
      const local = readSnapshotDraft(storageKey);
      saved = mergeSnapshotDrafts([local, serverDraft].filter((candidate): candidate is SnapshotDraft => Boolean(candidate)));
      if (saved) localStorage.setItem(storageKey, JSON.stringify(saved));
    }
    catch {
      saved = serverDraft;
      setError("Your answers are shown below, but this browser isn’t allowing progress to be saved. Enable site storage before continuing.");
    }
    const now = new Date().toISOString();
    const initial = saved || { requestId: crypto.randomUUID(), route: "assessment" as const, answers: Array(25).fill(null), index: 0, startedAt: now, updatedAt: now };
    setDraft(initial);
    setAnswers(initial.answers);
    setIndex(initial.index);
    if (saved) setStarted(true);
    setLoaded(true);
    if (userId && saved) void persistSignedInDraft(saved, scope);
  }, [storageKey, userId, scope, serverDraft]);

  useEffect(() => {
    if (!loaded) return;
    contentRef.current?.scrollTo({ top: 0, behavior: "instant" });
  }, [loaded, index]);

  function save(nextAnswers: (number | null)[], nextIndex = index) {
    if (!draft) return false;
    const nextDraft = { ...draft, route: "assessment" as const, answers: nextAnswers, index: nextIndex, updatedAt: new Date().toISOString() };
    setDraft(nextDraft);
    try {
      localStorage.setItem(storageKey, JSON.stringify(nextDraft));
      if (userId) void persistSignedInDraft(nextDraft, scope);
      return true;
    } catch {
      setError("This browser isn’t allowing progress to be saved. Enable site storage before continuing so your answers survive sign-up.");
      return false;
    }
  }

  function choose(value: number) {
    const nextAnswers = answers.map((answer, answerIndex) => answerIndex === index ? value : answer);
    setAnswers(nextAnswers);
    setError("");
    save(nextAnswers);
  }

  function next() {
    if (!answers[index]) return setError("Choose the response that is true most of the time.");
    if (index < 24) {
      const nextIndex = index + 1;
      setIndex(nextIndex);
      save(answers, nextIndex);
      return;
    }
    const missing = answers.findIndex(answer => answer === null);
    if (missing !== -1) {
      setIndex(missing);
      save(answers, missing);
      return setError("Answer this question to complete all 25 responses.");
    }
    if (!draft || !save(answers)) return;
    try {
      localStorage.setItem(pendingSnapshotKey + "_" + scope, JSON.stringify({ ...draft, route: "assessment", answers, completedAt: new Date().toISOString() }));
      router.push("/excellence/snapshot/results");
    } catch { setError("Your answers could not be saved on this device. Enable site storage and try again."); }
  }

  function move(nextIndex: number) {
    setError("");
    setIndex(nextIndex);
    save(answers, nextIndex);
  }

  const progress = <div className="snapshot-progress"><div><strong>{String(index + 1).padStart(2, "0")}</strong><span>of 25</span></div><div className="snapshot-progress-track"><i style={{ width: `${((index + 1) / 25) * 100}%` }} /></div><span>{PILLARS[pillarIndex].label}</span></div>;

  return <main className="snapshot-page assessment-workspace-page">
    <div className="assessment-navigation-stack"><header className="snapshot-header"><Link href={userId ? "/excellence/dashboard" : "/"} aria-label="My Social Impact home"><img src="/sie/my-social-impact-wordmark.png" alt="My Social Impact" /></Link><span>{accountLabel || `Social Impact Maturity Assessment${organisationName ? ` · ${organisationName}` : ""}`}{accountLabel && <small>Social Impact Maturity Assessment</small>}</span><Link href={userId ? "/excellence/dashboard" : "/access?mode=register&next=assessment-resume"} title={userId ? "Save progress on this device and return to your dashboard" : "Save progress on this device and register or log in to continue"} onClick={event => { if (!save(answers)) event.preventDefault(); }}>Save &amp; exit</Link></header>{journeyNavigation}</div>
    {!loaded ? <section className="snapshot-ready"><p>Loading your assessment…</p></section> : !started ? <section className="snapshot-introduction"><div><p className="eyebrow">Before you begin · About 10–15 minutes</p><h1>A clear, honest <em>starting point.</em></h1><p>This assessment is a subjective view of where your organisation is today. It is not a formal audit, and you do not need to gather evidence before answering.</p><p>Answer quickly using the 1–5 scale, or open the detailed guidance whenever you want to see what each score means.</p></div><div className="snapshot-scale"><h2>How the 1–5 scale works</h2>{scaleLabels.map((label, scaleIndex) => <div key={label}><strong>{scaleIndex + 1} ★</strong><span>{label}</span></div>)}</div><button className="button button-orange" onClick={() => { setStarted(true); save(answers); }}>Start the assessment →</button></section> : <div className="assessment-workspace">
      <div className="guided-context">
        {progress}
        <div className="guided-question-context"><h1 id="current-assessment-question">{question.statement}</h1></div>
      </div>
      <section className="guided-workspace-content" ref={contentRef} tabIndex={0} aria-labelledby="current-assessment-question">
        <article className="question-card">
          <p className="question-meaning"><strong>What this means:</strong><br />{question.meaning}</p>
          <div className={`quick-score-collapse${guidanceOpen ? " is-hidden" : ""}`} aria-hidden={guidanceOpen}>
            <div className="quick-score-collapse-inner">
              <div className="rating" role="group" aria-label="Select a score from 1 to 5">{[1,2,3,4,5].map(value => <button type="button" disabled={guidanceOpen} aria-pressed={answers[index] === value} className={answers[index] === value ? "selected" : ""} key={value} onClick={() => choose(value)}><strong className="rating-score">{value} ★</strong><span>{scaleLabels[value - 1]}</span></button>)}</div>
              <p className="snapshot-reassurance">{reassurance[index % reassurance.length]}</p>
            </div>
          </div>
          <details className="maturity-guidance" open={guidanceOpen} onToggle={event => setGuidanceOpen(event.currentTarget.open)}>
            <summary><span><strong>Need more guidance?</strong> See what each score means for this question.</span></summary>
            <div className="maturity-guidance-body">
              <div className="demo-guidance"><h2>How maturity develops</h2><p>Compare the five levels, then select the one that best describes your organisation today.</p></div>
              <div className="maturity-ladder" role="group" aria-label="Detailed maturity guidance">{SNAPSHOT_MATURITY[question.id].map((description, i) => <button type="button" key={i} aria-pressed={answers[index] === i + 1} className={`maturity-card${answers[index] === i + 1 ? " selected" : ""}`} onClick={() => choose(i + 1)}><span className="maturity-number">{i + 1} ★</span><strong>{scaleLabels[i]}</strong><span className="maturity-description">{description}</span><span className="maturity-select">{answers[index] === i + 1 ? "✓ Your selected level" : "Select this level"}</span></button>)}</div>
            </div>
          </details>
        </article>
        <details className="guided-question-jump"><summary>Jump to a pillar or question</summary>
          <nav className="demo-pillars" aria-label="Choose a pillar">{PILLARS.map((pillar, i) => <button type="button" key={pillar.key} aria-current={pillarIndex === i ? "step" : undefined} className={pillarIndex === i ? "active" : ""} onClick={() => move(i * 5)}>{pillar.label}<span>{answers.slice(i * 5, i * 5 + 5).filter(v => v !== null).length}/5</span></button>)}</nav>
          <nav className="demo-questions" aria-label="Choose a question in this pillar"><span>Questions</span>{Array.from({ length: 5 }, (_, i) => pillarIndex * 5 + i).map(i => <button type="button" key={i} aria-label={`Question ${i + 1}`} aria-current={index === i ? "step" : undefined} className={index === i ? "active" : ""} onClick={() => move(i)}>{i + 1}{answers[i] !== null ? " ✓" : ""}</button>)}</nav>
        </details>
      </section>
      <nav className="guided-workspace-actions" aria-label="Assessment navigation">
        <button className="text-button" disabled={index === 0} onClick={() => move(index - 1)}>← Previous question</button>
        <p id="assessment-score-status" className={error ? "assessment-error" : "guided-selection-status"} role={error ? "alert" : "status"}>{error || (answers[index] === null ? "Select a maturity level to continue." : `Level ${answers[index]} selected · ${scaleLabels[answers[index]! - 1]}`)}</p>
        <button className="button button-orange" aria-describedby="assessment-score-status" onClick={next}>{index === 24 ? "Complete assessment →" : "Next question →"}</button>
      </nav>
    </div>}
  </main>;
}
