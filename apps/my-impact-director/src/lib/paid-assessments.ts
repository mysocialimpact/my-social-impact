import { releaseRehearsalReview } from "./release-rehearsal";
import { paidReasoning } from "./paid-model";
import { loadPaidPageRenders } from "./paid-page-renders";
import { assessmentBudget } from "./assessment-limits";
import { QualityError } from "./paid-quality";
import { releasedBundleSQL } from "./paid-release";
import type { Processing } from "./review-timing";
import {
  paidPerspectiveScores,
  type PaidPerspectiveScores,
} from "./paid-perspective-scores";
import {
  ARCHIVED_DESIGN_VERSION,
  isVisualFirstReport,
  REPORT_VERSION,
} from "./report-methodology";
import {
  designIntelligence,
  originalDesignIntelligence,
  paidIntelligence,
} from "./assessment-intelligence";
import { analyseBundleStep, type BundleStage } from "./bundle-analysis";
import { readCommercialPolicy } from "./commercial-policy";
import {
  earnedAssessmentOrder,
  founderAssessmentAccount,
  founderAssessmentOrder,
} from "./assessment-entitlement-sql";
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
import { criteria, frameworkNames, VERSION, type Framework } from "./rubric";
import { AppError, dailyUsageCost, recordUsageCost } from "./security";
import {
  assessmentProgressDetail,
  exhaustedPaidAssessmentSQL,
  paidAssessmentGenerationSQL,
  paidStopSQL,
  type StopReason,
  historicalAdvancedSQL,
  completedBundleSectionsSQL,
  type AssessmentGeneration,
} from "./paid-assessment-progress";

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
  methodologyVersion?: string;
  claimAnalysis?: {
    claim: { page: number; quote: string };
    criterionIds: string[];
    support: { page: number; quote: string }[];
    adequacy: "supported" | "partial" | "insufficient" | "contradicted";
    proportionality: string;
    limitation: string;
    suggestion: string;
  }[];
  quality?: { version: string; overall: number | null; coverage: number };
  headline?: string;
  strength?: string;
  weakness?: string;
  designAudit?: {
    independentReview?: Omit<
      import("./art-director").ArtReview,
      "observations"
    >;
    scoringPages?: number[];
    detailCropPages?: number[];
    initialScores?: { id: string; score: number | null }[];
    corrections?: import("./art-director").ArtAudit["changes"];
    contradictions?: string[];
    resolutions?: import("./art-director").ArtAudit["resolutions"];
    requiredPages: number[];
    observations: { page: number; readable: boolean; description: string }[];
    inspectedPages: number[];
    reexaminedPages?: number[];
    totalPages: number;
    editorial: import("./report-verdict").EditorialVerdict;
  };
  summary: string;
  sections: Array<{
    principle: string;
    inspectedPages?: number[];
    recoveredPages?: number[];
    repairReasons?: Record<string, string>;
    repairedCriteria?: string[];
    challengedCriteria?: string[];
    challengeRound?: number;
    criteria?: Array<{
      status?: import("./assessment").Criterion["status"];
      limitation?: string | null;
      id: string;
      question: string;
      score: number | null;
      rationale: string;
      anchorReason?: string;
      confidence?: "high" | "medium" | "low";
      improvement?: string;
      visualPages: number[];
      evidence: { page: number; quote: string }[];
    }>;
    priority?: number;
    challenge?: string;
    example?: string;
    finding: string;
    uncertainty: string;
    action: string;
    evidence: { page: number; quote: string }[];
  }>;
};
export type PurchasedReport = {
  orderId?: string;
  sourceTier?: "advanced" | "ultimate" | "human";
  methodologyVersion?: string | null;
  completedAt?: string | null;
  generation?: AssessmentGeneration;
  completedSections?: number | null;
  founder?: boolean;
  historical?: boolean;
  qualityHold?: boolean;
  stopReason?: StopReason | null;
  processing?: Processing;
  scores?: PaidPerspectiveScores | null;
  framework?: Framework;
  tier: "advanced" | "ultimate";
  status: "ready" | "preparing" | "needs_help";
  result: PaidReport | null;
  model: string | null;
};

