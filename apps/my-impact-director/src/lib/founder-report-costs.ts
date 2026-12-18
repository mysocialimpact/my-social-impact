import { releasedBundleSQL, verifiedPerspectiveSQL } from "./paid-release";
import { founderAssessmentOrder } from "./assessment-entitlement-sql";
import type { CostScope } from "./founder-filters";
import { accountScope } from "./founder-scopes";
import { query } from "./db";

type RecordedCall = {
  id: string;
  at: string;
  model: string | null;
  stage: number | string | null;
  attempt: number;
  status: string;
  cost: number | null;
  input: number | null;
  output: number | null;
  cached?: number | null;
  durationMs?: number | null;
  preparationMs?: number | null;
  queueMs?: number | null;
  reasoning?: string | null;
};

export type AssessmentCost = {
  client: string | null;
  title: string;
  work: CostScope;
  owner_fallback: boolean;
  id: string;
  at: string;
  framework: string | null;
  tier: string | null;
  version: string;
  status: string;
  model: string | null;
  cost: number | null;
  calls: RecordedCall[];
  partial: boolean;
  reportId?: string;
  elapsedSeconds?: number | null;
  packagePrice?: number | null;
  packageAiUsd?: number | null;
  pages?: number | null;
};

const recordedCall =
  "(nullif(e.model,'') IS NOT NULL OR e.cost_usd>0 OR e.response_id IS NOT NULL OR e.input_tokens>0 OR e.output_tokens>0)";
const pageSize = 10;

