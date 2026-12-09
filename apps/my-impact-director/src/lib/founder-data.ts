import { FOUNDER_OWNER } from "./founder-policy";
import { upgradeAnalytics } from "./upgrade-analytics";
import { earnedAssessmentOrder } from "./assessment-entitlement-sql";
import { founderReportCosts } from "./founder-report-costs";
import { inspectionConsent } from "./founder-consent";
import { reportTotal, reportScoreProjection } from "./report-total";
import type { ReviewResult } from "./pipeline";
import { accountScope, matchesScope } from "./founder-scopes";
import type { CostScope, Scope } from "./founder-filters";
import { query } from "./db";
export const PAID_STATUS_SQL =
  "paid_at IS NOT NULL AND status IN ('succeeded','partially_refunded','refunded')";
const msiPayments = `(SELECT id,owner_id,amount_pence,refunded_pence,livemode,status,created_at,paid_at,
 'Voluntary support'::text AS source FROM director.contributions
 UNION ALL SELECT id,owner_id,amount_pence,refunded_pence,livemode,
 CASE WHEN state<>'paid' THEN state WHEN refunded_pence=paid_pence THEN 'refunded'
 WHEN refunded_pence>0 THEN 'partially_refunded' ELSE 'succeeded' END,
 created_at,paid_at,'MSI report · '||tier FROM director.assessment_orders)`;
export function funnelRates(counts: number[]) {
  return counts.map((count, i) => ({
    count,
    rate:
      i && counts[i - 1] > 0
        ? Math.round((count / counts[i - 1]) * 1000) / 10
        : null,
    dropoff: i ? Math.max(0, counts[i - 1] - count) : null,
  }));
}
export const attentionPredicate = `f.status NOT IN ('resolved','actioned') AND (
 f.status='new' OR f.human_attention OR (f.rating<=2 AND f.comment<>'') OR
 (f.reply_consent AND mail.accepted_at IS NULL) OR (f.analysis->'categories') ? 'bug' OR
 f.analysis->>'theme' IN ('billing','account access','report accuracy','reliability'))`;
const feedbackFrom = `FROM director.feedback f LEFT JOIN director.feedback_mail mail ON mail.feedback_id=f.id AND mail.kind='reply'
 LEFT JOIN members m ON m.id=f.owner_id`;
function effectiveOrigin(alias: "r" | "v") {
  return `CASE WHEN ${alias}.origin='test' OR actor.class='test' THEN 'test' WHEN actor.class='founder' OR r.consent_version='founder-invitation-v1' THEN 'founder' ELSE ${alias}.origin END`;
}
const completedResult = `v.status='complete' AND jsonb_typeof(v.result->'scores')='object' AND
 (v.framework IS NULL OR jsonb_typeof(v.result->'scores'->v.framework)='object')`;
// Completion receipts survive report deletion. An order also identifies a buyer
// who obtained the free result through a shared workspace or linked sign-in.
const reviewCustomers = `review_customers AS (
 SELECT m.account_id,bool_or(activity.upgraded) AS upgraded
 FROM (
   SELECT owner_id,false AS upgraded FROM director.completed_reports
   UNION ALL
   SELECT o.owner_id,(${earnedAssessmentOrder}) AS upgraded FROM director.assessment_orders o
   WHERE o.livemode AND o.state='paid' AND o.paid_pence>0 AND (o.meeting_at IS NULL OR o.meeting_state='confirmed')
 ) activity JOIN members m ON m.id=activity.owner_id GROUP BY m.account_id
)`;
const commercialScope = `${accountScope},
 people AS (SELECT * FROM accounts WHERE ${matchesScope("class", "$1")}),
 uploads AS (SELECT r.id,r.initiated_by,r.created_at FROM director.reports r LEFT JOIN members actor ON actor.id=r.initiated_by WHERE ${matchesScope(effectiveOrigin("r"), "$1")}),
 assessments AS (SELECT v.id,v.report_id,v.initiated_by,v.framework,v.status,(${completedResult}) AS completed,v.created_at,v.updated_at FROM director.reviews v JOIN director.reports r ON r.id=v.report_id LEFT JOIN members actor ON actor.id=v.initiated_by WHERE framework IS DISTINCT FROM 'document' AND ${matchesScope(effectiveOrigin("v"), "$1")}),
 enquiries AS (SELECT e.*,m.account_id FROM director.enquiries e JOIN members m ON m.id=e.owner_id WHERE service<>'feedback' AND ${matchesScope("m.class", "$1")}),
 payments AS (SELECT c.*,m.account_id FROM ${msiPayments} c LEFT JOIN members m ON m.id=c.owner_id WHERE livemode AND ${PAID_STATUS_SQL} AND ${matchesScope("m.class", "$1")})`;