export async function purchasedReports(
  user: Identity,
  review: string,
  config: AssessmentStripeConfig | null,
) {
  type JobStatus = PurchasedReport & {
    milestone: string | null;
    started: string;
    activity: string;
    generation: AssessmentGeneration;
    completedSections: number | null;
  };
  const checkpoint = (
    perspective: "j.framework" | "NULL::text",
  ) => `j.created_at AS started,
    ${paidStopSQL(perspective === "j.framework")} AS "stopReason",
    CASE WHEN j.attempts>0 AND j.last_error IS NULL THEN j.next_attempt_at - interval '${perspective === "j.framework" ? 15 : 5} minutes'
    WHEN j.last_error IS NOT NULL THEN greatest(j.created_at,(SELECT max(c.occurred_at) FROM director.report_ai_costs c
      WHERE c.order_id=o.id AND c.perspective IS NOT DISTINCT FROM ${perspective})) ELSE j.next_attempt_at END AS activity`;
  const reports = await query<JobStatus>(
    `SELECT CASE WHEN o.tier='human' THEN 'ultimate' ELSE o.tier END AS tier, o.id AS "orderId", (${founderAssessmentOrder}) AS founder, j.result, j.model, o.framework, o.tier AS "sourceTier",v.version AS "methodologyVersion",
    (CASE WHEN j.result IS NOT NULL THEN (SELECT max(c.occurred_at) FROM director.report_ai_costs c WHERE c.order_id=o.id) END) AS "completedAt",NULL::int AS "completedSections", NULL::text AS milestone,
    ${checkpoint("NULL::text")},false AS historical,
    ${paidAssessmentGenerationSQL(false)} AS generation,
    CASE WHEN j.result IS NOT NULL THEN 'ready' WHEN ${exhaustedPaidAssessmentSQL(false)} THEN 'needs_help' ELSE 'preparing' END AS status
    FROM director.paid_assessments j JOIN director.assessment_orders o ON j.order_id=o.id JOIN director.reviews v ON v.id=j.review_id
    JOIN director.reports r ON r.id=o.report_id
    WHERE o.owner_id=$1 AND (
      (j.review_id=$2 AND o.stripe_account=$3 AND o.livemode=$4) OR
      ($5 AND ${founderAssessmentOrder} AND EXISTS (
        SELECT 1 FROM director.reviews v WHERE v.id=$2 AND v.report_id=o.report_id AND v.framework=o.framework
      ))
    )
    AND r.expires_at>now() AND ${earnedAssessmentOrder}
    UNION ALL
    SELECT CASE WHEN o.tier='human' THEN 'ultimate' ELSE o.tier END AS tier, o.id AS "orderId", (${founderAssessmentOrder}) AS founder,j.result,j.model,j.framework,o.tier AS "sourceTier", j.methodology_version AS "methodologyVersion",
    (CASE WHEN j.result IS NOT NULL THEN j.next_attempt_at END) AS "completedAt",${completedBundleSectionsSQL} AS "completedSections",
    CASE WHEN j.framework='report' AND j.result IS NULL THEN CASE
      WHEN j.compact_checkpoint#>'{calibrated,findings}' IS NOT NULL THEN 'All 25 design findings saved. Final visual checks remain.'
      WHEN j.compact_checkpoint#>'{calibrated,director}' IS NOT NULL THEN 'Editorial review saved. Next we check the 25 design criteria.'
      WHEN jsonb_array_length(j.visual_evidence)>0 THEN
        (SELECT count(distinct entry->>'page') FROM jsonb_array_elements(j.visual_evidence) entry WHERE entry->>'readable'='true')::text || ' of ' || jsonb_array_length(r.pages)::text || ' pages inspected and saved.'
      END END AS milestone,
    ${checkpoint("j.framework")},
    ${historicalAdvancedSQL} AS historical,
    ${paidAssessmentGenerationSQL(true)} AS generation,
    CASE WHEN j.result IS NOT NULL THEN 'ready' WHEN ${exhaustedPaidAssessmentSQL(true)} THEN 'needs_help' ELSE 'preparing' END AS status
    FROM director.paid_perspectives j JOIN director.assessment_orders o ON o.id=j.order_id
    JOIN director.reviews v ON v.report_id=o.report_id JOIN director.reports r ON r.id=v.report_id
    WHERE o.owner_id=$1 AND v.id=$2 AND ((o.stripe_account=$3 AND o.livemode=$4) OR ($5 AND ${founderAssessmentOrder}))
    AND r.expires_at>now() AND ${earnedAssessmentOrder}
    ORDER BY tier DESC, framework`,
    [user.id, review, config?.account, config?.live, user.founder],
  );
  return reports.map(
    ({ started, activity, milestone, ...report }): PurchasedReport => {
      if (
        !report.historical &&
        report.completedSections !== null &&
        report.generation !== "completed"
      ) {
        report.qualityHold =
          report.result !== null && report.generation === "interrupted";
        report.status =
          report.generation === "interrupted" ? "needs_help" : "preparing";
        report.result = null;
        report.completedAt = null;
      }
      const message = assessmentProgressDetail(
        report.generation,
        report.completedSections,
        report.framework,
      );
      if (report.status === "preparing" && message) {
        report.processing = {
          startedAt: started,
          lastActivityAt: activity,
          checkedAt: Date.now(),
          message: milestone
            ? report.generation === "retrying"
              ? milestone + " " + message
              : milestone
            : message,
          timing: null,
        };
      }
      return report.framework && report.result
        ? {
            ...report,
            scores: paidPerspectiveScores(report.framework, report.result),
          }
        : report;
    },
  );
}

