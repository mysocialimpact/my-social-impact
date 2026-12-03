import { query } from "./db";
import { accountScope, matchesScope } from "./founder-scopes";
import type { Scope } from "./founder-filters";
export type UpgradeWeek = {
  week: string;
  people: number;
  mature: number;
  buyers: number;
  advanced: number;
  ultimate: number;
  receipts_pence: number;
  fees_pence: number;
  fees_missing: boolean;
  free_usd: number;
  paid_usd: number;
  incomplete: boolean;
};
export async function upgradeAnalytics(scope: Scope) {
  const [stages, weeks] = await Promise.all([
    query<{ seen: number; quoted: number; opened: number; paid: number }>(
      `${accountScope}, events AS (
        SELECT m.account_id,a.action,a.resource_id,a.metadata,a.created_at FROM director.audit a
        JOIN members m ON m.id=a.actor_id JOIN accounts p ON p.id=m.account_id
        WHERE ${matchesScope("m.class", "$1")} AND a.action IN ('upgrade-offer-seen','upgrade-price-requested','upgrade-checkout-opened')
      ), seen AS (SELECT account_id,resource_id,min(created_at) AS at FROM events WHERE action='upgrade-offer-seen' GROUP BY 1,2),
      quoted AS (SELECT s.account_id,s.resource_id,min(q.created_at) AS at FROM seen s JOIN events q USING(account_id,resource_id)
        WHERE q.action='upgrade-price-requested' AND q.created_at>=s.at GROUP BY 1,2),
      opened AS (SELECT q.account_id,q.resource_id,e.metadata->>'order' AS order_id,e.created_at AS at FROM quoted q JOIN events e USING(account_id,resource_id)
        WHERE e.action='upgrade-checkout-opened' AND e.created_at>=q.at),
      paid AS (SELECT x.account_id FROM opened x JOIN director.assessment_orders o ON o.id::text=x.order_id AND o.review_id::text=x.resource_id
        JOIN members m ON m.id=o.owner_id AND m.account_id=x.account_id WHERE o.livemode AND o.state='paid' AND o.tier IN ('advanced','ultimate') AND o.paid_pence>0 AND o.paid_at>=date_trunc('second',x.at))
      SELECT (SELECT count(DISTINCT account_id)::int FROM seen) AS seen,(SELECT count(DISTINCT account_id)::int FROM quoted) AS quoted,
        (SELECT count(DISTINCT account_id)::int FROM opened) AS opened,(SELECT count(DISTINCT account_id)::int FROM paid) AS paid`,
      [scope],
    ),
    query<UpgradeWeek>(
      `${accountScope}, first_reviews AS (
        SELECT m.account_id,min(c.completed_at) AS first_at FROM director.completed_reports c JOIN members m ON m.id=c.owner_id
        JOIN accounts a ON a.id=m.account_id WHERE ${matchesScope("m.class", "$1")} GROUP BY m.account_id
      ), audience AS (SELECT *, first_at + interval '30 days' AS cutoff, date_trunc('week',first_at AT TIME ZONE 'Africa/Kampala')::date AS week FROM first_reviews),
      orders AS (SELECT m.account_id,o.* FROM director.assessment_orders o JOIN members m ON m.id=o.owner_id JOIN audience a ON a.account_id=m.account_id
        WHERE o.livemode AND o.state='paid' AND o.tier IN ('advanced','ultimate') AND o.paid_pence>0 AND o.paid_at>=a.first_at AND o.paid_at<a.cutoff),
      sales AS (SELECT o.account_id, count(*) FILTER(WHERE tier='advanced') AS advanced,count(*) FILTER(WHERE tier='ultimate') AS ultimate,
        sum(paid_pence-refunded_pence-blocked_pence) AS receipts,sum(stripe_fee_pence) AS fees,bool_or(stripe_fee_pence IS NULL) AS fees_missing,sum(processing_cost_usd) AS paid_cost,
        bool_or(stripe_fee_pence IS NULL OR processing_cost_usd IS NULL OR coalesce(h.incomplete,false) OR coalesce(j.attempts,0)>greatest(h.recorded,1) OR (j.result IS NULL AND (j.attempts IS NOT NULL OR h.recorded=0))) AS incomplete FROM orders o
        LEFT JOIN director.paid_assessments j ON j.order_id=o.id
        LEFT JOIN LATERAL (SELECT bool_or(incomplete) AS incomplete,count(*) AS recorded FROM director.report_ai_costs c WHERE c.order_id=o.id) h ON true
        GROUP BY o.account_id),
      free AS (SELECT m.account_id,sum(c.cost_usd) AS cost,bool_or(c.incomplete) AS incomplete FROM director.report_ai_costs c
        JOIN members m ON m.id=c.owner_id JOIN audience a ON a.account_id=m.account_id WHERE c.order_id IS NULL AND c.occurred_at<a.cutoff GROUP BY m.account_id),
      missing AS (SELECT DISTINCT a.account_id FROM audience a JOIN members m ON m.account_id=a.account_id
        JOIN director.completed_reports c ON c.owner_id=m.id AND c.completed_at<a.cutoff
        WHERE NOT EXISTS (SELECT 1 FROM director.report_ai_costs u WHERE u.report_id=c.report_id AND u.order_id IS NULL))
      SELECT a.week::text AS week,count(*)::int AS people,count(*) FILTER(WHERE a.cutoff<=now())::int AS mature,
        count(s.account_id)::int AS buyers,coalesce(sum(s.advanced),0)::int AS advanced,coalesce(sum(s.ultimate),0)::int AS ultimate,
        coalesce(sum(s.receipts),0)::float8 AS receipts_pence,coalesce(sum(s.fees),0)::float8 AS fees_pence,bool_or(coalesce(s.fees_missing,false)) AS fees_missing,
        coalesce(sum(f.cost),0)::float8 AS free_usd,coalesce(sum(s.paid_cost),0)::float8 AS paid_usd,
        bool_or(coalesce(s.incomplete,false) OR coalesce(f.incomplete,false) OR missing.account_id IS NOT NULL) AS incomplete
      FROM audience a LEFT JOIN sales s USING(account_id) LEFT JOIN free f USING(account_id) LEFT JOIN missing USING(account_id)
      GROUP BY a.week ORDER BY a.week DESC`,
      [scope],
    ),
  ]);
  return { stages: stages[0], weeks };
}