export async function founderOverview(scope: Scope = "customer") {
  const [metrics] = await query(
    `${commercialScope}, ${reviewCustomers} SELECT
 (SELECT count(*) FROM review_customers c JOIN people p ON p.id=c.account_id) AS review_customers,
 (SELECT count(*) FROM review_customers c JOIN people p ON p.id=c.account_id WHERE c.upgraded) AS upgraded_customers,
 (SELECT count(*) FROM people) AS accounts,
 (SELECT count(*) FROM people WHERE created_at>=date_trunc('day',now(),'Africa/Kampala')) AS today,
 (SELECT count(*) FROM people WHERE created_at>=date_trunc('week',now(),'Africa/Kampala')) AS week,
 (SELECT count(*) FROM people WHERE created_at>=date_trunc('month',now(),'Africa/Kampala')) AS month,
 (SELECT count(*) FROM people WHERE last_seen>=now()-interval '30 days') AS active,
 (SELECT count(*) FROM uploads) AS uploads,(SELECT count(*) FROM assessments) AS started,
 (SELECT count(*) FROM assessments WHERE completed) AS completed,
 (SELECT count(*) FROM assessments WHERE status='failed') AS failed,
 (SELECT count(*) FROM enquiries) AS enquiries,(SELECT count(*) FROM enquiries WHERE converted_at IS NOT NULL) AS conversions,
 (SELECT count(*) FROM payments) AS payments,(SELECT count(DISTINCT account_id) FROM payments) AS paying_people,
 (SELECT coalesce(sum(amount_pence),0) FROM payments) AS gross_pence,(SELECT coalesce(sum(refunded_pence),0) FROM payments) AS refunded_pence,
 (SELECT count(*) ${feedbackFrom} WHERE ${attentionPredicate}) AS inbox_count,
 (SELECT count(*) ${feedbackFrom} WHERE ${attentionPredicate} AND ${matchesScope("m.class", "$1")}) AS feedback_count,
 (SELECT coalesce(sum(count),0) FROM director.daily_metrics WHERE event='browser_session_started') AS visitor_sessions`,
    [scope],
  );
  const frameworks = await query(
    `${commercialScope} SELECT framework,count(*) FILTER(WHERE completed) AS completed,count(*) FILTER(WHERE status='failed') AS failed,count(*) FILTER(WHERE status IN ('queued','running')) AS preparing FROM assessments WHERE framework IS NOT NULL GROUP BY framework`,
    [scope],
  );
  const [cohort] = await query(
    `${commercialScope}, journey AS (
 SELECT p.id,u.t AS uploaded,v.t AS completed,e.t AS enquired,c.t AS paid FROM people p
 LEFT JOIN LATERAL (SELECT min(r.created_at) AS t FROM uploads r JOIN members m ON m.id=r.initiated_by WHERE m.account_id=p.id AND r.created_at>=p.created_at) u ON true
 LEFT JOIN LATERAL (SELECT min(v.updated_at) AS t FROM assessments v JOIN members m ON m.id=v.initiated_by WHERE m.account_id=p.id AND v.completed AND v.updated_at>=u.t) v ON true
 LEFT JOIN LATERAL (SELECT min(created_at) AS t FROM enquiries WHERE account_id=p.id AND created_at>=v.t) e ON true
 LEFT JOIN LATERAL (SELECT min(paid_at) AS t FROM payments WHERE account_id=p.id AND paid_at>=e.t) c ON true)
 SELECT count(*) AS registered,count(uploaded) AS uploaded,count(completed) AS completed,count(enquired) AS enquired,count(paid) AS paid FROM journey`,
    [scope],
  );
  const feedback =
    await query(`${accountScope} SELECT f.id,f.page,f.framework,f.rating,f.comment,f.priority,f.reply_consent,coalesce(m.class,'unclassified') AS class,f.analysis->>'theme' AS theme ${feedbackFrom}
 WHERE ${attentionPredicate} ORDER BY (f.priority='urgent') DESC,(f.priority='high') DESC,f.created_at DESC,f.id LIMIT 6`);
  const attention = await query(
    `${commercialScope}, tasks AS (
 SELECT e.created_at,'Service enquiry · '||e.service AS label,e.account_id AS person,'enquiry-'||e.id AS anchor,1 AS priority FROM enquiries e WHERE e.status='new'
 UNION ALL SELECT v.updated_at,'Assessment '||v.status,m.account_id,'report-'||r.id,CASE WHEN v.status='failed' THEN 2 ELSE 4 END FROM assessments v JOIN director.reports r ON r.id=v.report_id JOIN members m ON m.id=r.owner_id WHERE (v.status='failed' OR v.completed)
 UNION ALL SELECT paid_at,source,account_id,'payment-'||id,3 FROM payments
 UNION ALL SELECT created_at,'New registration',id,'overview',5 FROM people)
 SELECT * FROM tasks WHERE person IS NOT NULL AND created_at>=now()-interval '30 days' ORDER BY priority,created_at DESC,person LIMIT 8`,
    [scope],
  );
  const [costs, upgrades] = await Promise.all([
    costAttribution(0),
    upgradeAnalytics(scope),
  ]);
  metrics.ai_cost_usd = costs.reduce((sum, r) => sum + Number(r.cost_usd), 0);
  return {
    metrics,
    upgrades,
    frameworks,
    feedback,
    attention,
    funnel: funnelRates(
      [
        cohort.registered,
        cohort.uploaded,
        cohort.completed,
        cohort.enquired,
        cohort.paid,
      ].map(Number),
    ),
  };
}