export async function retryPaidAssessment(
  user: Identity,
  orderId: string,
  framework: Framework,
) {
  const config = assessmentStripeConfig(true);
  await transaction(async (client) => {
    const {
      rows: [order],
    } = await client.query<{ bundle: boolean }>(
      `SELECT o.bundle FROM director.assessment_orders o
       JOIN director.reports r ON r.id=o.report_id
       WHERE o.id=$1 AND o.owner_id=$2 AND r.expires_at>now()
       AND ((o.stripe_account=$3 AND o.livemode=$4) OR ($5 AND ${founderAssessmentOrder}))
       AND (o.bundle OR o.framework=$6) AND ${earnedAssessmentOrder}
       FOR UPDATE OF o`,
      [
        orderId,
        user.id,
        config?.account,
        config?.live,
        user.founder,
        framework,
      ],
    );
    if (!order) throw new AppError(404, "This assessment is unavailable.");
    const bundle = order.bundle;
    const { rowCount } = await client.query(
      `UPDATE director.${bundle ? "paid_perspectives" : "paid_assessments"} j
       SET ${bundle ? "attempts=0" : "retry_offset=attempts"},last_error=NULL,next_attempt_at=now()
       WHERE j.order_id=$1 ${bundle ? "AND j.framework=$2" : ""} AND j.result IS NULL
       AND coalesce(j.last_error,'') NOT LIKE 'FOUNDER_PAUSED%'
       AND coalesce(j.last_error,'') NOT IN ('ASSESSMENT_COST_LIMIT','ASSESSMENT_RETRY_LIMIT','ASSESSMENT_CALL_LIMIT','AI_TIMEOUT','AI_STREAM_INTERRUPTED')
       AND ${exhaustedPaidAssessmentSQL(bundle)}`,
      bundle ? [orderId, framework] : [orderId],
    );
    if (!rowCount)
      throw new AppError(
        409,
        "This assessment is already queued or has finished. Refresh its status.",
      );
  });
}

