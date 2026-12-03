import { query } from "./db";
import { accountScope } from "./founder-scopes";
import { readCommercialPolicy } from "./commercial-policy";

type Row = Record<string, number | string | null>;
const source = `${accountScope}, bounds AS (
  SELECT $1::date::timestamp AT TIME ZONE 'Africa/Kampala' lo, ($2::date+1)::timestamp AT TIME ZONE 'Africa/Kampala' hi
), receipts AS (
  SELECT o.id, o.report_id, o.owner_id, m.account_id, o.tier AS product, o.paid_at,
    o.paid_pence gross, o.paid_pence-o.refunded_pence-o.blocked_pence cash, o.stripe_fee_pence fee,
    o.suggested_pence suggested, o.list_pence chosen
  FROM director.assessment_orders o LEFT JOIN members m ON m.id=o.owner_id
  WHERE o.livemode AND o.state='paid' AND o.paid_pence>0
  UNION ALL
  SELECT c.id,coalesce(c.report_id,c.source_report_id),c.owner_id,m.account_id,'contribution',c.paid_at,c.amount_pence,
    c.amount_pence-c.refunded_pence,NULL::int,NULL::int,NULL::int
  FROM director.contributions c LEFT JOIN members m ON m.id=c.owner_id
  WHERE c.livemode AND c.paid_at IS NOT NULL AND c.status IN ('succeeded','partially_refunded','refunded')
), period_receipts AS (
  SELECT r.* FROM receipts r,bounds b WHERE r.paid_at>=b.lo AND r.paid_at<b.hi
), selections AS (
  SELECT a.resource_id report, m.account_id, a.metadata->>'framework' framework, a.created_at selected_at
  FROM director.audit a JOIN members m ON m.id=a.actor_id AND m.class='customer',bounds b
  WHERE a.action='commercial-perspective' AND coalesce(a.metadata->>'origin','') NOT IN ('test','founder')
    AND a.created_at>=b.lo AND a.created_at<b.hi
), cohort AS (
  SELECT s.*,done.first_completed FROM selections s LEFT JOIN LATERAL (
    SELECT min(a.created_at) first_completed FROM director.audit a,bounds b
    WHERE a.action='commercial-complete' AND a.metadata->>'report'=s.report AND a.metadata->>'framework'=s.framework
      AND a.created_at>=s.selected_at AND a.created_at<b.hi
  ) done ON true
), cohort_receipts AS (
  SELECT r.*,c.framework FROM cohort c JOIN period_receipts r ON r.report_id::text=c.report AND r.account_id=c.account_id AND r.paid_at>=c.first_completed
)`;

