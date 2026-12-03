import { earnedAssessmentOrder } from "./assessment-entitlement-sql";
import { assessmentUpgradeModels } from "./assessment-pricing";
import { z } from "zod";
import type { Identity } from "./auth";
import type { Page } from "./assessment";
import { AIError, structured, type Usage } from "./ai";
import {
  assessmentStripeConfig,
  type AssessmentStripeConfig,
} from "./assessment-stripe";
import { query, transaction, type PoolClient } from "./db";
import { sourcePassages } from "./passages";
import { criteria, frameworkNames, type Framework } from "./rubric";
import { dailyUsageCost, recordUsageCost } from "./security";

const followUpSchema = (principles: string[], passageIds: string[]) =>
  z
    .object({
      summary: z.string().min(30).max(3000),
      sections: z
        .array(
          z
            .object({
              principle: z.enum(principles),
              finding: z.string().min(30).max(3000),
              uncertainty: z.string().min(8).max(1600),
              action: z.string().min(12).max(1600),
              sourceIds: z.array(z.enum(passageIds)).min(1).max(4),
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
    AND r.expires_at>now() AND ${earnedAssessmentOrder} ORDER BY o.list_pence DESC`,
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
export async function generateAssessmentFollowUp(
  job: Pick<Job, "tier" | "framework" | "version" | "pages" | "findings">,
  onUsage: (usage: Usage) => void,
) {
  const passages = sourcePassages(job.pages);
  const rubric = criteria(job.framework, job.version);
  const principles = [...new Set(rubric.map((item) => item.principle))];
  const ultimate = job.tier !== "advanced";
  if (!passages.length) throw new Error("NO_READABLE_SOURCE");
  const response = await structured(
    followUpSchema(
      principles,
      passages.map((passage) => passage.id),
    ),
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
  onUsage(response.usage);
  const byId = new Map(passages.map((p) => [p.id, p]));
  const result: PaidReport = {
    summary: response.data.summary,
    sections: response.data.sections.map(({ sourceIds, ...section }, index) => {
      if (section.principle !== principles[index])
        throw new Error("INVALID_PRINCIPLE");
      const evidence = [...new Set(sourceIds)].map((id) => {
        const passage = byId.get(id);
        if (!passage) throw new Error("INVALID_CITATION");
        return { page: passage.page, quote: passage.quote };
      });
      return { ...section, evidence };
    }),
  };
  return result;
}

async function recordAttemptCost(client: PoolClient, job: Job, usage?: Usage) {
  await client.query(
    `WITH attempt AS (
        INSERT INTO director.report_ai_costs(event_key,owner_id,report_id,order_id,occurred_at,cost_usd,incomplete)
        SELECT $1,owner_id,report_id,id,now(),$3,$3::numeric IS NULL FROM director.assessment_orders WHERE id=$2 AND owner_id IS NOT NULL
        ON CONFLICT DO NOTHING RETURNING order_id,cost_usd)
       UPDATE director.assessment_orders o SET processing_cost_usd=coalesce(o.processing_cost_usd,0)+a.cost_usd
       FROM attempt a WHERE o.id=a.order_id AND a.cost_usd IS NOT NULL`,
    [`paid:${job.order_id}:${job.attempts}`, job.order_id, usage?.cost ?? null],
  );
}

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
     AND o.stripe_account=$1 AND o.livemode=$2 AND ${earnedAssessmentOrder}
     ORDER BY j.next_attempt_at,j.order_id FOR UPDATE OF j SKIP LOCKED LIMIT 1)
    UPDATE director.paid_assessments j SET attempts=attempts+1,next_attempt_at=now()+interval '5 minutes',last_error=NULL
    FROM candidate c WHERE j.order_id=c.order_id RETURNING c.*,j.attempts`,
    [config.account, config.live],
  );
  if (!job) return false;
  let usage: Usage | undefined;
  try {
    const result = await generateAssessmentFollowUp(job, (value) => {
      usage = value;
    });
    await transaction(async (client) => {
      await recordAttemptCost(client, job, usage);
      const saved = await client.query(
        `UPDATE director.paid_assessments SET result=$3,model=$4,last_error=NULL
       WHERE order_id=$1 AND attempts=$2 AND result IS NULL`,
        [job.order_id, job.attempts, JSON.stringify(result), usage!.model],
      );
      if (saved.rowCount && config.live)
        await client.query(
          "INSERT INTO director.audit(actor_id,action,resource_id,event_key,metadata) SELECT owner_id,'commercial-fulfilled',review_id::text,'commercial-fulfilled:'||id,jsonb_build_object('order',id,'framework',framework,'target',tier) FROM director.assessment_orders WHERE id=$1 AND livemode AND state='paid' ON CONFLICT(event_key) DO NOTHING",
          [job.order_id],
        );
    });
  } catch (error) {
    if (error instanceof AIError) usage ??= error.usage;
    const delay = Math.max(
      60 * job.attempts,
      error instanceof AIError ? error.retryAfterSeconds || 0 : 0,
    );
    await transaction(async (client) => {
      await recordAttemptCost(client, job, usage);
      await client.query(
        `UPDATE director.paid_assessments SET last_error=$3,next_attempt_at=now()+make_interval(secs=>$4)
      WHERE order_id=$1 AND attempts=$2 AND result IS NULL`,
        [
          job.order_id,
          job.attempts,
          error instanceof AIError ? error.code : "ASSESSMENT_RETRY",
          delay,
        ],
      );
    });
  } finally {
    if (usage) await recordUsageCost(usage.cost);
  }
  return true;
}