type Job = {
  order_id: string;
  attempts: number;
  retry_offset: number;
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

// Serialize only claim selection. The provider call runs outside the
// transaction, with a durable lease on its individual checkpoint.
async function claimPaidJob<T extends Record<string, unknown>>(
  sql: string,
  args: unknown[],
) {
  return transaction(async (client) => {
    await client.query(
      "SELECT pg_advisory_xact_lock(hashtext('director.paid-worker-capacity'))",
    );
    const {
      rows: [capacity],
    } = await client.query<{ active: number }>(
      `SELECT ((SELECT count(*) FROM director.paid_assessments WHERE result IS NULL AND attempts>retry_offset AND last_error IS NULL AND next_attempt_at>now())
             +(SELECT count(*) FROM director.paid_perspectives WHERE result IS NULL AND attempts>0 AND last_error IS NULL AND next_attempt_at>now()))::int AS active`,
    );
    if (capacity.active >= 3) return undefined;
    return (await client.query<T>(sql, args)).rows[0];
  });
}

export async function processAssessmentQueue(orderId?: string) {
  // Allow 45s for dispatch and up to 630s for a compact assessment. The
  // remaining 125s cover checkout, PDF preparation and durable writes. The
  // lease outlives the entire function so a cron cannot duplicate a live job.
  const deadline = Date.now() + 45_000;
  const lanes = await Promise.allSettled(
    Array.from({ length: 3 }, async () => {
      let processed = 0;
      while (Date.now() < deadline && (await processPaidAssessment(orderId)))
        processed++;
      return processed;
    }),
  );
  for (const lane of lanes)
    if (lane.status === "rejected")
      console.error("Paid worker lane failed", lane.reason);
  return lanes.reduce(
    (total, lane) => total + (lane.status === "fulfilled" ? lane.value : 0),
    0,
  );
}

export async function processPaidAssessment(orderId?: string) {
  const rehearsal = releaseRehearsalReview();
  if (rehearsal) {
    if (!orderId) return false;
    const [allowed] = await query(
      `SELECT id FROM director.assessment_orders WHERE id=$1 AND review_id=$2
       AND ai_budget_usd=2 AND tier='ultimate' AND stripe_account=$3 AND NOT livemode`,
      [orderId, rehearsal, founderAssessmentAccount],
    );
    if (!allowed) return false;
  }
  const config = assessmentStripeConfig(true);
  if (process.env.REVIEWS_ENABLED !== "true" || !process.env.OPENAI_API_KEY)
    return false;
  const policy = await readCommercialPolicy();
  if ((await dailyUsageCost()) >= policy.dailyBudgetUsd) return false;
  const job = await claimPaidJob<Job>(
    `WITH candidate AS (
     SELECT j.order_id,o.tier,o.framework,v.version,r.pages,v.findings FROM director.paid_assessments j
     JOIN director.assessment_orders o ON o.id=j.order_id JOIN director.reviews v ON v.id=j.review_id
     JOIN director.reports r ON r.id=v.report_id
     WHERE ($3::uuid IS NULL OR j.order_id=$3) AND j.result IS NULL AND j.attempts<j.retry_offset+5 AND j.next_attempt_at<=now() AND r.expires_at>now()
     AND ((o.stripe_account=$1 AND o.livemode=$2) OR (${founderAssessmentOrder})) AND ${earnedAssessmentOrder}
     ORDER BY j.next_attempt_at,j.order_id FOR UPDATE OF j SKIP LOCKED LIMIT 1)
    UPDATE director.paid_assessments j SET attempts=attempts+1,next_attempt_at=now()+interval '5 minutes',last_error=NULL
    FROM candidate c WHERE j.order_id=c.order_id RETURNING c.*,j.attempts,j.retry_offset`,
    [config?.account, config?.live, orderId ?? null],
  );
  if (!job) return processBundleStep(config, policy, orderId);
  let usage: Usage | undefined;
  try {
    const result = await assessmentBudget.run(
      { kind: "followup", id: job.order_id, step: "summary" },
      () =>
        generateAssessmentFollowUp(job, (value) => {
          usage = value;
        }),
    );
    await transaction(async (client) => {
      await recordAttemptCost(client, job, usage);
      const saved = await client.query(
        `UPDATE director.paid_assessments SET result=$3,model=$4,last_error=NULL
       WHERE order_id=$1 AND attempts=$2 AND result IS NULL`,
        [job.order_id, job.attempts, JSON.stringify(result), usage!.model],
      );
      if (saved.rowCount)
        await client.query(
          "INSERT INTO director.audit(actor_id,action,resource_id,event_key,metadata) SELECT owner_id,CASE WHEN stripe_account='founder-test' THEN 'founder-assessment-fulfilled' ELSE 'commercial-fulfilled' END,review_id::text,CASE WHEN stripe_account='founder-test' THEN 'founder-assessment-fulfilled:' ELSE 'commercial-fulfilled:' END||id,jsonb_build_object('order',id,'framework',framework,'target',tier) FROM director.assessment_orders WHERE id=$1 AND (livemode OR stripe_account='founder-test') AND state='paid' ON CONFLICT(event_key) DO NOTHING",
          [job.order_id],
        );
    });
  } catch (error) {
    if (error instanceof AIError) usage ??= error.usage;
    const delay = Math.max(
      60 * (job.attempts - job.retry_offset),
      error instanceof AIError ? error.retryAfterSeconds || 0 : 0,
    );
    await transaction(async (client) => {
      await recordAttemptCost(client, job, usage);
      await client.query(
        `UPDATE director.paid_assessments SET last_error=$3, attempts=CASE WHEN $5 THEN retry_offset+5 ELSE attempts END,next_attempt_at=now()+make_interval(secs=>CASE WHEN $5 THEN 0 ELSE $4 END)
      WHERE order_id=$1 AND attempts=$2 AND result IS NULL`,
        [
          job.order_id,
          job.attempts,
          error instanceof AIError ? error.code : "ASSESSMENT_RETRY",
          delay,
          error instanceof AIError && !error.retryable,
        ],
      );
    });
  } finally {
    if (usage) await recordUsageCost(usage.cost);
  }
  return true;
}

async function processBundleStep(
  config: AssessmentStripeConfig | null,
  policy: Awaited<ReturnType<typeof readCommercialPolicy>>,
  orderId?: string,
) {
  type BundleJob = Parameters<typeof analyseBundleStep>[0] & {
    order_id: string;
    attempts: number;
    intelligence_config: { protocol?: string } | null;
    generation: number;
    queue_ms: number;
  };
  const job = await claimPaidJob<BundleJob>(
    `WITH pending AS (
      SELECT j.order_id,j.framework,o.tier,(o.compact_engine AND o.tier='ultimate') AS compact,j.compact_checkpoint AS checkpoint,r.report_context,r.id::text AS "reportId",r.pages,j.last_error AS "previousError", greatest(0,extract(epoch FROM now()-j.next_attempt_at)*1000)::int AS queue_ms
      FROM director.paid_perspectives j JOIN director.assessment_orders o ON o.id=j.order_id
      JOIN director.reports r ON r.id=j.report_id
      WHERE ($5::uuid IS NULL OR j.order_id=$5) AND j.result IS NULL AND j.attempts<5 AND j.next_attempt_at<=now() AND r.expires_at>now()
        AND ((o.stripe_account=$1 AND o.livemode=$2) OR (${founderAssessmentOrder})) AND ${earnedAssessmentOrder}
      ORDER BY j.next_attempt_at,j.order_id,j.framework LIMIT 1 FOR UPDATE OF j SKIP LOCKED)
    UPDATE director.paid_perspectives j SET attempts=attempts+1,generation=generation+1,next_attempt_at=now()+interval '15 minutes',last_error=NULL,
      requested_model=CASE WHEN j.framework='report' AND p.compact AND
        (j.methodology_version=$6 OR (j.methodology_version IS NULL AND j.generation=0))
        THEN $8 ELSE coalesce(requested_model,CASE WHEN p.tier='advanced' THEN $3 ELSE $4 END) END,
      methodology_version=coalesce(j.methodology_version,CASE WHEN j.framework<>'report' THEN $9
        WHEN p.compact AND j.generation=0 THEN $6 ELSE $7 END)
    FROM pending p WHERE j.order_id=p.order_id AND j.framework=p.framework RETURNING p.*,j.sections,j.visual_evidence AS "visualEvidence",
      j.requested_model,j.attempts,j.generation,j.methodology_version,j.intelligence_config`,
    [
      config?.account,
      config?.live,
      policy.advancedModel,
      policy.ultimateModel,
      orderId ?? null,
      REPORT_VERSION,
      ARCHIVED_DESIGN_VERSION,
      designIntelligence.scoring.model,
      VERSION,
    ],
  );
  if (!job) return false;
  const visualFirst =
    job.framework === "report" &&
    isVisualFirstReport(job.methodology_version ?? undefined);
  const intelligence = job.intelligence_config ?? {
    ...(visualFirst && job.generation > 1
      ? originalDesignIntelligence
      : paidIntelligence(
          job.framework,
          job.tier,
          job.requested_model,
          !!job.compact,
          visualFirst,
        )),
    revision: process.env.VERCEL_GIT_COMMIT_SHA ?? null,
  };
  if (!job.intelligence_config && job.generation === 1)
    await query(
      `UPDATE director.paid_perspectives SET intelligence_config=coalesce(intelligence_config,$4::jsonb)
     WHERE order_id=$1 AND framework=$2 AND generation=$3`,
      [
        job.order_id,
        job.framework,
        job.generation,
        JSON.stringify(intelligence),
      ],
    );
  let usage: Usage | undefined;
  let preparationMs: number | undefined;
  let providerStarted: number | undefined;
  let stage: BundleStage | undefined;
  let completed: Awaited<ReturnType<typeof analyseBundleStep>> | undefined;
  let failure: unknown;
  try {
    const run = {
      kind: job.compact ? ("ultimate" as const) : ("bundle" as const),
      id: job.order_id,
      step: String(job.framework),
    };
    const loadPdf = async () => {
      const [source] = await query<{ file_bytes: Buffer | null }>(
        "SELECT file_bytes FROM director.reports WHERE id=$1 AND expires_at>now()",
        [job.reportId],
      );
      return source?.file_bytes ?? null;
    };
    completed = await assessmentBudget.run(run, () =>
      analyseBundleStep(
        {
          ...job,
          batch: job.attempts === 1,
          designProtocol: intelligence.protocol,
          retainClaimAnalysis:
            intelligence.protocol === "paid-claims-evidence-1.1.0" &&
            (job.generation === 1 || !!job.intelligence_config),
          loadPdf,
          loadImages: job.compact
            ? (pages) => loadPaidPageRenders(job.reportId!, pages, loadPdf)
            : undefined,
        },
        (u) => {
          usage = u;
        },
        (ms) => {
          preparationMs = ms;
          providerStarted = Date.now();
        },
        (value) => {
          stage = value;
          if (job.compact && value.name === "visual_evidence")
            run.step = [job.framework, value.name, value.group].join(":");
          else if (
            visualFirst &&
            value.name === "visual_director" &&
            intelligence.protocol === designIntelligence.protocol
          )
            run.step = "report:visual_brief";
          else if (
            visualFirst &&
            value.name !== "scoring" &&
            value.name !== "criterion_repair"
          )
            run.step = [job.framework, value.name].join(":");
          else if (!job.compact)
            run.step = [job.framework, value.name, ...value.items].join(":");
        },
      ),
    );
  } catch (error) {
    failure = error;
    if (error instanceof AIError) usage ??= error.usage;
  }
  const errorCode = !completed
    ? failure instanceof AIError || failure instanceof QualityError
      ? failure.code
      : failure instanceof Error && failure.name === "TimeoutError"
        ? "AI_TIMEOUT"
        : "ASSESSMENT_RETRY"
    : null;
  const interrupted =
    errorCode === "AI_TIMEOUT" || errorCode === "AI_STREAM_INTERRUPTED";
  if (errorCode)
    console.warn("Paid assessment stage stopped", {
      framework: job.framework,
      stage: stage?.name,
      generation: job.generation,
      errorCode,
      responseId: usage?.responseId,
      outputTokens: usage?.outputTokens,
    });
  const elapsed =
    interrupted && providerStarted ? Date.now() - providerStarted : null;
  const recordedUsage =
    usage && usage.inputTokens + usage.outputTokens > 0 ? usage : undefined;
  await transaction(async (client) => {
    await client.query(
      `WITH cost AS (
      INSERT INTO director.report_ai_costs(event_key,owner_id,report_id,order_id,occurred_at,cost_usd,incomplete,perspective,model,input_tokens,output_tokens,cached_input_tokens,duration_ms,preparation_ms,queue_ms,reasoning_effort,error_code,stage,response_id,reasoning_tokens,work_items,retry_reason,validation_issues)
      SELECT $1,owner_id,report_id,id,now(),$3,$3::numeric IS NULL,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19 FROM director.assessment_orders WHERE id=$2 AND owner_id IS NOT NULL
      ON CONFLICT DO NOTHING RETURNING order_id,cost_usd)
      UPDATE director.assessment_orders o SET processing_cost_usd=coalesce(o.processing_cost_usd,0)+c.cost_usd
      FROM cost c WHERE o.id=c.order_id AND c.cost_usd IS NOT NULL`,
      [
        `bundle:${job.order_id}:${job.framework}:${job.generation}`,
        job.order_id,
        recordedUsage?.cost ?? null,
        job.framework,
        usage?.model ??
          (interrupted ? (stage?.model ?? job.requested_model) : null),
        recordedUsage?.inputTokens ?? null,
        recordedUsage?.outputTokens ?? null,
        recordedUsage?.cachedInputTokens ?? null,
        usage?.duration ?? elapsed,
        preparationMs ?? null,
        job.queue_ms,
        stage?.reasoning ?? paidReasoning(job.requested_model, job.tier),
        errorCode,
        stage?.name ?? null,
        usage?.responseId || null,
        recordedUsage?.reasoningTokens ?? null,
        stage?.items ?? null,
        completed?.retryReason ??
          errorCode ??
          stage?.retryReason ??
          (job.attempts > 1 || stage?.name === "criterion_repair"
            ? job.previousError
            : null),
        completed?.issues ?? null,
      ],
    );
    const key = [job.order_id, job.framework, job.generation];
    if (!completed) {
      const delay = Math.max(
        60 * job.attempts,
        failure instanceof AIError ? (failure.retryAfterSeconds ?? 0) : 0,
      );
      await client.query(
        `UPDATE director.paid_perspectives SET last_error=$4,next_attempt_at=now()+make_interval(secs=>CASE WHEN $6 OR attempts>=5 THEN 0 ELSE $5::integer END), attempts=CASE WHEN $6 THEN 5 ELSE attempts END
        WHERE order_id=$1 AND framework=$2 AND generation=$3 AND result IS NULL`,
        [
          ...key,
          errorCode,
          delay,
          interrupted ||
            ((failure instanceof AIError || failure instanceof QualityError) &&
              !failure.retryable),
        ],
      );
      return;
    }
    // Serialize completion of sibling perspectives so exactly one event is emitted for the whole package.
    if (completed.result)
      await client.query(
        "SELECT id FROM director.assessment_orders WHERE id=$1 FOR UPDATE",
        [job.order_id],
      );
    const saved = await client.query(
      `UPDATE director.paid_perspectives SET compact_checkpoint=$11,last_error=$8,attempts=CASE WHEN $12 THEN 5 WHEN $9 THEN attempts ELSE 0 END,
      next_attempt_at=now()+make_interval(secs=>CASE WHEN $9 AND attempts<5 THEN 60*attempts ELSE 0 END),model=coalesce($4,model),
      sections=$5::jsonb,result=$6,methodology_version=coalesce(methodology_version,$7),visual_evidence=visual_evidence||$10::jsonb,
      founder_claim_analysis=coalesce(founder_claim_analysis,$13::jsonb)
      WHERE order_id=$1 AND framework=$2 AND generation=$3 AND result IS NULL`,
      [
        ...key,
        usage?.model ?? null,
        JSON.stringify(completed.sections ?? job.sections),
        completed.result
          ? JSON.stringify({ ...completed.result, claimAnalysis: undefined })
          : null,
        job.methodology_version ??
          (job.framework === "report" ? ARCHIVED_DESIGN_VERSION : VERSION),
        completed.held
          ? "ASSESSMENT_RETRY_LIMIT"
          : completed.retry
            ? (completed.retryReason ?? "QA_NO_PROGRESS")
            : null,
        !!completed.retry,
        JSON.stringify(completed.observations ?? []),
        completed.checkpoint ? JSON.stringify(completed.checkpoint) : null,
        !!completed.held,
        completed.result?.claimAnalysis
          ? JSON.stringify(completed.result.claimAnalysis)
          : null,
      ],
    );
    if (saved.rowCount && completed.result)
      await client.query(
        `INSERT INTO director.audit(actor_id,action,resource_id,event_key,metadata)
       SELECT o.owner_id,CASE WHEN ${founderAssessmentOrder} THEN 'founder-assessment-fulfilled' ELSE 'commercial-fulfilled' END,o.review_id::text,CASE WHEN ${founderAssessmentOrder} THEN 'founder-assessment-fulfilled:' ELSE 'commercial-fulfilled:' END||o.id,jsonb_build_object('order',o.id,'bundle',true,'target',o.tier)
       FROM director.assessment_orders o WHERE o.id=$1 AND ${earnedAssessmentOrder}
       AND ((o.livemode AND o.tier<>'human') OR (${founderAssessmentOrder})) AND ${releasedBundleSQL("o.id")}
       ON CONFLICT(event_key) DO NOTHING`,
        [job.order_id],
      );
  });
  if (usage) await recordUsageCost(usage.cost);
  return true;
}
