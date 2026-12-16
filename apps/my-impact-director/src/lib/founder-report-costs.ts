import { founderAssessmentOrder } from "./assessment-entitlement-sql";
import type { CostScope } from "./founder-filters";
import { accountScope } from "./founder-scopes";
import { query } from "./db";

type RecordedCall = {
  id: string;
  at: string;
  model: string | null;
  stage: number | null;
  attempt: number;
  status: string;
  cost: number | null;
  input: number | null;
  output: number | null;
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
             NULL::text AS tier,NULL::text AS model,NULLIF(v.cost_usd,0) AS ledger_cost,false AS partial
      FROM director.reviews v
      UNION ALL
      SELECT j.order_id::text,o.report_id,o.framework,v.version,j.created_at,
             CASE WHEN j.result IS NOT NULL THEN 'complete' WHEN j.attempts>=5 AND j.next_attempt_at<=now() THEN 'needs help' ELSE 'preparing' END,
             o.owner_id,CASE WHEN ${founderAssessmentOrder} THEN 'founder' WHEN NOT o.livemode THEN 'test' END,o.tier,j.model,o.processing_cost_usd,j.attempts>1
      FROM director.paid_assessments j JOIN director.assessment_orders o ON o.id=j.order_id
      JOIN director.reviews v ON v.id=j.review_id
      UNION ALL
      SELECT j.order_id::text||':'||j.framework,j.report_id,j.framework,'Paid bundle',j.created_at,
             CASE WHEN j.result IS NOT NULL THEN 'complete' WHEN j.attempts>=5 AND j.next_attempt_at<=now() THEN 'needs help' ELSE 'preparing' END,
             o.owner_id,CASE WHEN ${founderAssessmentOrder} THEN 'founder' WHEN NOT o.livemode THEN 'test' END,o.tier,j.model,
             (SELECT sum(c.cost_usd) FROM director.report_ai_costs c WHERE c.order_id=j.order_id AND c.perspective=j.framework),
             EXISTS(SELECT 1 FROM director.report_ai_costs c WHERE c.order_id=j.order_id AND c.perspective=j.framework AND (c.incomplete OR c.cost_usd IS NULL))
      FROM director.paid_perspectives j JOIN director.assessment_orders o ON o.id=j.order_id
    ), labelled AS (
      SELECT j.*,r.title,coalesce(nullif(trim(r.organisation),''),nullif(trim(r.understanding_context->>'organisation'),'')) AS client,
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
        'stage',e.stage,'attempt',e.attempt,'status',e.status,'cost',e.cost_usd,'input',e.input_tokens,'output',e.output_tokens)
        ORDER BY e.created_at DESC,e.id DESC) AS items
      FROM director.processing_events e JOIN page p ON p.id=e.review_id::text AND p.tier IS NULL
      WHERE ${recordedCall} GROUP BY e.review_id
      UNION ALL
      SELECT p.id,jsonb_agg(jsonb_build_object('id',c.event_key,'at',c.occurred_at,'model',c.model,
        'stage',NULL,'attempt',split_part(c.event_key,':',4),'status',CASE WHEN c.incomplete THEN 'partial record' ELSE 'recorded' END,
        'cost',c.cost_usd,'input',c.input_tokens,'output',c.output_tokens) ORDER BY c.occurred_at DESC,c.event_key)
      FROM page p JOIN director.report_ai_costs c ON c.order_id::text||':'||c.perspective=p.id
      WHERE p.version='Paid bundle' GROUP BY p.id
    )
    SELECT p.id,p.at,p.framework,p.version,p.status,p.model,p.tier,p.title,p.client,p.work,p.owner_fallback,
      p.cost::float8 AS cost,p.incomplete_cost AS partial,p.matched_count,p.matched_cost,p.incomplete,coalesce(c.items,'[]'::jsonb) AS calls
    FROM page p LEFT JOIN calls c ON c.review_id=p.id ORDER BY p.at DESC,p.id`,
    [days, search, pageSize, (page - 1) * pageSize, scope, preparation],
  );
  const matched = rows[0]?.matched_count ?? 0;
  return {
    reports: rows,
    hasMore: page * pageSize < matched,
    matched,
    matchedCost: rows[0]?.matched_cost ?? null,
    incomplete: rows[0]?.incomplete ?? false,
  };
}
