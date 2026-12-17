import { releasedBundleSQL, verifiedPerspectiveSQL } from "./paid-release";
import type { AssessmentTier } from "./assessment-pricing";
import type { Framework } from "./rubric";

export type AssessmentGeneration =
  "queued" | "reviewing" | "retrying" | "completed" | "interrupted";

export type PaidAssessmentProgress = {
  orderId: string;
  reviewId: string;
  framework: Framework;
  tier: AssessmentTier;
  generation: AssessmentGeneration;
  completedSections: number | null;
  completedAt?: string | null;
  methodologyVersion?: string | null;
  score?: number | null;
};

export const assessmentProgressActive = (generation: AssessmentGeneration) =>
  generation === "queued" ||
  generation === "reviewing" ||
  generation === "retrying";

export function assessmentProgressLabel(generation: AssessmentGeneration) {
  switch (generation) {
    case "queued":
      return "Preparing review";
    case "reviewing":
      return "Reviewing";
    case "retrying":
      return "Retrying";
    case "completed":
      return "Completed";
    case "interrupted":
      return "Interrupted";
  }
}

export function assessmentProgressDetail(
  generation: AssessmentGeneration,
  sections: number | null,
  framework?: Framework,
) {
  if (generation === "retrying") return "Waiting for an automatic retry";
  if (generation === "queued") return "Waiting for the assessment to start";
  if (generation !== "reviewing") return null;
  if (sections === 5) return "Checking evidence and all three assessments";
  return sections
    ? `${sections} of 5 ${framework === "excellence" ? "pillars" : "principles"} reviewed`
    : "Reviewing the report evidence";
}

export const paidAssessmentAnchor = (orderId: string, framework: Framework) =>
  `paid-assessment-${orderId}-${framework}`;

// The worker uses next_attempt_at as a lease while it is running. A
// checkpoint can survive a failed attempt or a browser session closing.
export const exhaustedPaidAssessmentSQL = (bundle: boolean) =>
  `j.attempts>=${bundle ? "5" : "j.retry_offset+5"} AND j.next_attempt_at<=now()`;

export const completedBundleSectionsSQL = `(SELECT count(*)::int FROM jsonb_array_elements(j.sections) s
  WHERE coalesce(s->'repairReasons','{}'::jsonb)='{}'::jsonb)`;

export const historicalAdvancedSQL = `(j.archived_advanced AND j.result IS NOT NULL)`;

export function paidAssessmentGenerationSQL(bundle: boolean) {
  return `CASE
    ${
      bundle
        ? `WHEN ${historicalAdvancedSQL} THEN 'completed'
    WHEN j.result IS NOT NULL AND NOT ${verifiedPerspectiveSQL("j")} THEN 'interrupted'
    WHEN j.result IS NOT NULL AND NOT ${releasedBundleSQL("j.order_id")} THEN 'reviewing'`
        : ""
    }
    WHEN j.result IS NOT NULL THEN 'completed'
    WHEN ${exhaustedPaidAssessmentSQL(bundle)} THEN 'interrupted'
    WHEN j.last_error IS NOT NULL OR (j.attempts>${bundle ? "0" : "j.retry_offset"} AND j.next_attempt_at<=now()) THEN 'retrying'
    WHEN (j.attempts>${bundle ? "0" : "j.retry_offset"} AND j.next_attempt_at>now())${bundle ? " OR jsonb_array_length(j.sections)>0 OR jsonb_array_length(j.visual_evidence)>0" : ""} THEN 'reviewing'
    ELSE 'queued' END`;
}
