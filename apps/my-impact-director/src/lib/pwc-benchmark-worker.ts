import { assessPublicSources } from "./pwc-reassessment";
import { query } from "./db";
import { FOUNDER_OWNER, approvedFounderEmail } from "./founder-policy";
import type { Identity } from "./auth";
import { pwcCohort } from "./pwc-impact-cohort";
import { pwcReviews, associatePwcReview } from "./pwc-impact-reviews";
import { createReview, ready, startFramework, retryReview } from "./reviews";
import { fetchReportPdf } from "./public-fetch";
import { MAX_FILE } from "./file-limits";
import { readCommercialPolicy } from "./commercial-policy";
import { dailyUsageCost, AppError } from "./security";

// This finite, founder-authorised public report benchmark is operated by the
// existing scheduler, never by an unauthenticated browser or a synthetic login.
const deadline = Date.parse("2027-02-01T00:00:00Z");
const actor = FOUNDER_OWNER;
const authorisationAction = "pwc-public-benchmark-authorised";
const attemptAction = "pwc-benchmark-import-attempt";
const maxDownloadAttempts = 3;

async function benchmarkOwner(): Promise<Identity | null> {
  const [owner] = await query<{ id: string; email: string; name: string }>(
    "SELECT id,email,name FROM director.users WHERE id=$1 AND email_verified_at IS NOT NULL AND retired_at IS NULL AND NOT is_anonymous",
    [actor],
  );
  if (!owner || !approvedFounderEmail(owner.email)) return null;
  const aliases = await query<{ id: string }>(
    "SELECT id FROM director.users WHERE id=$1 OR (canonical_owner_id=$1 AND retired_at IS NULL)",
    [actor],
  );
  return {
    ...owner,
    founder: true,
    emailVerified: true,
    accessIds: [...new Set([actor, ...aliases.map((a) => a.id)])],
  };
}

