"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { PURPOSE_OPEN_QUESTIONS, PURPOSE_SCALE, PURPOSE_SECTIONS, type PurposeAnswer, type PurposeWorkspace } from "@/sie/lib/purpose";
import { PURPOSE_QUESTION_GUIDANCE } from "@/sie/lib/purpose-guidance";

function resumeAt(workspace: PurposeWorkspace) {
  if (workspace.status === "not_started" || !workspace.participant.name || !workspace.participant.role || !workspace.participant.email) return 0;
  for (let section = 0; section < 4; section += 1) if (workspace.answers.slice(section * 5, section * 5 + 5).some((answer) => answer.score === null)) return section + 1;
  return 5;
}

export function PurposeAssessment({ organisationId, initial, accountLabel, journeyNavigation }: { organisationId: string; initial: PurposeWorkspace; accountLabel: string; journeyNavigation?: ReactNode }) {
  const router = useRouter();
  const [participant, setParticipant] = useState(initial.participant);
  const [answers, setAnswers] = useState<PurposeAnswer[]>(initial.answers);
  const [screen, setScreen] = useState(() => resumeAt(initial));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  if (initial.status === "assessment_complete" || initial.status === "complete") return <main className="purpose-assessment-page">
    <div className="assessment-navigation-stack"><header className="purpose-tool-header"><Link href="/excellence/dashboard"><img src="/sie/my-social-impact-wordmark.png" alt="My Social Impact" /></Link><span>{accountLabel}<small>Purpose Assessment</small></span><Link href="/excellence/purpose">Purpose home</Link></header>{journeyNavigation}</div>
    <section className="purpose-complete-panel">
      <p className="eyebrow">Assessment complete</p>
      <div className="purpose-score-badge"><strong>{initial.score?.toFixed(1)}</strong><span>out of 5</span></div>
      <h1>Your self-assessment is ready for the next step.</h1>
      <p>This is a preliminary maturity view, not a final automated judgement. My Social Impact will review your responses, evidence and context before confirming your Purpose Maturity Score.</p>
      <div className="hero-actions"><Link className="button button-orange" href="/excellence/purpose/evidence">Continue to Supporting Evidence</Link><Link className="button button-secondary" href="/excellence/dashboard">Return to dashboard</Link></div>
    </section>
  </main>;

  const totalScreens = 6;
  const percentage = Math.round(((screen + 1) / totalScreens) * 100);

  function updateAnswer(index: number, patch: Partial<PurposeAnswer>) {
    setAnswers((current) => current.map((answer, answerIndex) => answerIndex === index ? { ...answer, ...patch } : answer));
    setError("");
  }

  async function save(action: "draft" | "submit") {
    setSaving(true);
    setError("");
    try {
      const response = await fetch("/excellence/api/purpose", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ organisationId, participant, answers, action }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to save your assessment.");
      return result.workspace as PurposeWorkspace;
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to save your assessment.");
      return null;
    } finally { setSaving(false); }
  }

  async function next() {
    if (screen === 0 && (!participant.name.trim() || !participant.role.trim() || !participant.email.includes("@"))) return setError("Enter your name, role and a valid email address.");
    if (screen >= 1 && screen <= 4) {
      const start = (screen - 1) * 5;
      if (answers.slice(start, start + 5).some((answer) => answer.score === null)) return setError("Choose a maturity level for each question in this section.");
    }
    if (screen === 5) {
      if (answers.slice(20).some((answer) => !answer.answer.trim())) return setError("Please answer all five reflection questions before submitting.");
      const saved = await save("submit");
      if (saved) { router.push("/excellence/purpose/evidence"); router.refresh(); }
      return;
    }
    const saved = await save("draft");
    if (saved) { setScreen((current) => current + 1); window.scrollTo({ top: 0, behavior: "smooth" }); }
  }

  async function saveAndExit() {
    const saved = await save("draft");
    if (saved) { router.push("/excellence/dashboard"); router.refresh(); }
  }

  const section = screen >= 1 && screen <= 4 ? PURPOSE_SECTIONS[screen - 1] : null;
  return <main className="purpose-assessment-page">
    <div className="assessment-navigation-stack"><header className="purpose-tool-header"><Link href="/excellence/dashboard"><img src="/sie/my-social-impact-wordmark.png" alt="My Social Impact" /></Link><span>{accountLabel}<small>Purpose Assessment</small></span><button type="button" onClick={saveAndExit} disabled={saving}>Save &amp; exit</button></header>{journeyNavigation}</div>
    <div className="purpose-tool-progress"><span>Step {screen + 1} of {totalScreens}</span><div><i style={{ width: `${percentage}%` }} /></div><strong>{percentage}%</strong></div>
    <section className="purpose-form-wrap">
      <aside className="purpose-guidance"><p className="eyebrow">Guided by MSI</p><h2>You are not doing this alone.</h2><p>The platform structures the assessment. My Social Impact provides support, evidence guidance, review and constructive challenge throughout.</p><p>Need help identifying relevant evidence or interpreting a question? We will work through it with you.</p></aside>
      <div className="purpose-form-content">
        {screen === 0 && <div className="purpose-participant"><p className="eyebrow">Before you begin</p><h1>Tell us who is completing this assessment.</h1><p>Your organisation is already connected as <strong>{initial.organisationName}</strong>.</p><div className="purpose-fields"><label>Name<input value={participant.name} onChange={(event) => setParticipant({ ...participant, name: event.target.value })} /></label><label>Role<input value={participant.role} onChange={(event) => setParticipant({ ...participant, role: event.target.value })} placeholder="Your role in the organisation" /></label><label>Email Address<input type="email" value={participant.email} onChange={(event) => setParticipant({ ...participant, email: event.target.value })} /></label></div></div>}
        {section && <div><p className="eyebrow">{section.title}</p><h1>{section.title}</h1><p className="purpose-intro">{section.introduction}</p><div className="purpose-question-list">{section.questions.map((question, localIndex) => {
          const answerIndex = (screen - 1) * 5 + localIndex;
          const answer = answers[answerIndex];
          const guidance = PURPOSE_QUESTION_GUIDANCE[answerIndex];
          return <article className="purpose-question" key={question}>
            <div className="purpose-question-heading"><span>{String(answerIndex + 1).padStart(2, "0")}</span><h2>{question}</h2></div>
            <div className="purpose-question-help">
              <details><summary>Why are we asking this?</summary><div className="purpose-guidance-copy"><p>{guidance.why}</p></div></details>
              <details><summary>What do the stars mean?</summary><div className="purpose-star-guide">{guidance.stars.map((description, starIndex) => <div key={description}><span aria-hidden="true">{"★".repeat(starIndex + 1)}</span><strong>{starIndex + 1} {starIndex === 0 ? "Star" : "Stars"}</strong><p>{description}</p></div>)}</div></details>
            </div>
            <div className="purpose-rating" role="radiogroup" aria-label={`Maturity rating for question ${answerIndex + 1}`}>{PURPOSE_SCALE.map((option) => <button type="button" role="radio" aria-checked={answer.score === option.value} className={answer.score === option.value ? "selected" : ""} onClick={() => updateAnswer(answerIndex, { score: option.value })} key={option.value}><strong>{option.value} ★</strong><span>{option.label}</span></button>)}</div>
            <label className="purpose-comment">Additional comments, examples or context (optional)<textarea value={answer.comment} onChange={(event) => updateAnswer(answerIndex, { comment: event.target.value })} rows={3} /></label>
          </article>;
        })}</div></div>}
        {screen === 5 && <div><p className="eyebrow">Your perspective</p><h1>Tell us about your purpose in your own words.</h1><p className="purpose-intro">These responses give the scores context and help My Social Impact understand what sits behind them.</p><div className="purpose-question-list">{PURPOSE_OPEN_QUESTIONS.map((question, localIndex) => { const answerIndex = 20 + localIndex; return <article className="purpose-question purpose-open-question" key={question}><div className="purpose-question-heading"><span>{answerIndex + 1}</span><h2>{question}</h2></div><textarea value={answers[answerIndex].answer} onChange={(event) => updateAnswer(answerIndex, { answer: event.target.value })} rows={6} placeholder="Write your response here…" /></article>; })}</div></div>}
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="purpose-form-actions"><button type="button" className="text-button" disabled={screen === 0 || saving} onClick={() => { setScreen((current) => current - 1); setError(""); window.scrollTo({ top: 0, behavior: "smooth" }); }}>← Previous</button><button type="button" className="button button-orange" disabled={saving} onClick={next}>{saving ? "Saving…" : screen === 5 ? "Submit Purpose Assessment" : "Save and continue →"}</button></div>
      </div>
    </section>
  </main>;
}