export async function costAttribution(days: number) {
  return query(
    `${accountScope}, costs AS (
 SELECT coalesce(${effectiveOrigin("v")},'unclassified') AS class,p.cost_usd,p.created_at FROM director.processing_events p JOIN director.reviews v ON v.id=p.review_id JOIN director.reports r ON r.id=v.report_id LEFT JOIN members actor ON actor.id=v.initiated_by
 UNION ALL SELECT coalesce(m.class,'unclassified'),u.cost_usd,u.created_at FROM director.feedback_ai_usage u LEFT JOIN director.feedback f ON f.id=u.feedback_id LEFT JOIN members m ON m.id=f.owner_id)
 SELECT class,coalesce(sum(cost_usd),0) AS cost_usd FROM costs WHERE $1=0 OR created_at>=now()-make_interval(days=>$1) GROUP BY class ORDER BY class`,
    [days],
  );
}
const directory = `${accountScope}, ${reviewCustomers},
 report_counts AS (SELECT m.account_id,count(*) AS n FROM director.reports r JOIN members m ON m.id=r.initiated_by GROUP BY m.account_id),
 review_counts AS (SELECT m.account_id,count(*) AS n FROM director.reviews v JOIN members m ON m.id=v.initiated_by WHERE v.framework IS DISTINCT FROM 'document' AND ${completedResult} GROUP BY m.account_id),
 enquiry_counts AS (SELECT m.account_id,count(*) AS n,(array_agg(e.status ORDER BY e.created_at DESC,e.id))[1] AS latest
 FROM director.enquiries e JOIN members m ON m.id=e.owner_id WHERE e.service<>'feedback' GROUP BY m.account_id),
 payment_counts AS (SELECT m.account_id,count(*) FILTER(WHERE ${PAID_STATUS_SQL}) AS n,(array_agg(c.status ORDER BY c.created_at DESC,c.id))[1] AS latest
 FROM ${msiPayments} c JOIN members m ON m.id=c.owner_id WHERE c.livemode GROUP BY m.account_id),
 directory AS (SELECT a.*,CASE WHEN customers.upgraded THEN 'upgraded' WHEN customers.account_id IS NOT NULL THEN 'free' ELSE 'none' END AS review_plan,u.name,u.email,u.organisation,u.email_verified_at,u.last_auth_method,a.class AS account_class,
 coalesce(rc.n,0) AS reports,coalesce(vc.n,0) AS assessments,coalesce(ec.n,0) AS enquiries,coalesce(pc.n,0) AS payments,ec.latest AS enquiry_status,pc.latest AS payment_status,
 (SELECT l.action FROM director.audit l JOIN members m ON m.id=l.actor_id WHERE m.account_id=a.id ORDER BY l.created_at DESC,l.id DESC LIMIT 1) AS latest_activity
 FROM accounts a JOIN director.users u ON u.id=a.id LEFT JOIN review_customers customers ON customers.account_id=a.id LEFT JOIN report_counts rc ON rc.account_id=a.id LEFT JOIN review_counts vc ON vc.account_id=a.id
 LEFT JOIN enquiry_counts ec ON ec.account_id=a.id LEFT JOIN payment_counts pc ON pc.account_id=a.id)`;
