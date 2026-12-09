import { commercialSustainability } from "./commercial-sustainability";
import { z } from "zod";
import { query } from "./db";
import { accountScope } from "./founder-scopes";
import { consultationCodes } from "./consultation-promotions";
import { foundingOffer } from "./review-offers";
import { AppError } from "./security";

export const experiments = [
  "baseline",
  "headline",
  "cta",
  "hierarchy",
  "personalisation",
  "mobile",
  "human",
  "suggested-prices",
  "contribution-prompt",
  "free-perspective",
  "account-creation",
  "cost-evidence",
  "sponsorship",
] as const;
export const experimentUpdate = z
  .object({
    id: z.enum(experiments),
    status: z.enum(["Planned", "Running", "Completed", "Paused"]),
    start: z.union([z.iso.date(), z.literal("")]),
    result: z.string().trim().max(800),
    decision: z.string().trim().max(500),
  })
  .strict();

export function commercialRange(p: URLSearchParams, now = new Date()) {
  const today = new Date(now.getTime() + 3 * 3600000)
    .toISOString()
    .slice(0, 10);
  const days = (n: number) =>
    new Date(Date.parse(today) - n * 86400000).toISOString().slice(0, 10);
  const period = p.get("period") || "30";
  if (period === "custom") {
    const start = z.iso.date().parse(p.get("start")),
      end = z.iso.date().parse(p.get("end"));
    if (start > end)
      throw new AppError(400, "End date must follow the start date.");
    return { start, end };
  }
  const starts: Record<string, string> = {
    today,
    week: days(6),
    "30": days(29),
    month: today.slice(0, 8) + "01",
    all: "0001-01-01",
  };
  if (!Object.hasOwn(starts, period))
    throw new AppError(400, "Unknown reporting period.");
  return { start: starts[period], end: today };
}
const bounds =
  "bounds AS (SELECT $1::date::timestamp AT TIME ZONE 'Africa/Kampala' AS lo, ($2::date+1)::timestamp AT TIME ZONE 'Africa/Kampala' AS hi)";
