"use client";
import {responseMessage} from "@/lib/customer-message";

import { CustomerError } from "@/components/customer-error";
import { AssessmentFrame } from "./AssessmentFrame";
import s from "./assessment.module.css";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  pendingSnapshotKey,
  readSnapshotDraft,
  snapshotStorageKey,
  type SnapshotDraft,
} from "@/sie/lib/snapshot-draft";

export function SnapshotResultsGate({
  scope,
  userId,
  accountLabel,
}: {
  scope: string;
  userId?: string;
  accountLabel?: string;
}) {
  const router = useRouter();
  const scopedPending = pendingSnapshotKey + "_" + scope;
  const [draft, setDraft] = useState<SnapshotDraft | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const inFlight = useRef(false);

  async function save(value: SnapshotDraft) {
    if (inFlight.current) return;
    inFlight.current = true;
    setSaving(true);
    setError("");
    try {
      const response = await fetch("/excellence/api/assessments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...value, scope }),
      });
      const result = await response.json();
      if (!response.ok)
        throw new Error(
          responseMessage(result, "Your answers are safe. Please try saving your report again."),
        );
      // Only clear the submitted draft; another tab may have completed a different one.
      if (readSnapshotDraft(scopedPending)?.requestId === value.requestId)
        localStorage.removeItem(scopedPending);
      for (const key of [snapshotStorageKey(scope)]) {
        if (readSnapshotDraft(key)?.requestId === value.requestId)
          localStorage.removeItem(key);
      }
      router.replace(`/excellence/reports/${result.reportId}`);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Your answers are safe. Please try again.",
      );
      setSaving(false);
      inFlight.current = false;
    }
  }

  useEffect(() => {
    const value = readSnapshotDraft(scopedPending);
    const complete = value?.answers.every((answer) => answer !== null)
      ? value
      : null;
    setDraft(complete);
    setReady(true);
    if (complete && userId) void save(complete);
    // The saved draft is loaded once; retries are explicit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, scope]);

  return (
    <AssessmentFrame title="Impact Maturity Assessment" account={accountLabel}>
      <section className={s.card} aria-live="polite">
        {!ready ? (
          <p>Checking your saved answers…</p>
        ) : !draft ? (
          <>
            <h1>Return to your assessment</h1>
            <p>No completed assessment was found on this device.</p>
            <Link className={s.next} href="/excellence/snapshot">
              Open assessment →
            </Link>
          </>
        ) : (
          <>
            <div className={s.kicker}>All 25 questions answered</div>
            {error ? (
              <>
                <h1>Let’s save your answers.</h1>
                <CustomerError message={error} />
                <button
                  className={s.next}
                  disabled={saving}
                  onClick={() => void save(draft)}
                >
                  Try saving again
                </button>
                <Link href="/login?next=%2Fexcellence%2Fsnapshot%2Fresults">
                  Log in again →
                </Link>
              </>
            ) : (
              <>
                <h1>Preparing your maturity profile…</h1>
                <p>
                  We’re saving your responses and bringing your five pillar
                  scores together.
                </p>
              </>
            )}
          </>
        )}
      </section>
    </AssessmentFrame>
  );
}