export async function founderAccounts(
  q: string,
  page: number,
  scope: Scope = "all",
  filter = "",
  sort = "active",
) {
  const order =
    sort === "reports"
      ? "reports"
      : sort === "registered"
        ? "created_at"
        : "last_seen";
  return query(
    `${directory} SELECT d.*,count(*) OVER() AS total FROM directory d WHERE ${matchesScope("class", "$3")}
 AND ($1='' OR EXISTS(SELECT 1 FROM members m JOIN director.users u ON u.id=m.id WHERE m.account_id=d.id AND strpos(lower(concat_ws(' ',u.name,u.email,u.organisation)),lower($1))>0)
 OR EXISTS(SELECT 1 FROM director.verified_addresses va JOIN members m ON m.id=va.owner_id WHERE m.account_id=d.id AND strpos(lower(va.email),lower($1))>0)
 OR EXISTS(SELECT 1 FROM director.reports r WHERE strpos(lower(r.title),lower($1))>0 AND ${associatedReports("d.id")}))
 AND CASE $4 WHEN 'free' THEN review_plan='free' WHEN 'upgraded' THEN review_plan='upgraded' WHEN 'reports' THEN reports>0 WHEN 'assessments' THEN assessments>0 WHEN 'enquiries' THEN enquiries>0 WHEN 'paid' THEN payments>0 WHEN 'recent' THEN last_seen>=now()-interval '30 days' ELSE true END
 ORDER BY (class='customer') DESC,${order} DESC,id LIMIT 30 OFFSET $2`,
    [q, (page - 1) * 30, scope, filter],
  );
}
function associatedReports(person: string) {
  return `(EXISTS(SELECT 1 FROM members m WHERE m.id=r.owner_id AND m.account_id=${person}) OR EXISTS(
 SELECT 1 FROM director.review_grants g JOIN director.reviews gv ON gv.id=g.review_id JOIN members m ON m.id=g.owner_id WHERE gv.report_id=r.id AND m.account_id=${person}))`;
}

