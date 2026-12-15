"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { pendingSnapshotKey, readSnapshotDraft, snapshotStorageKey, type SnapshotDraft } from "@/sie/lib/snapshot-draft";

export function SnapshotResultsGate({ scope, userId, accountLabel }: { scope: string; userId?: string; accountLabel?: string }) {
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
      const response = await fetch("/excellence/api/assessments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({...value, scope}) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Your answers are safe. Please try saving your report again.");
      // Only clear the submitted draft; another tab may have completed a different one.
      if (readSnapshotDraft(scopedPending)?.requestId === value.requestId) localStorage.removeItem(scopedPending);
      for (const key of [snapshotStorageKey(scope)]) {
        if (readSnapshotDraft(key)?.requestId === value.requestId) localStorage.removeItem(key);
      }
      router.replace(`/excellence/reports/${result.reportId}?delivery=${encodeURIComponent(result.delivery?.respondent || "pending")}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Your answers are safe. Please try again.");
      setSaving(false);
      inFlight.current = false;
    }
  }

  useEffect(() => {
    const value = readSnapshotDraft(scopedPending);
    const complete = value?.answers.every(answer => answer !== null) ? value : null;
    setDraft(complete);
    setReady(true);
    if (complete && userId) void save(complete);
    // The saved draft is loaded once; retries are explicit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, scope]);

  return <main className="snapshot-page"><header className="snapshot-header"><Link href={userId ? "/excellence/dashboard" : "/"} aria-label="My Social Impact home"><img src="/sie/my-social-impact-wordmark.png" alt="My Social Impact" /></Link><span>{accountLabel || "Social Impact Maturity Assessment"}{accountLabel && <small>Social Impact Maturity Assessment</small>}</span><Link href={userId ? "/excellence/dashboard" : "/"}>{userId ? "Dashboard" : "Home"}</Link></header><section className="snapshot-ready" aria-live="polite">
    {!ready ? <p>Checking your saved answers…</p> : !draft ? <><p className="eyebrow">Your first step</p><h1>Begin your <em>assessment.</em></h1><p>No completed assessment was found on this device. You can start without creating an account.</p><div className="hero-actions"><Link className="button button-orange" href="/excellence/snapshot">Start Maturity Assessment</Link></div></> : <><p className="eyebrow">✓ All 25 answers complete</p><h1>Your results are <em>ready.</em></h1><p>{userId ? "You’ve completed the Social Impact Maturity Assessment. We’re saving your answers to your organisation and preparing your report." : "Create your account to save your answers and see your results."}</p>
    {!userId && <><div className="hero-actions"><Link href="/access?next=snapshot-results" className="button button-orange">CREATE ACCOUNT &amp; SEE RESULTS</Link></div><p className="snapshot-reassurance">Your answers are saved on this device. Use this same browser to continue; newsletter updates are optional.</p><Link className="text-button" href="/excellence/snapshot">Review my answers</Link></>}
    {error && <><p className="assessment-error" role="alert">{error}</p><button className="button button-orange" disabled={saving} onClick={() => void save(draft)}>Try saving again</button><Link className="text-button" href="/access?mode=login&next=snapshot-results">Log in again</Link></>}{saving && <p>Saving your assessment…</p>}</>}
  </section></main>;
}