const inRange = (expr: string) => `${expr} >= b.lo AND ${expr} < b.hi`;
const customers = `${accountScope}, ${bounds}, customer AS (SELECT * FROM members WHERE class='customer'), sales AS (
 SELECT o.*,m.account_id,CASE WHEN o.meeting_at IS NULL THEN o.credit_pence ELSE o.meeting_credit_pence END AS credits,
   o.paid_pence-o.refunded_pence-o.blocked_pence AS retained
 FROM director.assessment_orders o JOIN customer m ON m.id=o.owner_id WHERE o.livemode AND o.state='paid' AND o.paid_at IS NOT NULL AND o.paid_pence>0
), orders AS (SELECT s.* FROM sales s,bounds b WHERE ${inRange("s.paid_at")})`;
const free = `free AS (
 SELECT m.account_id,a.resource_id AS review,a.metadata->>'report' AS report,a.metadata->>'framework' AS framework,a.created_at AS at
 FROM director.audit a JOIN customer m ON m.id=a.actor_id WHERE a.action='commercial-complete'
 UNION
 -- A guest can finish the assessment before the verified customer opens it.
 SELECT DISTINCT viewer.account_id,done.resource_id,done.metadata->>'report',done.metadata->>'framework',done.created_at
 FROM director.audit done JOIN director.users guest ON guest.id=done.actor_id AND guest.is_anonymous
 JOIN director.audit opened ON opened.resource_id=done.resource_id AND opened.action='commercial-view'
 JOIN customer viewer ON viewer.id=opened.actor_id
 WHERE done.action='commercial-complete'
 UNION ALL
 SELECT m.account_id,v.id::text,r.id::text,v.framework,coalesce((SELECT max(created_at) FROM director.processing_events pe WHERE pe.review_id=v.id AND pe.status='complete'),v.updated_at)
 FROM director.reviews v JOIN director.reports r ON r.id=v.report_id JOIN customer m ON m.id=r.owner_id
 WHERE coalesce(v.origin,r.origin,'customer') NOT IN ('test','founder') AND v.status='complete' AND v.framework IN ('report','excellence','claims') AND jsonb_typeof(v.result->'scores'->v.framework)='object'
 AND NOT EXISTS(SELECT 1 FROM director.audit a WHERE a.event_key='commercial-complete:'||v.id)
)`;
type Row = Record<string, string | number | null>;
export async function commercialIntelligence(p: URLSearchParams) {
  const range = commercialRange(p),
    values = [range.start, range.end];
  const read = (sql: string) => query<Row>(sql, values);
  const attribution = (field: "placement" | "entry") =>
    read(`${customers}, clicks AS (SELECT coalesce(metadata->>'${field}','direct') source,count(DISTINCT (m.account_id,resource_id,metadata->>'visit'))::int clicks FROM director.audit a JOIN customer m ON m.id=a.actor_id,bounds b WHERE a.action='commercial-select' AND ${inRange("a.created_at")} GROUP BY 1),
 receipts AS (SELECT coalesce(a.metadata->>'${field}','direct') source,count(*)::int orders,sum(o.retained)::float8 cash FROM orders o LEFT JOIN director.audit a ON a.event_key='commercial-order:'||o.id GROUP BY 1)
 SELECT source,coalesce(clicks,0) clicks,coalesce(orders,0) orders,coalesce(cash,0) cash FROM clicks FULL JOIN receipts USING(source) ORDER BY cash DESC,source`);
  const [
    summaries,
    tiers,
    frameworks,
    placements,
    entries,
    funnel,
    origins,
    offers,
    roadmap,
    sustainability,
  ] = await Promise.all([
    read(`${customers}, ${free}, costs AS (SELECT count(*) records,sum(cost_usd) usd,count(*) FILTER(WHERE incomplete OR cost_usd IS NULL) unknown FROM director.report_ai_costs c JOIN customer m ON m.id=c.owner_id,bounds b WHERE ${inRange("c.occurred_at")}),
 completed AS (SELECT * FROM free f,bounds b WHERE ${inRange("f.at")})
 SELECT count(DISTINCT o.account_id)::int buyers,count(*)::int purchases,coalesce(sum(paid_pence),0)::float8 gross,coalesce(sum(retained),0)::float8 retained,
 coalesce(sum(refunded_pence),0)::float8 refunds,coalesce(sum(blocked_pence),0)::float8 disputed,coalesce(sum(stripe_fee_pence),0)::float8 fees,count(*) FILTER(WHERE stripe_fee_pence IS NULL)::int missing_fees,
 count(*) FILTER(WHERE tier='human' AND meeting_state='confirmed')::int bookings,
 coalesce(sum(invoice_balance_pence) FILTER(WHERE meeting_state='confirmed'),0)::float8 balances,
 (SELECT count(*) FROM completed)::int completed,(SELECT count(DISTINCT report) FROM completed)::int reports,(SELECT count(DISTINCT account_id) FROM completed)::int people,
 (SELECT count(DISTINCT f.account_id) FROM completed f JOIN orders o ON o.account_id=f.account_id AND o.paid_at>=f.at AND o.retained>0)::int converted,
 (SELECT coalesce(sum(retained),0) FROM sales)::float8 total,
 (SELECT coalesce(sum(retained),0) FROM sales WHERE (paid_at AT TIME ZONE 'Africa/Kampala')::date=(now() AT TIME ZONE 'Africa/Kampala')::date)::float8 today,
 (SELECT coalesce(sum(retained),0) FROM sales WHERE paid_at>=date_trunc('week',now() AT TIME ZONE 'Africa/Kampala') AT TIME ZONE 'Africa/Kampala')::float8 week,
 (SELECT coalesce(sum(retained),0) FROM sales WHERE paid_at>=date_trunc('month',now() AT TIME ZONE 'Africa/Kampala') AT TIME ZONE 'Africa/Kampala')::float8 AS "month",
 (SELECT count(*) FROM director.enquiries e JOIN customer m ON m.id=e.owner_id,bounds b WHERE service<>'feedback' AND ${inRange("e.created_at")})::int enquiries,
 (SELECT usd FROM costs)::float8 ai,(SELECT unknown FROM costs)::int missing_costs,
 (SELECT count(*) FROM completed f WHERE NOT EXISTS(SELECT 1 FROM director.report_ai_costs c WHERE c.report_id::text=f.report AND c.order_id IS NULL))::int uncovered,
 (SELECT count(*) FROM orders o WHERE NOT EXISTS(SELECT 1 FROM director.report_ai_costs c WHERE c.order_id=o.id))::int uncovered_paid
 FROM orders o`),
    read(
      `${customers} SELECT tier,count(*)::int orders,count(*) FILTER(WHERE credits>0)::int upgrades,coalesce(sum(credits),0)::float8 credits,sum(retained)::float8 cash FROM orders GROUP BY tier`,
    ),
    read(`${customers},${free}, frames AS(SELECT unnest(ARRAY['claims','excellence','report']) framework)
 SELECT f.framework,(SELECT count(*) FROM free x,bounds b WHERE x.framework=f.framework AND ${inRange("x.at")})::int assessments,
 (SELECT count(DISTINCT m.account_id) FROM director.audit a JOIN customer m ON a.actor_id=m.id,bounds b WHERE a.action='commercial-view' AND a.metadata->>'framework'=f.framework AND ${inRange("a.created_at")})::int viewers,
 (SELECT count(DISTINCT x.account_id) FROM free x,bounds b WHERE x.framework=f.framework AND ${inRange("x.at")})::int people,
 (SELECT count(DISTINCT x.account_id) FROM free x JOIN orders o ON o.account_id=x.account_id AND o.framework=x.framework AND o.report_id::text=x.report AND o.paid_at>=x.at AND o.retained>0,bounds b WHERE x.framework=f.framework AND ${inRange("x.at")})::int converted,
 (SELECT count(*) FROM orders WHERE framework=f.framework)::int purchases,(SELECT coalesce(sum(retained),0) FROM orders WHERE framework=f.framework)::float8 cash FROM frames f`),
    attribution("placement"),
    attribution("entry"),
    read(`${customers}, ${free}, cohort AS (
 SELECT f.* FROM free f,bounds b WHERE f.at<b.hi AND (
   (f.at>=b.lo AND EXISTS(SELECT 1 FROM director.audit a WHERE a.event_key='commercial-complete:'||f.review))
   OR EXISTS(SELECT 1 FROM director.audit a JOIN customer m ON m.id=a.actor_id AND m.account_id=f.account_id
      WHERE a.action='commercial-view' AND a.resource_id=f.review AND ${inRange("a.created_at")}))),
 views AS (SELECT f.*,a.created_at viewed,a.metadata->>'visit' visit FROM cohort f JOIN director.audit a ON a.resource_id=f.review JOIN customer m ON m.id=a.actor_id AND m.account_id=f.account_id,bounds b WHERE a.action='commercial-view' AND ${inRange("a.created_at")} AND a.created_at>=f.at),
 offers AS (SELECT v.* FROM views v WHERE EXISTS (SELECT 1 FROM director.audit a,bounds b WHERE a.action='commercial-offer' AND a.resource_id=v.review AND a.metadata->>'visit'=v.visit AND a.created_at<b.hi)),
 clicks AS (SELECT v.*,a.metadata->>'target' target FROM offers v JOIN director.audit a ON a.resource_id=v.review AND a.metadata->>'visit'=v.visit,bounds b WHERE a.action='commercial-select' AND a.created_at<b.hi),
 opened AS (SELECT c.*,o.id AS order_id FROM clicks c JOIN director.audit a ON a.resource_id=c.review AND a.metadata->>'visit'=c.visit AND a.metadata->>'target'=c.target JOIN director.assessment_orders o ON a.event_key='commercial-order:'||o.id AND o.review_id::text=c.review AND o.livemode JOIN customer m ON m.id=o.owner_id AND m.account_id=c.account_id,bounds b WHERE a.action='commercial-checkout' AND a.created_at<b.hi),
 paid AS(SELECT op.* FROM opened op JOIN orders o ON o.id=op.order_id),
 delivered AS(SELECT p.* FROM paid p,bounds b WHERE EXISTS(SELECT 1 FROM director.audit a WHERE a.event_key='commercial-fulfilled:'||p.order_id AND a.created_at<b.hi))
 SELECT (SELECT count(DISTINCT account_id) FROM cohort)::int completed,(SELECT count(DISTINCT account_id) FROM views)::int viewed,(SELECT count(DISTINCT account_id) FROM offers)::int offered,(SELECT count(DISTINCT account_id) FROM clicks)::int clicked,(SELECT count(DISTINCT account_id) FROM opened)::int initiated,(SELECT count(DISTINCT account_id) FROM paid)::int paid,(SELECT count(DISTINCT account_id) FROM delivered)::int fulfilled,
 (SELECT count(DISTINCT report) FROM cohort)::int cohort_reports,(SELECT count(DISTINCT review) FROM cohort)::int cohort_assessments,(SELECT count(DISTINCT visit) FROM views)::int visits,
 (SELECT count(DISTINCT m.account_id) FROM director.audit a JOIN customer m ON m.id=a.actor_id,bounds b WHERE a.action='commercial-view' AND ${inRange("a.created_at")})::int all_viewers,
 (SELECT count(DISTINCT metadata->>'visit') FROM director.audit a JOIN customer m ON m.id=a.actor_id,bounds b WHERE a.action='commercial-view' AND ${inRange("a.created_at")})::int all_visits`),
    query<Row>(
      `${accountScope} SELECT min(a.created_at) AS first FROM director.audit a JOIN members m ON m.id=a.actor_id WHERE m.class='customer' AND a.action='commercial-view'`,
    ),
    consultationCodes(foundingOffer.code),
    query<{ resource_id: string; metadata: z.infer<typeof experimentUpdate> }>(
      `SELECT DISTINCT ON(resource_id) resource_id,metadata FROM director.audit WHERE action='commercial-experiment' ORDER BY resource_id,created_at DESC,id DESC`,
    ),
    commercialSustainability(range.start, range.end),
  ]);
  return {
    sustainability,
    range,
    summary: summaries[0],
    tiers,
    frameworks,
    placements,
    entries,
    funnel: funnel[0],
    first: origins[0]?.first,
    offers,
    roadmap,
  };
}