export async function founderReportCosts(
  days: number,
  search: string,
  page: number,
  scope: CostScope,
  preparation: boolean,
) {
  const rows = await query<
    AssessmentCost & {
      matched_count: number;
      matched_cost: string | null;
      incomplete: boolean;
    }
  >(
    `${accountScope}, jobs AS (
      SELECT v.id::text id,v.report_id,v.framework,v.version,v.created_at AS at,v.status,v.initiated_by AS actor_id,v.origin,
             NULL::text AS tier,NULL::text AS model,NULLIF(v.cost_usd,0) AS ledger_cost,false AS partial,
             NULL::uuid AS order_id, CASE WHEN v.status='complete' THEN v.updated_at END AS finished_at
      FROM director.reviews v
      UNION ALL
      SELECT j.order_id::text,o.report_id,o.framework,v.version,j.created_at,
             CASE WHEN j.result IS NOT NULL THEN 'complete' WHEN j.attempts>=5 AND j.next_attempt_at<=now() THEN 'needs help' ELSE 'preparing' END,
             o.owner_id,CASE WHEN ${founderAssessmentOrder} THEN 'founder' WHEN NOT o.livemode THEN 'test' END,o.tier,j.model,o.processing_cost_usd,j.attempts>1,o.id,
             CASE WHEN j.result IS NOT NULL THEN (SELECT max(c.occurred_at) FROM director.report_ai_costs c WHERE c.order_id=o.id) END
      FROM director.paid_assessments j JOIN director.assessment_orders o ON o.id=j.order_id
      JOIN director.reviews v ON v.id=j.review_id
      UNION ALL
      SELECT j.order_id::text||':'||j.framework,j.report_id,j.framework,coalesce(j.methodology_version,'Version not recorded'),j.created_at,
             CASE WHEN ${verifiedPerspectiveSQL("j")} THEN 'complete' WHEN j.result IS NOT NULL AND NOT ${verifiedPerspectiveSQL("j")} THEN 'needs help'  WHEN j.attempts>=5 AND j.next_attempt_at<=now() THEN 'needs help' ELSE 'preparing' END,
             o.owner_id,CASE WHEN ${founderAssessmentOrder} THEN 'founder' WHEN NOT o.livemode THEN 'test' END,o.tier,j.model,
             (SELECT sum(c.cost_usd) FROM director.report_ai_costs c WHERE c.order_id=j.order_id AND c.perspective=j.framework),
             EXISTS(SELECT 1 FROM director.report_ai_costs c WHERE c.order_id=j.order_id AND c.perspective=j.framework AND (c.incomplete OR c.cost_usd IS NULL)),o.id,CASE WHEN ${verifiedPerspectiveSQL("j")} THEN (SELECT max(c.occurred_at) FROM director.report_ai_costs c WHERE c.order_id=j.order_id AND c.perspective=j.framework) END
      FROM director.paid_perspectives j JOIN director.assessment_orders o ON o.id=j.order_id
    ), labelled AS (
      SELECT j.*,r.title,jsonb_array_length(r.pages) AS pages,coalesce(nullif(trim(r.organisation),''),nullif(trim(r.understanding_context->>'organisation'),'')) AS client,
        CASE WHEN j.origin='test' OR actor.class='test' THEN 'uncertain'
             WHEN actor.class='founder' THEN 'mine'
             WHEN actor.id IS NOT NULL AND NOT initiator.is_anonymous THEN 'others'
             WHEN j.origin='founder' THEN 'mine' WHEN j.origin='customer' THEN 'others'
             WHEN j.actor_id IS NULL AND owner.class='founder' THEN 'mine'
             WHEN j.actor_id IS NULL AND owner.class='customer' THEN 'others'
             ELSE 'uncertain' END AS work,
        (j.actor_id IS NULL AND coalesce(j.origin,'unclassified')='unclassified' AND owner.class IN ('founder','customer')) AS owner_fallback
      FROM jobs j JOIN director.reports r ON r.id=j.report_id
      LEFT JOIN members actor ON actor.id=j.actor_id
      LEFT JOIN director.users initiator ON initiator.id=actor.id
      LEFT JOIN members owner ON owner.id=r.owner_id
      WHERE ($1=0 OR j.at>=now()-make_interval(days=>$1))
        AND (j.framework IS NOT DISTINCT FROM 'document')=$6
    ), selected AS (
      SELECT * FROM labelled WHERE ($5='all' OR work=$5)
        AND ($2='' OR strpos(lower(concat_ws(' ',client,title)),lower($2))>0)
    ), usage AS (
      SELECT e.review_id,sum(e.cost_usd) AS cost,bool_or(e.cost_usd IS NULL) AS partial FROM director.processing_events e
      JOIN selected s ON s.id=e.review_id::text AND s.tier IS NULL WHERE ${recordedCall} GROUP BY e.review_id
    ), priced AS (
      SELECT s.*,greatest(s.ledger_cost,u.cost) AS cost,s.partial OR coalesce(u.partial,false) AS incomplete_cost
      FROM selected s LEFT JOIN usage u ON u.review_id::text=s.id AND s.tier IS NULL
    ), page AS (
      SELECT p.*,count(*) OVER()::int AS matched_count,sum(cost) OVER() AS matched_cost,
        bool_or(incomplete_cost OR cost IS NULL) OVER() AS incomplete
      FROM priced p ORDER BY at DESC,id LIMIT $3 OFFSET $4
    ), calls AS (
      SELECT e.review_id::text AS review_id,jsonb_agg(jsonb_build_object('id',e.id::text,'at',e.created_at,'model',nullif(e.model,''),
        'stage',e.stage,'durationMs',e.duration_ms,'attempt',e.attempt,'status',e.status,'cost',e.cost_usd,'input',e.input_tokens,'output',e.output_tokens)
        ORDER BY e.created_at DESC,e.id DESC) AS items
      FROM director.processing_events e JOIN page p ON p.id=e.review_id::text AND p.tier IS NULL
      WHERE ${recordedCall} GROUP BY e.review_id
      UNION ALL
      SELECT p.id,jsonb_agg(jsonb_build_object('id',c.event_key,'at',c.occurred_at,'model',c.model,
        'stage',c.stage,'attempt',split_part(c.event_key,':',CASE WHEN c.perspective IS NULL THEN 3 ELSE 4 END),'status',coalesce(c.error_code,c.retry_reason,CASE WHEN c.incomplete THEN 'partial record' ELSE 'recorded' END),
        'cost',c.cost_usd,'input',c.input_tokens,'output',c.output_tokens,'cached',c.cached_input_tokens,'durationMs',c.duration_ms,'preparationMs',c.preparation_ms,'queueMs',c.queue_ms,'reasoning',c.reasoning_effort) ORDER BY c.occurred_at DESC,c.event_key)
      FROM page p JOIN director.report_ai_costs c ON c.order_id=p.order_id AND p.id=CASE WHEN c.perspective IS NULL THEN c.order_id::text ELSE c.order_id::text||':'||c.perspective END
      GROUP BY p.id
    )
    SELECT p.id,p.at,p.framework,p.version,p.status,p.model,p.tier,p.title,p.client,p.work,p.owner_fallback,
      p.report_id AS "reportId",p.pages,extract(epoch FROM p.finished_at-p.at)::int AS "elapsedSeconds",
      o.list_pence AS "packagePrice", CASE WHEN o.state='paid' AND (NOT o.bundle OR ${releasedBundleSQL("o.id")}) AND NOT EXISTS (
        SELECT 1 FROM director.report_ai_costs c WHERE c.order_id=o.id AND (c.incomplete OR c.cost_usd IS NULL)
      ) THEN o.processing_cost_usd::float8 END AS "packageAiUsd",
      p.cost::float8 AS cost,p.incomplete_cost AS partial,p.matched_count,p.matched_cost,p.incomplete,coalesce(c.items,'[]'::jsonb) AS calls
    FROM page p LEFT JOIN calls c ON c.review_id=p.id LEFT JOIN director.assessment_orders o ON o.id=p.order_id ORDER BY p.at DESC,p.id`,
    [days, search, pageSize, (page - 1) * pageSize, scope, preparation],
  );
  const performance = await query<{
    tier: string;
    framework: string;
    segment: string;
    length: string;
    runs: number;
    completed: number;
    interrupted: number;
    median: number | null;
    p90: number | null;
    calls: number;
    errors: number;
    cost: number | null;
  }>(
    `WITH samples AS (
      SELECT o.tier,j.framework,CASE WHEN ${founderAssessmentOrder} THEN 'Founder' WHEN o.livemode THEN 'Customer' ELSE 'Sandbox' END AS segment,
        CASE WHEN jsonb_array_length(r.pages)<=15 THEN '1–15 pages'
             WHEN jsonb_array_length(r.pages)<=40 THEN '16–40 pages'
             WHEN r.pages IS NOT NULL THEN '41+ pages' ELSE 'Pages unrecorded' END AS length,
        ${releasedBundleSQL("o.id")} AS complete,
        (j.result IS NULL AND j.attempts>=5 AND j.next_attempt_at<=now()) AS interrupted,
        CASE WHEN ${releasedBundleSQL("o.id")} THEN extract(epoch FROM j.next_attempt_at-j.created_at) END AS seconds,
        c.calls,c.errors,c.cost
      FROM director.paid_perspectives j JOIN director.assessment_orders o ON o.id=j.order_id
      JOIN director.reports r ON r.id=j.report_id
      CROSS JOIN LATERAL (
        SELECT count(*) AS calls,count(*) FILTER(WHERE error_code IS NOT NULL) AS errors,sum(cost_usd) AS cost
        FROM director.report_ai_costs WHERE order_id=o.id AND perspective=j.framework
      ) c
      WHERE ($1=0 OR j.created_at>=now()-make_interval(days=>$1))
    ) SELECT tier,framework,segment,length,count(*)::int AS runs,count(*) FILTER(WHERE complete)::int AS completed,
      count(*) FILTER(WHERE interrupted)::int AS interrupted,
      round(percentile_cont(0.5) WITHIN GROUP(ORDER BY seconds))::int AS median,
      round(percentile_cont(0.9) WITHIN GROUP(ORDER BY seconds))::int AS p90,
      sum(calls)::int AS calls,sum(errors)::int AS errors,sum(cost)::float8 AS cost
      FROM samples GROUP BY tier,framework,segment,length ORDER BY segment,tier,framework,length`,
    [days],
  );
  const matched = rows[0]?.matched_count ?? 0;
  return {
    reports: rows,
    performance,
    hasMore: page * pageSize < matched,
    matched,
    matchedCost: rows[0]?.matched_cost ?? null,
    incomplete: rows[0]?.incomplete ?? false,
  };
}
