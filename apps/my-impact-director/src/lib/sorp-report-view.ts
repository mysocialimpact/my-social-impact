import type { Identity } from "./auth";
import { query } from "./db";
import { getReview, reviewAccess } from "./reviews";
import { availableFreePerspectives } from "./snapshot-choice";
import { publication, identity as methods, brief } from "./publication";
import type { ReviewResult } from "./pipeline";
import { purchasedReports } from "./paid-assessments";
import { assessmentStripeConfig } from "./assessment-stripe";
import { assessmentAccess } from "./assessment-orders";
import { assessmentTiers } from "./assessment-pricing";
import { customerHumanReview } from "./human-review";
import { AppError } from "./security";
import { z } from "zod";

const frameworks = z.enum(["claims", "excellence", "report"]);
function resultView(
  result: ReviewResult,
  framework: z.infer<typeof frameworks>,
  compact: boolean,
) {
  const view = publication(result, framework);
  return {
    overall: view.overall,
    withheld: view.withheld,
    verdict: compact ? result.actions.summary : view.verdict,
    note: methods[framework].note,
    priorities: compact ? [] : view.priorities,
    pillars: view.pillars.map((p) => ({
      name: p.name,
      rating: p.rating,
      insight: compact ? "" : p.insight,
      insightPages: compact ? [] : p.insightPages,
    })),
    strengths: compact
      ? []
      : result.actions.strengths.slice(0, 3).map((v) => brief(v)),
    opportunities: compact
      ? []
      : result.actions.opportunities.slice(0, 3).map((v) => brief(v)),
  };
}
export async function sorpReportView(user: Identity, id: string) {
  // An owner/grant lookup precedes every sibling, receipt and result query.
  const r = await getReview(user, id);
  const siblings = await query(
    "SELECT id,framework,status,(result->'scores'->framework IS NOT NULL) AS has_result FROM director.reviews WHERE report_id=$1 AND framework IN ('claims','excellence','report') ORDER BY created_at DESC",
    [r.report_id],
  );
  const [ingestion] = await query(
    "SELECT id,status,error_message AS error FROM director.reviews WHERE report_id=$1 AND framework='document'",
    [r.report_id],
  );
  const snapshot = r.commercial_model === "snapshot_v1",
    framework = frameworks.safeParse(r.framework);
  const result = r.result as ReviewResult | null;
  const availablePerspectives =
    r.framework === "document" && snapshot
      ? await availableFreePerspectives(user, String(r.report_id))
      : [];
  const full = await reviewAccess(user, r);
  const assessed =
    r.status === "complete" &&
    framework.success &&
    result?.scores[framework.data];
  const summary =
    assessed && result && framework.success
      ? resultView(result, framework.data, snapshot || !full)
      : null;
  const legacyResults =
    !r.framework && r.status === "complete" && result && full
      ? frameworks.options.flatMap((f) =>
          result.scores[f]
            ? [{ framework: f, view: resultView(result, f, false) }]
            : [],
        )
      : [];
  const config = user.emailVerified ? assessmentStripeConfig(true) : null;
  const purchases = config ? await purchasedReports(user, id, config) : [];
  const human =
    config && purchases.length ? await customerHumanReview(user.id, id) : null;
  let access: Awaited<ReturnType<typeof assessmentAccess>> | undefined;
  if (assessed && config && snapshot) {
    try {
      access = await assessmentAccess(user, id, true);
    } catch (e) {
      if (!(e instanceof AppError && [403, 404].includes(e.status))) throw e;
    }
  }
  const pricePolicy = access?.pricePolicy;
  const levels = ["everyday", ...assessmentTiers];
  return {
    id: r.id,
    title: r.title,
    status: r.status,
    framework: r.framework,
    error: r.error_message,
    ingestion,
    siblings,
    result: summary,
    legacyResults,
    availablePerspectives,
    purchases,
    human,
    verified: user.emailVerified === true,
    offers: pricePolicy
      ? assessmentTiers
          .filter(
            (t) =>
              pricePolicy.available[t] &&
              (t !== "human" || access?.booking) &&
              levels.indexOf(t) > levels.indexOf(access?.level || "everyday"),
          )
          .map((tier) => ({
            tier,
            suggestedPence: pricePolicy.suggested[tier],
            minimumPence: pricePolicy.minimum[tier],
          }))
      : [],
  };
}