export async function commercialSustainability(start: string, end: string) {
  const run = (sql: string) => query<Row>(source + sql, [start, end]);
  const [
    products,
    days,
    totals,
    perspectives,
    acquisition,
    generation,
    mix,
    journey,
    platforms,
    policy,
  ] = await Promise.all([
    run(` SELECT product,count(*)::int payments,sum(cash)::float8 cash,avg(gross)::float8 avg_gross,
      count(suggested)::int quotes,avg(suggested)::float8 suggested,avg(chosen) FILTER(WHERE suggested IS NOT NULL)::float8 chosen
      FROM period_receipts GROUP BY product ORDER BY product`),
    run(` SELECT (paid_at AT TIME ZONE 'Africa/Kampala')::date::text AS day,sum(cash)::float8 cash
      FROM period_receipts GROUP BY 1 ORDER BY 1 DESC`),
    run(`, incurred AS (SELECT c.* FROM director.report_ai_costs c,bounds b WHERE c.occurred_at>=b.lo AND c.occurred_at<b.hi),
      missing_free AS (SELECT DISTINCT a.resource_id review FROM director.audit a,bounds b WHERE a.action='commercial-complete'
        AND a.created_at>=b.lo AND a.created_at<b.hi AND NOT EXISTS(SELECT 1 FROM director.report_ai_costs c WHERE c.free_review_id::text=a.resource_id)
        UNION SELECT v.id::text FROM director.reviews v,bounds b WHERE v.status='complete' AND v.updated_at>=b.lo AND v.updated_at<b.hi
        AND NOT EXISTS(SELECT 1 FROM director.report_ai_costs c WHERE c.free_review_id=v.id))
      SELECT coalesce(sum(r.cash),0)::float8 cash,coalesce(sum(r.gross),0)::float8 gross,coalesce(sum(r.fee),0)::float8 fees,
        count(*) FILTER(WHERE r.fee IS NULL)::int missing_fees,coalesce(sum(r.gross) FILTER(WHERE r.fee IS NULL),0)::float8 missing_fee_gross,
        count(DISTINCT r.account_id) FILTER(WHERE r.cash>0)::int payers,count(*) FILTER(WHERE r.cash>0 AND r.account_id IS NULL)::int unattributed,
        count(DISTINCT r.account_id) FILTER(WHERE r.cash>0 AND EXISTS(SELECT 1 FROM receipts earlier WHERE earlier.account_id=r.account_id AND earlier.cash>0 AND earlier.paid_at<r.paid_at))::int AS returning,
        (SELECT sum(cost_usd)::float8 FROM incurred) ai,(SELECT count(*) FROM incurred WHERE incomplete OR cost_usd IS NULL)::int missing_ai,
        (SELECT count(*) FROM missing_free)::int uncovered_free,
        count(*) FILTER(WHERE r.product IN ('advanced','ultimate','human') AND NOT EXISTS(SELECT 1 FROM director.report_ai_costs c WHERE c.order_id=r.id))::int uncovered_paid,
        coalesce(sum(h.actual_cost_pence),0)::float8 human_actual,
        count(*) FILTER(WHERE r.product='human' AND h.actual_cost_pence IS NULL)::int human_unpriced
      FROM period_receipts r LEFT JOIN director.human_reviews h ON h.order_id=r.id`),
    run(`, free_costs AS (
      SELECT c.report_id,sum(c.cost_usd)::float8 usd,bool_or(c.incomplete OR c.cost_usd IS NULL) partial
      FROM director.report_ai_costs c JOIN cohort s ON s.report=c.report_id::text,bounds b
      WHERE c.order_id IS NULL AND c.occurred_at<b.hi GROUP BY c.report_id
    ), frameworks AS (SELECT unnest(ARRAY['claims','excellence']) framework)
    SELECT f.framework,count(c.report)::int selected,count(DISTINCT c.account_id)::int people,
      count(c.first_completed)::int completed,count(DISTINCT c.account_id) FILTER (WHERE c.first_completed IS NOT NULL)::int completers,
      coalesce(sum(fc.usd),0)::float8 usd,count(*) FILTER(WHERE c.report IS NOT NULL AND (fc.partial OR (c.first_completed IS NOT NULL AND fc.usd IS NULL)))::int missing,
      (SELECT count(DISTINCT account_id)::int FROM cohort_receipts r WHERE r.framework=f.framework AND product<>'contribution' AND cash>0) buyers,
      (SELECT count(DISTINCT account_id)::int FROM cohort_receipts r WHERE r.framework=f.framework AND product='contribution' AND cash>0) contributors,
      (SELECT coalesce(sum(cash),0)::float8 FROM cohort_receipts r WHERE r.framework=f.framework) cash
    FROM frameworks f LEFT JOIN cohort c ON c.framework=f.framework LEFT JOIN free_costs fc ON fc.report_id::text=c.report GROUP BY f.framework ORDER BY f.framework`),
    run(`, uploads AS (
      SELECT a.resource_id,m.account_id,a.created_at FROM director.audit a JOIN members m ON m.id=a.actor_id AND m.class='customer',bounds b
      WHERE a.action='commercial-upload' AND coalesce(a.metadata->>'origin','') NOT IN ('test','founder') AND a.created_at>=b.lo AND a.created_at<b.hi
    ), checkouts AS (
      SELECT o.* FROM director.assessment_orders o JOIN members m ON m.id=o.owner_id AND m.class='customer',bounds b WHERE o.livemode AND o.created_at>=b.lo AND o.created_at<b.hi AND o.stripe_session_id IS NOT NULL
    ), jobs AS (
      SELECT r.*,o.bundle,h.status,h.due_at,
        EXISTS(SELECT 1 FROM director.audit a WHERE a.event_key='commercial-fulfilled:'||r.id) fulfilled,
        EXISTS(SELECT 1 FROM director.paid_perspectives p WHERE p.order_id=r.id AND p.result IS NULL AND p.attempts>=5 AND p.next_attempt_at<=now()) OR
        EXISTS(SELECT 1 FROM director.paid_assessments p WHERE p.order_id=r.id AND p.result IS NULL AND p.attempts>=5 AND p.next_attempt_at<=now()) failed
      FROM period_receipts r JOIN director.assessment_orders o ON o.id=r.id LEFT JOIN director.human_reviews h ON h.order_id=r.id WHERE r.cash>0
    )
    SELECT (SELECT coalesce(sum(count),0) FROM director.daily_metrics WHERE event='browser_session_started' AND day BETWEEN $1::date AND $2::date)::int sessions,
      (SELECT count(*) FROM director.users u JOIN members m ON m.id=u.id AND m.account_id=u.id AND m.class='customer',bounds b WHERE u.email_verified_at>=b.lo AND u.email_verified_at<b.hi)::int registrations,
      (SELECT count(DISTINCT account_id) FROM uploads)::int uploaders,(SELECT count(*) FROM uploads)::int uploads,
      (SELECT count(DISTINCT u.account_id) FROM uploads u WHERE EXISTS(SELECT 1 FROM director.audit prev JOIN members m ON m.id=prev.actor_id AND m.account_id=u.account_id WHERE prev.action='commercial-upload' AND prev.created_at<u.created_at))::int repeat_uploaders,
      (SELECT count(*) FROM cohort)::int selections,(SELECT count(DISTINCT account_id) FROM cohort WHERE first_completed IS NOT NULL)::int completers,
      (SELECT count(DISTINCT c.account_id) FROM cohort c,bounds b WHERE c.first_completed IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM director.audit a JOIN members m ON m.id=a.actor_id AND m.account_id=c.account_id WHERE a.action='commercial-complete' AND a.created_at<b.lo
        UNION ALL SELECT 1 FROM director.completed_reports cr JOIN members m ON m.id=cr.owner_id AND m.account_id=c.account_id WHERE cr.completed_at<b.lo
      ))::int new_completers,
      (SELECT count(*) FROM checkouts)::int checkouts,(SELECT count(*) FROM checkouts,bounds b WHERE state<>'paid' AND expires_at<b.hi AND expires_at<=now())::int expired,
      (SELECT count(*) FROM jobs WHERE failed AND NOT fulfilled)::int failed_jobs,
      (SELECT count(*) FROM jobs WHERE (product='human' AND due_at<now() AND status<>'delivered') OR (product<>'human' AND paid_at<now()-interval '24 hours' AND NOT fulfilled))::int delayed_jobs`),
    run(`, costs AS (
      SELECT coalesce(o.tier,c.perspective,'unknown') kind,coalesce(c.order_id,c.free_review_id) job,
        sum(c.cost_usd) usd,bool_or(c.incomplete OR c.cost_usd IS NULL) partial FROM director.report_ai_costs c
      LEFT JOIN director.assessment_orders o ON o.id=c.order_id,bounds b WHERE c.occurred_at>=b.lo AND c.occurred_at<b.hi
      AND (o.id IS NULL OR o.livemode) GROUP BY 1,2
    ) SELECT kind,count(job)::int jobs,sum(usd)::float8 usd,avg(usd) FILTER(WHERE NOT partial AND job IS NOT NULL)::float8 average,
      count(*) FILTER(WHERE partial OR job IS NULL)::int incomplete FROM costs GROUP BY kind ORDER BY kind`),
    run(`, costs AS (
      SELECT r.id,sum(c.cost_usd) usd,bool_or(c.incomplete OR c.cost_usd IS NULL) partial FROM cohort_receipts r
      JOIN director.report_ai_costs c ON c.order_id=r.id,bounds b WHERE c.occurred_at<b.hi GROUP BY r.id
    ) SELECT r.product,count(DISTINCT r.account_id) FILTER(WHERE r.cash>0)::int buyers,count(*)::int orders,
      sum(r.cash)::float8 cash,sum(r.fee)::float8 fees,sum(c.usd)::float8 ai,sum(h.actual_cost_pence)::float8 labour,
      count(*) FILTER(WHERE r.product='human' AND h.actual_cost_pence IS NULL)::int human_unpriced,
      count(*) FILTER(WHERE r.fee IS NULL OR c.usd IS NULL OR c.partial OR NOT EXISTS(SELECT 1 FROM director.audit a,bounds b WHERE a.event_key='commercial-fulfilled:'||r.id AND a.created_at<b.hi))::int unknown
    FROM cohort_receipts r LEFT JOIN costs c ON c.id=r.id LEFT JOIN director.human_reviews h ON h.order_id=r.id
    WHERE r.product<>'contribution' GROUP BY r.product
    UNION ALL SELECT 'all',count(DISTINCT account_id) FILTER(WHERE cash>0)::int,count(*)::int,sum(cash)::float8,NULL,NULL,NULL,NULL,NULL FROM cohort_receipts WHERE product<>'contribution'`),
    run(`, uploaded AS (
      SELECT m.account_id,a.resource_id report,a.created_at uploaded FROM director.audit a JOIN members m ON m.id=a.actor_id AND m.class='customer',bounds b
      WHERE a.action='commercial-upload' AND coalesce(a.metadata->>'origin','') NOT IN ('test','founder') AND a.created_at>=b.lo AND a.created_at<b.hi
    ), selected AS (
      SELECT u.*,c.first_completed FROM uploaded u JOIN cohort c USING(account_id,report) WHERE c.selected_at>=u.uploaded
    ), viewed AS (
      SELECT s.account_id,s.report,a.resource_id review,a.created_at shown FROM selected s
      JOIN director.audit done ON done.action='commercial-complete' AND done.metadata->>'report'=s.report AND done.created_at=s.first_completed
      JOIN director.audit a ON a.action='commercial-offer' AND a.resource_id=done.resource_id
      JOIN members m ON m.id=a.actor_id AND m.account_id=s.account_id,bounds b WHERE a.created_at>=s.first_completed AND a.created_at<b.hi
    ), opened AS (
      SELECT DISTINCT v.account_id,o.id,o.paid_at FROM viewed v JOIN director.assessment_orders o ON o.review_id::text=v.review AND o.report_id::text=v.report
      JOIN members m ON m.id=o.owner_id AND m.account_id=v.account_id,bounds b WHERE o.livemode AND o.stripe_session_id IS NOT NULL AND o.created_at>=v.shown AND o.created_at<b.hi
    ), bought AS (SELECT op.* FROM opened op JOIN period_receipts r ON r.id=op.id AND r.cash>0)
    SELECT (SELECT count(DISTINCT account_id) FROM uploaded)::int uploaded,(SELECT count(DISTINCT account_id) FROM selected)::int selected,
      (SELECT count(DISTINCT account_id) FROM selected WHERE first_completed IS NOT NULL)::int completed,
      (SELECT count(DISTINCT account_id) FROM viewed)::int viewed,(SELECT count(DISTINCT account_id) FROM opened)::int opened,
      (SELECT count(DISTINCT account_id) FROM bought)::int paid,(SELECT count(DISTINCT account_id) FROM bought p,bounds b WHERE EXISTS(
        SELECT 1 FROM director.audit a WHERE a.event_key='commercial-fulfilled:'||p.id AND a.created_at>=p.paid_at AND a.created_at<b.hi
        UNION ALL SELECT 1 FROM director.human_reviews h WHERE h.order_id=p.id AND h.status='delivered' AND h.completed_at<b.hi
      ))::int delivered`),
    run(`, origin AS (
      SELECT a.resource_id report,a.created_at,coalesce(r.entry_platform,a.metadata->>'platform','unknown') platform
      FROM director.audit a LEFT JOIN director.reports r ON r.id::text=a.resource_id WHERE a.action='commercial-upload'
    ), incoming AS (
      SELECT o.platform,count(DISTINCT o.report)::int uploads FROM origin o,bounds b WHERE o.created_at>=b.lo AND o.created_at<b.hi GROUP BY o.platform
    ), payments AS (
      SELECT coalesce(o.platform,'unknown') platform,count(*)::int payments,sum(r.cash)::float8 cash
      FROM period_receipts r LEFT JOIN origin o ON o.report=r.report_id::text GROUP BY 1
    ) SELECT f.platform,coalesce(i.uploads,0) uploads,coalesce(p.payments,0) payments,coalesce(p.cash,0) cash
      FROM unnest(ARRAY['mid','sorp2026','unknown']) f(platform) LEFT JOIN incoming i USING(platform) LEFT JOIN payments p USING(platform)`),
    readCommercialPolicy(),
  ]);
  return {
    products,
    days,
    totals: totals[0],
    perspectives,
    acquisition: acquisition[0],
    generation,
    mix,
    journey: journey[0],
    platforms,
    humanEstimate: policy.tiers.human.labour,
    feeFixed: policy.paymentFixedPence,
    feeBps: policy.paymentFeeBps,
  };
}
