import { query } from "./db";

type RecordedCall = {
  id: string;
  at: string;
  model: string | null;
  stage: number;
  attempt: number;
  status: string;
  cost: number | null;
  input: number | null;
  output: number | null;
};

type ReportJob = {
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

export type FounderCostReport = {
  id: string;
  title: string;
  latest: string;
  jobs: ReportJob[];
  cost: string | null;
  partial: boolean;
};

const pageSize = 10;

export async function founderReportCosts(
  days: number,
  search: string,
  page: number,
) {
  const reports = await query<FounderCostReport>(
    `WITH jobs AS (
      SELECT v.id, v.report_id, v.framework, v.version, v.created_at AS at, v.status,
             NULL::text AS tier, NULL::text AS model, NULLIF(v.cost_usd,0) AS ledger_cost, false AS partial
      FROM director.reviews v
      UNION ALL
      SELECT j.order_id, o.report_id, o.framework, v.version, j.created_at,
             CASE WHEN j.result IS NOT NULL THEN 'complete' WHEN j.attempts>=5 AND j.next_attempt_at<=now() THEN 'needs help' ELSE 'preparing' END,
             o.tier, j.model, o.processing_cost_usd, j.attempts>1
      FROM director.paid_assessments j
      JOIN director.assessment_orders o ON o.id=j.order_id
      JOIN director.reviews v ON v.id=j.review_id
    ), selected AS (
      SELECT j.* FROM jobs j JOIN director.reports r ON r.id=j.report_id
      WHERE ($1=0 OR j.at >= now()-make_interval(days=>$1))
        AND ($2='' OR strpos(lower(r.title), lower($2))>0)
    ), page AS (
      SELECT report_id, max(at) AS latest FROM selected GROUP BY report_id
      ORDER BY latest DESC, report_id LIMIT $3 OFFSET $4
    ), page_jobs AS (
      SELECT j.*, p.latest FROM page p JOIN selected j USING(report_id)
    ), events AS (
      SELECT e.review_id, sum(e.cost_usd) AS recorded_cost, bool_or(e.cost_usd IS NULL) AS missing_cost,
             jsonb_agg(jsonb_build_object('id',e.id::text,'at',e.created_at,'model',nullif(e.model,''),
               'stage',e.stage,'attempt',e.attempt,'status',e.status,'cost',e.cost_usd,
               'input',e.input_tokens,'output',e.output_tokens) ORDER BY e.created_at DESC,e.id DESC) AS calls
      FROM director.processing_events e JOIN page_jobs j ON j.tier IS NULL AND j.id=e.review_id
      WHERE nullif(e.model,'') IS NOT NULL OR e.cost_usd>0 OR e.response_id IS NOT NULL OR e.input_tokens>0 OR e.output_tokens>0
      GROUP BY e.review_id
    ), amounts AS (
      SELECT j.*, greatest(j.ledger_cost, e.recorded_cost) AS cost, e.calls,
             j.partial OR coalesce(e.missing_cost,false) AS incomplete
      FROM page_jobs j LEFT JOIN events e ON j.tier IS NULL AND e.review_id=j.id
    )
    SELECT r.id, r.title, a.latest, sum(a.cost) AS cost,
           bool_or(a.incomplete OR a.cost IS NULL) AS partial,
           jsonb_agg(jsonb_build_object('id',a.id,'at',a.at,'framework',a.framework,'version',a.version,
             'tier',a.tier,'status',a.status,'model',a.model,'cost',a.cost,'partial',a.incomplete,
             'calls',coalesce(a.calls,'[]'::jsonb)) ORDER BY a.at DESC,a.id) AS jobs
    FROM amounts a JOIN director.reports r ON r.id=a.report_id GROUP BY r.id,a.latest
    ORDER BY a.latest DESC,r.id`,
    [days, search, pageSize + 1, (page - 1) * pageSize],
  );
  return {
    reports: reports.slice(0, pageSize),
    hasMore: reports.length > pageSize,
  };
}