export async function founderActivity(q: string, days: number) {
  return query(
    `${accountScope}, activity AS (
 SELECT u.created_at,'account-created' AS action,u.id AS actor_id,u.id AS resource,'Registered account' AS detail FROM accounts u
 UNION ALL SELECT r.created_at,'report-uploaded' AS action,r.initiated_by AS actor_id,r.id::text AS resource,r.title AS detail FROM director.reports r
 UNION ALL SELECT v.created_at,'review-started',v.initiated_by,v.id::text,COALESCE(v.framework,'legacy') FROM director.reviews v JOIN director.reports r ON r.id=v.report_id WHERE v.framework IS DISTINCT FROM 'document'
 UNION ALL SELECT v.updated_at,'review-'||v.status,v.initiated_by,v.id::text,COALESCE(v.framework,'legacy') FROM director.reviews v JOIN director.reports r ON r.id=v.report_id WHERE v.status IN ('complete','failed') AND v.framework IS DISTINCT FROM 'document'
 UNION ALL SELECT g.created_at,'report-saved',g.owner_id,g.review_id::text,'Private account access' FROM director.review_grants g
 UNION ALL SELECT a.created_at,a.action,a.actor_id,a.resource_id,'Account event' FROM director.audit a WHERE a.action NOT LIKE 'service-intent:%'
 UNION ALL SELECT e.created_at,'enquiry-created',e.owner_id,e.id::text,e.service FROM director.enquiries e WHERE e.service<>'feedback'
 UNION ALL SELECT c.paid_at,c.source,c.owner_id,c.id::text,(CASE WHEN c.livemode THEN 'Live' ELSE 'Test' END)||' · '||(c.amount_pence/100.0)::text||' GBP' FROM ${msiPayments} c WHERE ${PAID_STATUS_SQL}
 ) SELECT a.*,u.email FROM activity a LEFT JOIN director.users u ON u.id=a.actor_id WHERE ($1='' OR u.email ILIKE $2 OR a.action ILIKE $2 OR a.detail ILIKE $2) AND ($3=0 OR a.created_at>=now()-make_interval(days=>$3)) ORDER BY a.created_at DESC LIMIT 100`,
    [q, `%${q}%`, days],
  );
}
export async function founderReviews(
  q: string,
  status: string,
  days: number,
  owner: string,
) {
  return query(
    `SELECT v.id,v.framework,v.status,v.stage,v.created_at,v.updated_at,v.cost_usd,v.error_code,r.title,r.organisation,u.email,r.quality_consent,
 (r.expires_at>now() AND ${inspectionConsent}) AS inspection_allowed,r.expires_at>now() AS available, (coalesce(u.canonical_owner_id,u.id)=$5 AND r.expires_at>now() AND v.status='complete' AND v.version LIKE '%-snapshot-v1-%' AND coalesce(r.report_context->>'stage','published')='published' AND v.framework IN ('claims','excellence')) AS outreach_available
 FROM director.reviews v JOIN director.reports r ON r.id=v.report_id JOIN director.users u ON u.id=r.owner_id WHERE v.framework IS DISTINCT FROM 'document' AND ($1='' OR v.status=$1) AND (r.title ILIKE $2 OR u.email ILIKE $2) AND ($3=0 OR v.created_at>=now()-make_interval(days=>$3)) AND ($4='' OR COALESCE(u.canonical_owner_id,u.id)=$4) ORDER BY v.created_at DESC LIMIT 100`,
    [status, `%${q}%`, days, owner, FOUNDER_OWNER],
  );
}
export async function founderEnquiries(
  q: string,
  status: string,
  days: number,
  owner: string,
) {
  return query(
    `SELECT e.id,e.service,e.created_at,e.status,e.converted_at,e.share_review,e.review_id,e.message,COALESCE(e.contact_email,u.email) AS email,COALESCE(e.contact_name,u.name) AS name FROM director.enquiries e JOIN director.users u ON u.id=e.owner_id WHERE e.service<>'feedback' AND ($1='' OR e.status=$1) AND (COALESCE(e.contact_email,u.email) ILIKE $2 OR e.message ILIKE $2) AND ($3=0 OR e.created_at>=now()-make_interval(days=>$3)) AND ($4='' OR COALESCE(u.canonical_owner_id,u.id)=$4) ORDER BY e.created_at DESC LIMIT 100`,
    [status, `%${q}%`, days, owner],
  );
}
export async function founderCosts(
  days: number,
  search = "",
  page = 1,
  costScope: CostScope = "all",
  preparation = false,
) {
  const summary = await query(
    `SELECT COALESCE(model,'Historical model not recorded') AS model,count(*) AS requests,COALESCE(sum(input_tokens),0) AS input_tokens,COALESCE(sum(output_tokens),0) AS output_tokens,COALESCE(sum(cost_usd),0) AS cost_usd,count(*) FILTER(WHERE status='failed' OR error_code IS NOT NULL) AS errors,count(*) FILTER(WHERE input_tokens IS NULL OR output_tokens IS NULL) AS missing_token_records FROM director.processing_events WHERE (model IS NOT NULL OR cost_usd>0) AND ($1=0 OR created_at>=now()-make_interval(days=>$1)) GROUP BY model ORDER BY sum(cost_usd) DESC`,
    [days],
  );
  const daily = await query(
    `SELECT (created_at AT TIME ZONE 'Africa/Kampala')::date AS day,COALESCE(sum(cost_usd),0) AS cost_usd,count(*) FILTER(WHERE model IS NOT NULL OR cost_usd>0) AS requests,count(*) FILTER(WHERE error_code IS NOT NULL) AS errors FROM director.processing_events WHERE ($1=0 OR created_at>=now()-make_interval(days=>$1)) GROUP BY 1 ORDER BY 1 DESC LIMIT 90`,
    [days],
  );
  const frameworks = await query(
    `SELECT COALESCE(v.framework,'legacy') AS framework,count(DISTINCT v.id) AS reviews,count(DISTINCT v.id) FILTER(WHERE v.status='complete') AS completed,COALESCE(sum(p.cost_usd),0) AS cost_usd FROM director.reviews v LEFT JOIN director.processing_events p ON p.review_id=v.id WHERE ($1=0 OR v.created_at>=now()-make_interval(days=>$1)) GROUP BY v.framework ORDER BY v.framework`,
    [days],
  );
  const [documents] = await query(
    `SELECT count(*) AS completed_documents,COALESCE(sum(cost),0) AS cost_usd FROM (SELECT r.id,COALESCE(sum(v.cost_usd),0) AS cost FROM director.reports r JOIN director.reviews v ON v.report_id=r.id WHERE ($1=0 OR r.created_at>=now()-make_interval(days=>$1)) GROUP BY r.id HAVING count(DISTINCT v.framework) FILTER(WHERE v.status='complete' AND v.framework IN ('claims','excellence','report'))=3) d`,
    [days],
  );
  const reportCosts = await founderReportCosts(
    days,
    search,
    page,
    costScope,
    preparation,
  );
  const feedback = await query(
    `SELECT model,count(*) AS requests,COALESCE(sum(input_tokens),0) AS input_tokens,COALESCE(sum(output_tokens),0) AS output_tokens,COALESCE(sum(cost_usd),0) AS cost_usd,count(*) FILTER(WHERE failure IS NOT NULL) AS errors,count(*) FILTER(WHERE cost_usd IS NULL) AS unconfirmed FROM director.feedback_ai_usage WHERE ($1=0 OR created_at>=now()-make_interval(days=>$1)) GROUP BY model ORDER BY sum(cost_usd) DESC`,
    [days],
  );
  return {
    summary,
    daily,
    frameworks,
    documents,
    ...reportCosts,
    feedback,
    attribution: await costAttribution(days),
  };
}

