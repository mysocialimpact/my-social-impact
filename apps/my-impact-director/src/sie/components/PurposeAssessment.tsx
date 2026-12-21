"use client";
import {responseMessage} from "@/lib/customer-message";

import Link from "next/link";
import { AssessmentFrame, Controls, Rating, Panel } from "./AssessmentFrame";
import s from "./assessment.module.css";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  PURPOSE_OPEN_QUESTIONS,
  PURPOSE_SCALE,
  PURPOSE_SECTIONS,
  type PurposeAnswer,
  type PurposeWorkspace,
} from "@/sie/lib/purpose";
import { PURPOSE_QUESTION_GUIDANCE } from "@/sie/lib/purpose-guidance";

function resumeAt(workspace: PurposeWorkspace) {
  if (
    workspace.status === "not_started" ||
    !workspace.participant.name ||
    !workspace.participant.role ||
    !workspace.participant.email
  )
    return 0;
  const pending = workspace.answers.findIndex((answer, i) =>
    i < 20 ? answer.score === null : !answer.answer.trim(),
  );
  return pending === -1 ? 25 : pending + 1;
}

export function PurposeAssessment({
  principalId,
  organisationId,
  initial,
  accountLabel,
  journeyNavigation,
}: {
  principalId: string;
  organisationId: string;
  initial: PurposeWorkspace;
  accountLabel: string;
  journeyNavigation?: ReactNode;
}) {
  const router = useRouter();
  const [participant, setParticipant] = useState(initial.participant);
  const [answers, setAnswers] = useState<PurposeAnswer[]>(initial.answers);
  const [screen, setScreen] = useState(() => resumeAt(initial));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  if (initial.status === "assessment_complete" || initial.status === "complete")
    return (
      <AssessmentFrame
        title="Purpose Assessment"
        account={accountLabel}
        journey={journeyNavigation}
      >
        <section className={s.card}>
          <div className={s.kicker}>
            Assessment complete · {initial.score?.toFixed(1)} out of 5
          </div>
          <h1>Your self-assessment is ready for the next step.</h1>
          <p>
            This is a preliminary maturity view, not a final automated
            judgement. My Social Impact will review your responses, evidence and
            context before confirming your Purpose Maturity Score.
          </p>
          <Link className={s.next} href="/excellence/purpose/evidence">
            Continue to Supporting Evidence →
          </Link>
        </section>
      </AssessmentFrame>
    );

  function updateAnswer(index: number, patch: Partial<PurposeAnswer>) {
    setAnswers((current) =>
      current.map((answer, answerIndex) =>
        answerIndex === index ? { ...answer, ...patch } : answer,
      ),
    );
    setError("");
  }

  async function save(action: "draft" | "submit") {
    setSaving(true);
    setError("");
    try {
      const response = await fetch("/excellence/api/purpose", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          principalId,
          organisationId,
          participant,
          answers,
          action,
        }),
      });
      const result = await response.json();
      if (!response.ok)
        throw new Error(responseMessage(result, "Unable to save your assessment."));
      return result.workspace as PurposeWorkspace;
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Unable to save your assessment.",
      );
      return null;
    } finally {
      setSaving(false);
    }
  }

  async function next() {
    if (
      screen === 0 &&
      (!participant.name.trim() ||
        !participant.role.trim() ||
        !participant.email.includes("@"))
    )
      return setError("Enter your name, role and a valid email address.");
    if (
      screen &&
      (screen <= 20 ? answer.score === null : !answer.answer.trim())
    )
      return setError(
        screen <= 20
          ? "Choose a maturity level to continue."
          : "Add your response to continue.",
      );
    if (screen === 25) {
      const saved = await save("submit");
      if (saved) {
        router.push("/excellence/purpose/evidence");
        router.refresh();
      }
      return;
    }
    const saved = await save("draft");
    if (saved) {
      setScreen((current) => current + 1);
    }
  }

  async function saveAndExit() {
    const saved = await save("draft");
    if (saved) {
      router.push("/excellence/dashboard");
      router.refresh();
    }
  }

  const index = screen - 1;
  const section = PURPOSE_SECTIONS[Math.floor(index / 5)];
  const answer = answers[index];
  const guidance = PURPOSE_QUESTION_GUIDANCE[index];
  return (
    <AssessmentFrame
      title="Purpose Assessment"
      journey={journeyNavigation}
      account={accountLabel}
      exit={saveAndExit}
      busy={saving}
      subtitle={screen ? `Question ${screen} of 25` : ""}
      actions={
        <Controls
          first={!screen}
          back={() => {
            setScreen(screen - 1);
            setError("");
          }}
          next={next}
          disabled={saving}
          error={error}
          label={
            saving
              ? "Saving…"
              : !screen
                ? "Begin assessment"
                : screen === 25
                  ? "Submit Purpose Assessment"
                  : "Next question"
          }
        />
      }
    >
      <section className={s.card} key={screen} aria-live="polite">
        {!screen ? (
          <>
            <div className={s.kicker}>Before you begin</div>
            <h1>Who is completing this assessment?</h1>
            <p>
              {initial.organisationName} · 20 ratings and five reflections. My
              Social Impact can help you interpret questions and identify
              relevant evidence.
            </p>
            <div className={s.fields}>
              <label>
                Name
                <input
                  value={participant.name}
                  onChange={(e) =>
                    setParticipant({ ...participant, name: e.target.value })
                  }
                />
              </label>
              <label>
                Role
                <input
                  value={participant.role}
                  onChange={(e) =>
                    setParticipant({ ...participant, role: e.target.value })
                  }
                />
              </label>
              <label>
                Email address
                <input value={participant.email} readOnly />
              </label>
            </div>
          </>
        ) : section ? (
          <>
            <div className={s.kicker}>{section.title}</div>
            <h1>{section.questions[index % 5]}</h1>
            <p>{section.introduction}</p>
            <Rating
              labels={PURPOSE_SCALE.map((option) => option.label)}
              descriptions={guidance.stars}
              score={answer.score}
              choose={(score) => updateAnswer(index, { score })}
              disabled={saving}
            />
            <div className={s.extra}>
              <Panel label="Why we ask" title="Why we ask">
                <p>{guidance.why}</p>
              </Panel>
              <Panel
                label={answer.comment ? "Edit comment" : "Add comment"}
                title="Additional context"
              >
                <label>
                  Comments or examples (optional)
                  <textarea
                    value={answer.comment}
                    onChange={(e) =>
                      updateAnswer(index, { comment: e.target.value })
                    }
                  />
                </label>
              </Panel>
            </div>
          </>
        ) : (
          <>
            <div className={s.kicker}>Your perspective</div>
            <h1>{PURPOSE_OPEN_QUESTIONS[index - 20]}</h1>
            <label>
              In your own words
              <textarea
                disabled={saving}
                value={answer.answer}
                onChange={(e) =>
                  updateAnswer(index, { answer: e.target.value })
                }
              />
            </label>
          </>
        )}
      </section>
    </AssessmentFrame>
  );
}
