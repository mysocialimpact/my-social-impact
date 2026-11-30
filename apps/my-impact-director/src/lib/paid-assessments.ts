import { assessmentUpgradeModels } from "./assessment-pricing";
import { z } from "zod";
import type { Identity } from "./auth";
import type { Page } from "./assessment";
import { AIError, structured, type Usage } from "./ai";
import {
  assessmentStripeConfig,
  type AssessmentStripeConfig,
} from "./assessment-stripe";
import { query, transaction } from "./db";
import { sourcePassages } from "./passages";
import { criteria, frameworkNames, type Framework } from "./rubric";
import { dailyUsageCost, recordUsageCost } from "./security";

const generated = z
  .object({
    summary: z.string().min(30).max(3000),
    sections: z
      .array(
        z
          .object({
            principle: z.string(),
            finding: z.string().min(30).max(3000),
            uncertainty: z.string().min(8).max(1600),
            action: z.string().min(12).max(1600),
            sourceIds: z.array(z.string()).min(1).max(4),
          })
          .strict(),
      )
      .length(5),
  })
  .strict();

export type PaidReport = {
  summary: string;
  sections: Array<{
    principle: string;
    finding: string;
    uncertainty: string;
    action: string;
    evidence: { page: number; quote: string }[];
  }>;
};
export type PurchasedReport = {
  tier: "advanced" | "ultimate";
  status: "ready" | "preparing" | "needs_help";
  result: PaidReport | null;
  model: string | null;
};

// An upgrade can have been partly paid by an earlier order. Re-evaluate the
// full scope on every read and worker claim, including after a refund or dispute.
const earned = `o.state='paid' AND o.paid_pence>o.refunded_pence+o.blocked_pence AND
  ((o.meeting_state='confirmed' AND o.refunded_pence=0 AND o.blocked_pence=0) OR (o.meeting_at IS NULL AND (SELECT sum(p.paid_pence-p.refunded_pence-p.blocked_pence) FROM director.assessment_orders p
   WHERE p.owner_id=o.owner_id AND p.report_id=o.report_id AND p.framework=o.framework
   AND p.stripe_account=o.stripe_account AND p.livemode=o.livemode AND p.state='paid' AND (p.meeting_at IS NULL OR p.meeting_state='confirmed')) >= o.list_pence))`;

export function purchasedReports(
  user: Identity,
  review: string,
  config: AssessmentStripeConfig,
) {
  return query<PurchasedReport>(
    `SELECT CASE WHEN o.tier='human' THEN 'ultimate' ELSE o.tier END AS tier, j.result, j.model,
    CASE WHEN j.result IS NOT NULL THEN 'ready' WHEN j.attempts>=5 AND j.next_attempt_at<=now() THEN 'needs_help' ELSE 'preparing' END AS status
    FROM director.paid_assessments j JOIN director.assessment_orders o ON j.order_id=o.id
    JOIN director.reports r ON r.id=o.report_id
    WHERE o.owner_id=$1 AND j.review_id=$2 AND o.stripe_account=$3 AND o.livemode=$4
    AND r.expires_at>now() AND ${earned} ORDER BY o.list_pence DESC`,
    [user.id, review, config.account, config.live],
  );
}

type Job = {
  order_id: string;
  attempts: number;
  tier: PurchasedReport["tier"];
  framework: Framework;
  version: string;
  pages: Page[];
  findings: unknown;
};
export async function processPaidAssessment() {
  const config = assessmentStripeConfig(true);
  if (
    !config ||
    process.env.REVIEWS_ENABLED !== "true" ||
    !process.env.OPENAI_API_KEY ||
    (await dailyUsageCost()) >= 20
  )
    return false;
  const [job] = await query<Job>(
    `WITH candidate AS (
     SELECT j.order_id,o.tier,o.framework,v.version,r.pages,v.findings FROM director.paid_assessments j
     JOIN director.assessment_orders o ON o.id=j.order_id JOIN director.reviews v ON v.id=j.review_id
     JOIN director.reports r ON r.id=v.report_id
     WHERE j.result IS NULL AND j.attempts<5 AND j.next_attempt_at<=now() AND r.expires_at>now()
     AND o.stripe_account=$1 AND o.livemode=$2 AND ${earned}
     ORDER BY j.next_attempt_at,j.order_id FOR UPDATE OF j SKIP LOCKED LIMIT 1)
    UPDATE director.paid_assessments j SET attempts=attempts+1,next_attempt_at=now()+interval '5 minutes',last_error=NULL
    FROM candidate c WHERE j.order_id=c.order_id RETURNING c.*,j.attempts`,
    [config.account, config.live],
  );
  if (!job) return false;
  let usage: Usage | undefined;
  try {
    const passages = sourcePassages(job.pages);
    const rubric = criteria(job.framework, job.version);
    const principles = [...new Set(rubric.map((item) => item.principle))];
    const ultimate = job.tier !== "advanced";
    const response = await structured(
      generated,
      "Reassess this report against its supplied framework. Write one evidence-based section for each of the five named principles in order. Weigh the earlier assessment against the source evidence. Identify an actionable change and the limits of each finding. Select source IDs only from supplied passages. Distinguish conclusions about visual design based on earlier observations from directly read text. " +
        (ultimate
          ? "Investigate conflicting accounts, material counterevidence and plausible alternative explanations. Explain which judgements would change with better evidence."
          : "Closely examine the evidence behind the most important findings and explain what supports or weakens each one."),
      {
        framework: frameworkNames[job.framework],
        rubric,
        earlierFindings: job.findings,
        passages,
      },
      undefined,
      [],
      {
        model: assessmentUpgradeModels[ultimate ? "ultimate" : "advanced"],
        reasoningEffort: ultimate ? "high" : "medium",
        maxOutputTokens: 11000,
      },
    );
    usage = response.usage;
    const byId = new Map(passages.map((p) => [p.id, p]));
    const result: PaidReport = {
      summary: response.data.summary,
      sections: response.data.sections.map(
        ({ sourceIds, ...section }, index) => {
          if (section.principle !== principles[index])
            throw new Error("INVALID_PRINCIPLE");
          const evidence = [...new Set(sourceIds)].map((id) => {
            const passage = byId.get(id);
            if (!passage) throw new Error("INVALID_CITATION");
            return { page: passage.page, quote: passage.quote };
          });
          return { ...section, evidence };
        },
      ),
    };
    await transaction(async (client) => {
      const saved = await client.query(
        `UPDATE director.paid_assessments SET result=$3,model=$4,last_error=NULL
        WHERE order_id=$1 AND attempts=$2 AND result IS NULL RETURNING order_id`,
        [job.order_id, job.attempts, JSON.stringify(result), usage!.model],
      );
      if (saved.rowCount)
        await client.query(
          "UPDATE director.assessment_orders SET processing_cost_usd=COALESCE(processing_cost_usd,0)+$2 WHERE id=$1",
          [job.order_id, usage!.cost],
        );
    });
  } catch (error) {
    if (error instanceof AIError) usage ??= error.usage;
    const delay = Math.max(
      60 * job.attempts,
      error instanceof AIError ? error.retryAfterSeconds || 0 : 0,
    );
    await query(
      `UPDATE director.paid_assessments SET last_error=$3,next_attempt_at=now()+make_interval(secs=>$4)
      WHERE order_id=$1 AND attempts=$2 AND result IS NULL`,
      [
        job.order_id,
        job.attempts,
        error instanceof AIError ? error.code : "ASSESSMENT_RETRY",
        delay,
      ],
    );
  } finally {
    if (usage) await recordUsageCost(usage.cost);
  }
  return true;
}