export async function founderProfile(id: string) {
  const [person] = await query(
    `${directory} SELECT * FROM directory WHERE id=$1`,
    [id],
  );
  if (!person) return null;
  const reports = await query(
    `${accountScope} SELECT r.id,r.title,r.organisation,r.reporting_period,r.created_at,r.origin,
 r.expires_at>now() AS available,r.founder_source_consent,om.account_id AS owner,
 (SELECT v.id FROM director.reviews v WHERE v.report_id=r.id ORDER BY (v.framework='document') DESC NULLS LAST,v.created_at,v.id LIMIT 1) AS root_id,
 coalesce((SELECT jsonb_agg(jsonb_build_object('id',v.id,'framework',v.framework,'status',CASE WHEN v.status='complete' AND NOT coalesce((${completedResult}),false) THEN 'Result unavailable' ELSE v.status END,'origin',v.origin,'error',v.error_code,
 'updated',v.updated_at,'publication',${reportScoreProjection},'scores',CASE WHEN v.status='complete' THEN jsonb_build_object('claims',v.result#>'{scores,claims,overall}','excellence',v.result#>'{scores,excellence,overall}') END,'legacy_frameworks',CASE WHEN v.framework IS NULL THEN ARRAY(SELECT f FROM unnest(ARRAY['claims','excellence']) f WHERE v.result->'scores' ? f) END,
 'allowed',${inspectionConsent}) ORDER BY v.created_at DESC,v.id)
 FROM director.reviews v WHERE v.report_id=r.id AND v.framework IS DISTINCT FROM 'document'),'[]') AS assessments
 FROM director.reports r JOIN members om ON om.id=r.owner_id WHERE ${associatedReports("$1")} ORDER BY r.created_at DESC,r.id`,
    [id],
  );
  for (const r of reports) {
    for (const a of r.assessments as {
      publication?: ReviewResult;
      scores: Record<string, number | null>;
    }[]) {
      if (a.publication && a.scores)
        a.scores.report = reportTotal(a.publication);
      delete a.publication;
    }
  }
  const enquiries = await query(
    `${accountScope} SELECT e.id,e.service,e.message,e.status,e.created_at,e.converted_at,e.contact_email,e.contact_name
 FROM director.enquiries e JOIN members m ON m.id=e.owner_id WHERE m.account_id=$1 AND service<>'feedback' ORDER BY e.created_at DESC`,
    [id],
  );
  const payments = await query(
    `${accountScope} SELECT c.source,c.id,c.amount_pence,c.refunded_pence,c.livemode,c.status,c.created_at,c.paid_at FROM ${msiPayments} c JOIN members m ON m.id=c.owner_id WHERE m.account_id=$1 ORDER BY c.created_at DESC`,
    [id],
  );
  const notes = await query(
    `${accountScope} SELECT l.id,l.reason,l.created_at,u.name,u.email FROM director.audit l JOIN director.users u ON u.id=l.actor_id JOIN members m ON m.id=l.resource_id WHERE l.action='founder-note' AND m.account_id=$1 ORDER BY l.created_at DESC,l.id DESC`,
    [id],
  );
  const contacts = await query(
    `${accountScope} SELECT DISTINCT a.email FROM director.verified_addresses a JOIN members m ON m.id=a.owner_id WHERE m.account_id=$1 ORDER BY email`,
    [id],
  );
  const history = await query(
    `${accountScope}, events AS (
 SELECT a.created_at,'Account registered' AS label,NULL AS detail,NULL::text AS feedback FROM accounts a WHERE a.id=$1
 UNION ALL SELECT r.created_at,CASE WHEN r.consent_version='founder-invitation-v1' THEN 'Shared review saved' ELSE 'Report uploaded' END,coalesce(r.origin,'unclassified'),NULL FROM director.reports r WHERE ${associatedReports("$1")}
 UNION ALL SELECT v.created_at,'Assessment started',coalesce(v.framework,'Legacy assessment'),NULL FROM director.reviews v JOIN director.reports r ON r.id=v.report_id WHERE v.framework IS DISTINCT FROM 'document' AND ${associatedReports("$1")}
 UNION ALL SELECT v.updated_at,'Assessment '||v.status,coalesce(v.framework,'Legacy assessment'),NULL FROM director.reviews v JOIN director.reports r ON r.id=v.report_id WHERE v.framework IS DISTINCT FROM 'document' AND v.status IN ('complete','failed') AND ${associatedReports("$1")}
 UNION ALL SELECT a.created_at,CASE a.action WHEN 'commercial-view' THEN 'Digital review viewed' WHEN 'commercial-offer' THEN 'Paid options viewed' WHEN 'commercial-select' THEN 'Intelligence level considered' WHEN 'perspective-explored' THEN 'Perspective explored' ELSE 'Checkout started' END,coalesce(a.metadata->>'target',a.metadata->>'perspective'),NULL FROM director.audit a JOIN members m ON m.id=a.actor_id WHERE m.account_id=$1 AND a.action IN ('commercial-view','commercial-offer','commercial-select','perspective-explored','commercial-checkout')
 UNION ALL SELECT g.created_at,'Review saved',NULL,NULL FROM director.review_grants g JOIN members m ON m.id=g.owner_id WHERE m.account_id=$1
 UNION ALL SELECT e.created_at,'Service enquiry',service,NULL FROM director.enquiries e JOIN members m ON m.id=e.owner_id WHERE m.account_id=$1 AND service<>'feedback'
 UNION ALL SELECT e.converted_at,'Enquiry marked converted',service,NULL FROM director.enquiries e JOIN members m ON m.id=e.owner_id WHERE m.account_id=$1 AND e.converted_at IS NOT NULL
 UNION ALL SELECT c.paid_at,c.source,c.status,NULL FROM ${msiPayments} c JOIN members m ON m.id=c.owner_id WHERE m.account_id=$1 AND c.livemode AND ${PAID_STATUS_SQL}
 UNION ALL SELECT f.created_at,'Feedback submitted',f.status,f.id::text FROM director.feedback f JOIN members m ON m.id=f.owner_id WHERE m.account_id=$1
 UNION ALL SELECT coalesce(mail.accepted_at,mail.first_attempt),'Feedback reply',mail.state,f.id::text FROM director.feedback_mail mail JOIN director.feedback f ON f.id=mail.feedback_id JOIN members m ON m.id=f.owner_id WHERE m.account_id=$1 AND mail.kind='reply' AND coalesce(mail.accepted_at,mail.first_attempt) IS NOT NULL
 UNION ALL SELECT d.delivered_at,'Assessment email','Accepted by email provider',NULL FROM director.report_deliveries d JOIN members m ON m.id=d.owner_id WHERE m.account_id=$1 AND d.delivered_at IS NOT NULL)
 SELECT * FROM events ORDER BY created_at DESC,label`,
    [id],
  );
  return { person, reports, enquiries, payments, notes, contacts, history };
}

