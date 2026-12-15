"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PILLARS } from "@/sie/lib/questions";
import type { PillarKey } from "@/sie/lib/models";
import { answeredCount, mergeSnapshotDrafts, resumeSnapshotDraft, snapshotStorageKey, validSnapshotAnswers, type SnapshotDraft } from "@/sie/lib/snapshot-draft";

const progressSyncs = new Map<string, Promise<SnapshotDraft | null>>();

function syncLegacyProgress(userId: string, local: SnapshotDraft) {
  const existing = progressSyncs.get(userId);
  if (existing) return existing;
  const request = fetch("/excellence/api/assessment-draft", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(local),
    keepalive: true
  }).then(async response => {
    if (!response.ok) return local;
    const body = await response.json();
    const server = body?.draft && validSnapshotAnswers(body.draft.answers) ? body.draft as SnapshotDraft : null;
    const merged = mergeSnapshotDrafts(server ? [local, server] : [local]);
    if (merged) localStorage.setItem(snapshotStorageKey(userId), JSON.stringify(merged));
    return merged;
  }).catch(() => local);
  progressSyncs.set(userId, request);
  return request;
}

function useAssessmentProgress(snapshotComplete: boolean, userId: string, initialProgress = 0) {
  const [progress, setProgress] = useState(initialProgress);
  useEffect(() => {
    if (snapshotComplete) return;
    try {
      const local = resumeSnapshotDraft(userId, true);
      setProgress(Math.max(initialProgress, local ? answeredCount(local) : 0));
      if (local) void syncLegacyProgress(userId, local).then(merged => {
        if (merged) setProgress(answeredCount(merged));
      });
    } catch { setProgress(initialProgress); }
  }, [snapshotComplete, userId, initialProgress]);
  return progress;
}

export function ExcellenceMap({ snapshotComplete, userId, initialProgress = 0, activePillars = [], purposeStatus = "not_started", purposeProgress = 0, dataStatus = "not_started", dataProgress = 0 }: { snapshotComplete: boolean; userId: string; initialProgress?: number; activePillars?: PillarKey[]; purposeStatus?: string; purposeProgress?: number; dataStatus?: string; dataProgress?: number }) {
  const progress = useAssessmentProgress(snapshotComplete, userId, initialProgress);
  const purposeComplete = purposeStatus === "complete";
  const purposeStarted = purposeStatus !== "not_started";
  return <section className="excellence-map" aria-label="Social Impact Excellence journey"><div className={`map-node ${snapshotComplete ? "complete" : "current"}`}><span>{snapshotComplete ? "✓" : "01"}</span><strong>Assessment</strong><small>{snapshotComplete ? "Complete" : progress ? "In progress" : "Start here"}</small></div>{PILLARS.map((pillar, index) => {
    const purpose = pillar.key === "purpose";
    const data = pillar.key === "data";
    const active = activePillars.includes(pillar.key);
    const complete = purpose ? purposeComplete : data ? dataStatus === "complete" : false;
    const started = purpose ? purposeStarted : data ? dataStatus !== "not_started" : false;
    const label = !active ? "Not currently in your programme" : !snapshotComplete ? "Complete assessment first" : started ? `${purpose ? purposeProgress : dataProgress}% complete` : complete ? "Complete" : "Active";
    const className = `map-node ${complete ? "complete" : active && snapshotComplete ? "current" : "future"}`;
    const content = <><span>{complete ? "✓" : String(index + 2).padStart(2,"0")}</span><strong>{pillar.label}</strong><small>{label}</small></>;
    return data && active && snapshotComplete ? <Link className={`${className} map-node-link data-map-link`} href="/excellence/data/assessment" key={pillar.key} aria-label={`${dataStatus === "draft" ? "Continue" : dataStatus === "complete" ? "Review" : "Begin"} your individual Data assessment`}>{content}</Link> : <div className={className} key={pillar.key}>{content}</div>;
  })}<div className="map-node future"><span>★</span><strong>Excellence</strong><small>Continuous improvement</small></div></section>;
}

export function SnapshotStartStatus({ userId, initialProgress = 0 }: { userId: string; initialProgress?: number }) {
  const progress = useAssessmentProgress(false, userId, initialProgress);
  const inProgress = progress > 0;
  return <div className="assessment-start-status"><span className={`status ${inProgress ? "status-progress" : "status-not-started"}`}>{inProgress ? "In progress" : "Not started"}</span>{inProgress && <span className="assessment-progress-copy">{progress} of 25 questions completed</span>}<Link className="button button-orange" href="/excellence/snapshot">{inProgress ? "Continue Assessment" : "Start Maturity Assessment"}</Link></div>;
}
