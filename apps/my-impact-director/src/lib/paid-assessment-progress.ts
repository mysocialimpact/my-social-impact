import { verifiedPerspectiveSQL } from "./paid-release";
import type { AssessmentTier } from "./assessment-pricing";
import type { Framework } from "./rubric";

export type AssessmentGeneration =
  "queued" | "reviewing" | "retrying" | "completed" | "interrupted";

// Whitelist customer-safe reasons. Internal errors can include provider details.
export const stopReasons = {
  timeout: [
    "AI response timed out",
    "The AI took too long to return a complete assessment. We stopped to avoid submitting the same work twice.",
  ],
  connection: [
    "Response interrupted",
    "We lost the connection before we could confirm the complete AI response. We stopped to avoid duplicating the work.",
  ],
  visualPayload: [
    "Full-page inspection limit",
    "The complete page images exceed the processing limit for this review. No overall score was published from a reduced set of pages.",
  ],
  budget: [
    "Processing limit reached",
    "Another attempt would exceed our processing budget for this review.",
  ],
  afterTimeout: [
    "Timed out · retry blocked",
    "The AI response timed out. Our spending limit then blocked another attempt.",
  ],
  attempts: [
    "Processing limit reached",
    "We reached our limit for automatic attempts before the assessment could finish.",
  ],
  paused: ["Review paused", "Our team paused processing on this review."],
  checks: [
    "Checks incomplete",
    "This assessment didn’t pass our final checks, so we’ve held back the score.",
  ],
} as const;
export type StopReason = keyof typeof stopReasons;
export function paidStopSQL(bundle: boolean) {
  return `CASE
    WHEN j.result IS NOT NULL THEN ${bundle ? "CASE WHEN NOT " + historicalAdvancedSQL + " AND NOT " + verifiedPerspectiveSQL("j") + " THEN 'checks' END" : "NULL::text"}
    WHEN NOT (${exhaustedPaidAssessmentSQL(bundle)}) THEN NULL
    WHEN j.last_error = 'AI_TIMEOUT' THEN 'timeout'
    WHEN j.last_error = 'AI_STREAM_INTERRUPTED' THEN 'connection'
    WHEN j.last_error = 'ASSESSMENT_COST_LIMIT' AND EXISTS (
      SELECT 1 FROM director.report_ai_costs c WHERE c.order_id=o.id
      AND c.perspective IS NOT DISTINCT FROM ${bundle ? "j.framework" : "NULL::text"} AND c.error_code='AI_TIMEOUT'
    ) THEN 'afterTimeout'
    WHEN j.last_error = 'ASSESSMENT_COST_LIMIT' THEN 'budget'
    WHEN j.last_error = 'VISUAL_PAYLOAD_LIMIT' THEN 'visualPayload'
    WHEN j.last_error IN ('ASSESSMENT_CALL_LIMIT','ASSESSMENT_RETRY_LIMIT') THEN 'attempts'
    WHEN j.last_error LIKE 'FOUNDER_PAUSED%' THEN 'paused'
  END`;
}
export type PaidAssessmentProgress = {
  stopReason?: StopReason | null;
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
    `
        : ""
    }
    WHEN j.result IS NOT NULL THEN 'completed'
    WHEN ${exhaustedPaidAssessmentSQL(bundle)} THEN 'interrupted'
    WHEN j.last_error IS NOT NULL OR (j.attempts>${bundle ? "0" : "j.retry_offset"} AND j.next_attempt_at<=now()) THEN 'retrying'
    WHEN (j.attempts>${bundle ? "0" : "j.retry_offset"} AND j.next_attempt_at>now())${bundle ? " OR jsonb_array_length(j.sections)>0 OR jsonb_array_length(j.visual_evidence)>0" : ""} THEN 'reviewing'
    ELSE 'queued' END`;
}