export const drilldownLabels = {
  accounts: "Registered accounts",
  today: "Accounts registered today",
  week: "Accounts registered this week",
  month: "Accounts registered this month",
  active: "Active accounts in the last 30 days",
  uploads: "Reports uploaded",
  started: "Assessments started",
  completed: "Completed assessments",
  failed: "Failed assessments",
  preparing: "Assessments in preparation",
  enquiries: "Service enquiries",
  conversions: "Converted enquiries",
  paying: "Paying accounts",
  receipts: "Receipts and refunds",
  feedback: "Feedback needing attention",
} as const;
export async function founderDrilldown(
  scope: Scope,
  metric: keyof typeof drilldownLabels,
  framework: string,
  page: number,
) {
  const people = (where: string) =>
    `SELECT p.id AS key,p.created_at AS at,coalesce(nullif(u.name,''),nullif(u.email,''),'Unnamed account') AS label,u.organisation AS detail,'/founder/people/'||p.id AS href FROM people p JOIN director.users u ON u.id=p.id WHERE ${where}`;
  const assessments = (where: string) =>
    `SELECT a.id::text AS key,a.updated_at AS at,r.title AS label,concat_ws(' · ',r.organisation,a.framework,a.status,CASE WHEN r.expires_at<=now() THEN 'Retention expired' END) AS detail,CASE WHEN r.expires_at>now() THEN '/founder/engagement/'||a.id END AS href FROM assessments a JOIN director.reports r ON r.id=a.report_id WHERE (${where}) AND ($2='' OR a.framework=$2)`;
  const enquiries = (where: string) =>
    `SELECT e.id::text AS key,e.created_at AS at,e.service AS label,e.status AS detail,'/founder/people/'||e.account_id||'#enquiry-'||e.id AS href FROM enquiries e WHERE ${where}`;
  const sql: Record<keyof typeof drilldownLabels, string> = {
    accounts: people("true"),
    today: people("p.created_at>=date_trunc('day',now(),'Africa/Kampala')"),
    week: people("p.created_at>=date_trunc('week',now(),'Africa/Kampala')"),
    month: people("p.created_at>=date_trunc('month',now(),'Africa/Kampala')"),
    active: people("p.last_seen>=now()-interval '30 days'"),
    uploads: `SELECT r.id::text AS key,r.created_at AS at,r.title AS label,concat_ws(' · ',r.organisation,CASE WHEN r.expires_at<=now() THEN 'Retention expired' END) AS detail,CASE WHEN r.expires_at>now() AND v.id IS NOT NULL THEN '/founder/engagement/'||v.id WHEN a.id IS NOT NULL THEN '/founder/people/'||a.id||'#report-'||r.id END AS href FROM uploads x JOIN director.reports r ON r.id=x.id LEFT JOIN members m ON m.id=r.owner_id LEFT JOIN accounts a ON a.id=m.account_id LEFT JOIN LATERAL(SELECT id FROM director.reviews WHERE report_id=r.id AND framework IS DISTINCT FROM 'document' ORDER BY created_at,id LIMIT 1)v ON true`,
    started: assessments("true"),
    completed: assessments("a.completed"),
    preparing: assessments("a.status IN ('queued','running')"),
    failed: assessments("a.status='failed'"),
    enquiries: enquiries("true"),
    conversions: enquiries("e.converted_at IS NOT NULL"),
    paying: `SELECT p.account_id AS key,max(p.paid_at) AS at,coalesce(nullif(u.name,''),nullif(u.email,''),'Unnamed account') AS label,count(*)||' receipts' AS detail,'/founder/people/'||p.account_id AS href FROM payments p JOIN director.users u ON u.id=p.account_id GROUP BY p.account_id,u.name,u.email`,
    receipts: `SELECT id::text AS key,paid_at AS at,source AS label,'£'||to_char(amount_pence/100.0,'FM999999990.00')||' received · £'||to_char(refunded_pence/100.0,'FM999999990.00')||' refunded' AS detail,'/founder/people/'||account_id||'#payment-'||id AS href FROM payments`,
    feedback: `SELECT f.id::text AS key,f.created_at AS at,coalesce(f.analysis->>'theme',f.page) AS label,f.status AS detail,'/admin?feedback='||f.id||'#feedback-learning' AS href ${feedbackFrom} WHERE ${attentionPredicate} AND ${matchesScope("m.class", "$1")}`,
  };
  return query(
    `${commercialScope}, listed AS (${sql[metric]}) SELECT *,count(*) OVER()::int AS total FROM listed WHERE $2::text IS NOT NULL ORDER BY at DESC,key LIMIT 40 OFFSET $3`,
    [scope, framework, (page - 1) * 40],
  );
}