export async function runPwcBenchmark() {
  if (
    process.env.VERCEL_ENV !== "production" ||
    Date.now() >= deadline ||
    !ready()
  )
    return "inactive";
  const user = await benchmarkOwner();
  if (!user) return "verified-owner-unavailable";
  const policy = await readCommercialPolicy();
  if (
    !policy.freeExcellence ||
    !policy.freeReports ||
    (await dailyUsageCost()) >= policy.dailyBudgetUsd
  )
    return "policy-paused";
  if (await assessPublicSources(policy.snapshotModel, policy.dailyBudgetUsd))
    return "public-source-review";
  const staged = await query<{ entry_key: string }>(
    "SELECT entry_key FROM director.pwc_public_assessments WHERE expires_at>now()",
  );
  const [usage] = await query<{ used: number; active: number; total: number }>(
    `SELECT (SELECT count(DISTINCT sha256)::int FROM director.free_snapshot_choices
            WHERE owner_id=ANY($1::text[]) AND created_at>now()-interval '24 hours') AS used,
            count(*)::int AS total,
            count(*) FILTER(WHERE EXISTS(SELECT 1 FROM director.reviews v WHERE v.report_id=r.id AND v.status IN ('queued','running') AND v.updated_at>now()-interval '1 hour'))::int AS active
      FROM director.reports r WHERE r.owner_id=ANY($1::text[]) AND r.expires_at>now()`,
    [user.accessIds],
  );
  if (usage.active >= 3 || usage.total >= 20) return "allowance-or-storage";
  const reviews = await pwcReviews(user);
  const audits = await query<{
    action: string;
    resource_id: string;
    event_key: string;
  }>(
    "SELECT action,resource_id,event_key FROM director.audit WHERE actor_id=$1 AND action IN ($2,$3)",
    [actor, authorisationAction, attemptAction],
  );
  // One recovery attempt per imported document after the reader upgrade.
  for (const linked of reviews) {
    if (
      linked.status !== "failed" ||
      !audits.some(
        (a) =>
          a.action === authorisationAction &&
          a.resource_id === linked.document_id,
      )
    )
      continue;
    const eventKey = "pwc-benchmark-reader-recovery-v2:" + linked.document_id;
    const recovered = await query(
      "INSERT INTO director.audit(actor_id,action,resource_id,event_key) VALUES($1,$2,$3,$4) ON CONFLICT(event_key) DO NOTHING RETURNING id",
      [actor, "pwc-benchmark-reader-recovery", linked.document_id, eventKey],
    );
    if (!recovered.length) continue;
    await retryReview(user, linked.review_id || linked.document_id);
    return "retrying-saved-document";
  }
  // Resume an already imported document first, without duplicating preparation.
  for (const entry of pwcCohort) {
    const linked = reviews.find((r) => r.source_url === entry.source);
    if (
      linked &&
      !linked.review_id &&
      linked.document_status !== "failed" &&
      audits.some(
        (a) =>
          a.action === authorisationAction &&
          a.resource_id === linked.document_id,
      )
    ) {
      await startFramework(user, linked.document_id, "excellence");
      return "resumed";
    }
  }
  const currentDay = new Date().toISOString().slice(0, 10);
  // Start with PDFs whose covers and file sizes were verified during source research.
  const priority = [
    "wwf",
    "tutors",
    "national-trust",
    "royal-parks",
    "nuffield",
  ];
  const candidates = [...pwcCohort].sort(
    (a, b) =>
      (priority.indexOf(a.key) < 0 ? 99 : priority.indexOf(a.key)) -
      (priority.indexOf(b.key) < 0 ? 99 : priority.indexOf(b.key)),
  );
  for (const entry of candidates) {
    if (
      !entry.pdf ||
      staged.some((s) => s.entry_key === entry.key) ||
      reviews.some((r) => r.source_url === entry.source)
    )
      continue;
    const attemptKey = `pwc-benchmark-import-v2:${entry.key}:${currentDay}`;
    const attempts = audits.filter(
      (a) => a.action === attemptAction && a.resource_id === entry.key,
    );
    if (
      attempts.length >= maxDownloadAttempts ||
      attempts.some((a) => a.event_key === attemptKey)
    )
      continue;
    const reserved = await query(
      "INSERT INTO director.audit(actor_id,action,resource_id,event_key) VALUES($1,$2,$3,$4) ON CONFLICT(event_key) DO NOTHING RETURNING id",
      [actor, attemptAction, entry.key, attemptKey],
    );
    if (!reserved.length) return "already-claimed";
    try {
      const downloaded = await fetchReportPdf(entry.pdf, MAX_FILE).catch(
        (error) => {
          if (!entry.alternatePdf) throw error;
          return fetchReportPdf(entry.alternatePdf, MAX_FILE);
        },
      );
      const doc = await createReview(
        user,
        downloaded.bytes,
        entry.title + ".pdf",
        true,
        false,
        entry.source,
        true,
        "snapshot_v1",
        "mid",
        { stage: "published", priorities: "" },
      );
      await associatePwcReview(user, doc.id, entry.source);
      // The user explicitly requested public benchmarking. Only an import of
      // a fixed trusted public source is eligible for this projection.
      await query(
        "INSERT INTO director.audit(actor_id,action,resource_id,event_key) VALUES($1,$2,$3,$4) ON CONFLICT(event_key) DO NOTHING",
        [actor, authorisationAction, doc.id, "pwc-public-benchmark:" + doc.id],
      );
      await startFramework(user, doc.id, "excellence");
      return "queued";
    } catch (error) {
      // Never bypass commercial limits, security restrictions, file-size limits
      // or the PDF reader. Failed fetches get a bounded retry on a later day.
      console.warn(
        "PwC benchmark import deferred",
        entry.key,
        error instanceof AppError
          ? (error.code ?? error.status)
          : "source-or-document",
      );
      return "deferred:" + entry.key;
    }
  }
  return "no-eligible-source";
}
