import { query } from "./db";
import { accountScope } from "./founder-scopes";
import { earnedAssessmentOrder } from "./assessment-entitlement-sql";
import { inspectionConsent } from "./founder-consent";
import {
  opportunityLabels,
  sourceLabels,
  relationshipStatuses,
} from "./engagement-options";
import { reportScoreProjection, reportTotal } from "./report-total";
import type { ReviewResult } from "./pipeline";
const specialist = "('discussion','expert-review','human-director')";
const today = "(now() AT TIME ZONE 'Africa/Kampala')::date";
// A verified grant can identify the recipient of an anonymous upload. If several people
// have grants, retain the original ownership instead of guessing who uploaded it.
const cases = `${accountScope}, grants AS (
 SELECT v.report_id,min(m.account_id) AS person FROM director.review_grants g JOIN director.reviews v ON v.id=g.review_id JOIN members m ON m.id=g.owner_id JOIN accounts a ON a.id=m.account_id JOIN director.users recipient ON recipient.id=a.id AND recipient.email_verified_at IS NOT NULL GROUP BY v.report_id HAVING count(DISTINCT m.account_id)=1
), documents AS (
 SELECT r.*,CASE WHEN u.is_anonymous AND coalesce(u.canonical_owner_id,u.id)=u.id THEN coalesce(g.person,m.account_id) ELSE m.account_id END AS person
 FROM director.reports r JOIN director.users u ON u.id=r.owner_id JOIN members m ON m.id=u.id LEFT JOIN grants g ON g.report_id=r.id WHERE r.expires_at>now()
), subjects AS (
 SELECT r.person,r.id AS report,r.title,r.organisation,r.created_at AS uploaded,r.origin AS report_origin,r.consent_version,r.report_context->>'stage' AS stage,v.id AS review,v.framework,v.status AS processing,v.origin AS review_origin,v.updated_at,v.created_at AS started,
 (v.status='complete' AND jsonb_typeof(v.result->'scores')='object' AND (v.framework IS NULL OR jsonb_typeof(v.result->'scores'->v.framework)='object')) AS completed
 FROM documents r LEFT JOIN director.reviews v ON v.report_id=r.id AND v.framework IS DISTINCT FROM 'document'
 UNION ALL SELECT a.id,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,false FROM accounts a WHERE NOT EXISTS(SELECT 1 FROM documents r WHERE r.person=a.id)
), signals AS (
 SELECT m.account_id AS person,a.resource_id AS review,bool_or(a.action='perspective-explored') AS explored,bool_or(a.action IN ('commercial-offer','upgrade-offer-seen')) AS offer,
 bool_or(a.action='commercial-select' AND a.metadata->>'target'='advanced') AS advanced,bool_or(a.action='commercial-select' AND a.metadata->>'target'='ultimate') AS ultimate,
 max(a.created_at) AS last_signal FROM director.audit a JOIN members m ON m.id=a.actor_id WHERE a.action IN ('commercial-offer','commercial-view','upgrade-offer-seen','commercial-select','perspective-explored') GROUP BY 1,2
), orders AS (
 SELECT m.account_id AS person,v.id AS review, bool_or(o.state IN ('creating','open','expired') AND o.stripe_session_id IS NOT NULL) AS checkout,
 max(o.paid_at) FILTER(WHERE ${earnedAssessmentOrder} AND o.paid_pence>0) AS paid,
 (array_agg(o.tier ORDER BY CASE o.tier WHEN 'human' THEN 3 WHEN 'ultimate' THEN 2 ELSE 1 END DESC) FILTER(WHERE ${earnedAssessmentOrder}))[1] AS tier
 FROM director.assessment_orders o JOIN members m ON m.id=o.owner_id JOIN director.reviews v ON v.report_id=o.report_id AND (o.bundle OR o.review_id=v.id) WHERE o.livemode GROUP BY 1,2
), fbs AS (
 SELECT m.account_id AS person,f.review_id, max(f.created_at) AS feedback,bool_or(f.rating>=4 OR f.analysis->'categories' ? 'praise') AS positive,bool_or(f.section IN ('score','finding') OR f.section LIKE 'criterion-%') AS dispute,bool_or(f.analysis->'categories' ? 'suggestion') AS suggestion,bool_or(f.upgrade_barrier IS NOT NULL AND f.upgrade_barrier<>'') AS barrier,bool_or(f.section='usability' OR f.analysis->'categories' ? 'bug' OR f.analysis->>'theme' IN ('reliability','report usability','accessibility','account access')) AS issue FROM director.feedback f JOIN members m ON m.id=f.owner_id GROUP BY 1,2
), records AS (
 SELECT s.*,u.name,NULLIF(u.email,'') AS email,u.is_anonymous,coalesce(nullif(s.organisation,''),u.organisation) AS org,a.created_at AS registered,
 CASE WHEN m.class='test' OR s.review_origin='test' OR s.report_origin='test' OR rel.source='test' THEN 'test'
 WHEN m.class='founder' OR s.review_origin='founder' OR s.report_origin='founder' OR s.consent_version='founder-invitation-v1' THEN 'outreach'
 WHEN rel.source IS NOT NULL THEN rel.source WHEN m.class='customer' THEN 'self' ELSE 'unknown' END AS source,
 coalesce(rel.status,'New') AS status,rel.last_contact::text,rel.next_followup::text,rel.next_followup<=${today} AS due,
 sig.explored,sig.offer,sig.advanced,sig.ultimate,sig.last_signal,o.checkout,o.paid,o.tier,
 greatest(fb.feedback,unlinked.feedback) AS feedback,(fb.positive OR unlinked.positive) AS positive,(fb.dispute OR unlinked.dispute) AS dispute,(fb.suggestion OR unlinked.suggestion) AS suggestion,(fb.barrier OR unlinked.barrier) AS barrier,(fb.issue OR unlinked.issue) AS issue,
 human.at AS human, greatest(s.updated_at,s.uploaded,sig.last_signal,o.paid,fb.feedback,unlinked.feedback,human.at,a.created_at) AS recent
 FROM subjects s JOIN director.users u ON u.id=s.person AND u.retired_at IS NULL JOIN members m ON m.id=u.id LEFT JOIN accounts a ON a.id=u.id
 LEFT JOIN director.founder_followups rel ON rel.owner_id=u.id LEFT JOIN signals sig ON sig.person=u.id AND sig.review=s.review::text
 LEFT JOIN orders o ON o.person=u.id AND o.review=s.review LEFT JOIN fbs fb ON fb.person=u.id AND fb.review_id=s.review LEFT JOIN fbs unlinked ON unlinked.person=u.id AND unlinked.review_id IS NULL
 LEFT JOIN LATERAL(SELECT max(e.created_at) AS at FROM director.enquiries e JOIN members em ON em.id=e.owner_id WHERE em.account_id=u.id AND e.service IN ${specialist} AND (e.review_id IS NULL OR e.review_id=s.review)) human ON true
)`;
const conditions: Record<keyof typeof opportunityLabels, string> = {
  all: "true",
  attention:
    "status NOT IN ('Converted','No further action') AND (due OR status='To contact' OR (status='New' AND (registered IS NOT NULL OR completed OR feedback IS NOT NULL OR human IS NOT NULL OR checkout)) OR (greatest(feedback,human,paid,last_signal) AT TIME ZONE 'Africa/Kampala')::date>last_contact::date)",
  due: "due AND status NOT IN ('Converted','No further action')",
  new: "registered>=now()-interval '7 days'",
  complete: "completed",
  perspective: "explored",
  offer: "offer",
  advanced: "advanced AND tier IS NULL",
  ultimate: "ultimate AND tier IS NULL",
  checkout: "checkout AND tier IS NULL",
  paid: "paid IS NOT NULL",
  human: "human IS NOT NULL",
  feedback: "feedback IS NOT NULL",
  positive: "positive",
  dispute: "dispute",
  suggestion: "suggestion",
  barrier: "barrier",
  issue: "issue",
};
export type EngagementParams = Record<string, string | undefined>;
export function engagementFilters(p: EngagementParams) {
  const source = Object.hasOwn(sourceLabels, p.source ?? "")
    ? p.source!
    : "customer";
  const filter = Object.hasOwn(conditions, p.filter ?? "")
    ? (p.filter as keyof typeof conditions)
    : "attention";
  return {
    source,
    filter,
    status: relationshipStatuses.find((s) => s === p.status) || "",
    q: (typeof p.q === "string" ? p.q : "").trim().slice(0, 150),
    page: Math.max(1, Math.min(1000000, Math.floor(Number(p.page) || 1))),
    sort: p.sort === "due" ? "due" : "recent",
  };
}
const scopeClause =
  "($1='all' OR ($1='customer' AND source IN ('self','organic','existing')) OR source=$1)";
export async function engagementList(params: EngagementParams) {
  const p = engagementFilters(params);
  return query(
    `${cases} SELECT *,count(*) OVER()::int AS total FROM records WHERE ${scopeClause} AND (${conditions[p.filter]}) AND ($2='' OR status=$2) AND ($3='' OR strpos(lower(concat_ws(' ',name,email,org,title)),lower($3))>0) ORDER BY ${p.sort === "due" ? "next_followup NULLS LAST," : ""}recent DESC NULLS LAST,person,review LIMIT 30 OFFSET $4`,
    [p.source, p.status, p.q, (p.page - 1) * 30],
  );
}
export async function engagementNotices() {
  // One notification per underlying event, even when a person owns several assessments.
  return query(
    `${cases}, notices AS (
 SELECT DISTINCT ON(review) greatest(registered,updated_at) AS at,'Registered customer with a completed review' AS label,person,review,org FROM records WHERE source IN ('organic','self','existing') AND completed AND registered IS NOT NULL
 UNION ALL SELECT o.paid_at,'Paid review purchased',m.account_id,x.review,coalesce(x.org,buyer.organisation,buyer.name) FROM director.assessment_orders o JOIN members m ON m.id=o.owner_id JOIN director.users buyer ON buyer.id=m.account_id AND buyer.retired_at IS NULL LEFT JOIN records x ON x.person=m.account_id AND x.review=o.review_id WHERE o.livemode AND o.paid_at IS NOT NULL AND o.paid_pence>0 AND m.class='customer' AND x.source IS DISTINCT FROM 'test'
 UNION ALL SELECT f.created_at,'Feedback received',m.account_id,f.review_id,coalesce(u.organisation,u.name) FROM director.feedback f JOIN members m ON m.id=f.owner_id JOIN director.users u ON u.id=m.account_id WHERE EXISTS(SELECT 1 FROM records x WHERE x.person=m.account_id AND x.source IN ('self','organic','existing','outreach') AND (f.review_id IS NULL OR x.review=f.review_id)) AND m.class NOT IN ('test','founder')
 UNION ALL SELECT e.created_at,'Specialist enquiry',m.account_id,(SELECT review FROM records x WHERE x.person=m.account_id AND x.review=e.review_id),coalesce(u.organisation,u.name) FROM director.enquiries e JOIN members m ON m.id=e.owner_id JOIN director.users u ON u.id=m.account_id WHERE e.service IN ${specialist} AND m.class='customer' AND EXISTS(SELECT 1 FROM records x WHERE x.person=m.account_id AND x.source<>'test' AND (e.review_id IS NULL OR x.review=e.review_id))
 ) SELECT * FROM notices WHERE at>=now()-interval '30 days' ORDER BY at DESC LIMIT 12`,
  );
}
export async function engagementRecord(review: string) {
  const [record] = await query(
    `${cases} SELECT records.*,r.founder_source_consent AS pdf_permission,r.commercial_model,(${inspectionConsent}) AS assessment_permission,r.owner_id,(SELECT coalesce(u.canonical_owner_id,u.id) FROM director.users u WHERE u.id=r.owner_id) AS canonical_owner,${reportScoreProjection} AS projection,
 v.first_viewed_at,CASE WHEN records.completed AND (v.result->'scores'->v.framework->>'provisional') IS DISTINCT FROM 'true' THEN coalesce(v.result->'scores'->v.framework->>'unroundedOverall',v.result->'scores'->v.framework->>'overall') END AS overall
 FROM records JOIN director.reviews v ON v.id=records.review JOIN director.reports r ON r.id=v.report_id WHERE records.review=$1`,
    [review],
  );
  if (record?.projection) {
    record.overall = reportTotal(record.projection as ReviewResult);
    delete record.projection;
  }
  return record;
}
export async function engagementHistory(person: string, review?: string) {
  return query(
    `${accountScope}, events AS (
 SELECT a.created_at AS at,'Account registered' AS label,NULL::text AS detail,NULL::uuid AS review FROM accounts a WHERE a.id=$1
 UNION ALL SELECT a.created_at,CASE a.action WHEN 'commercial-view' THEN 'Digital review viewed' WHEN 'commercial-select' THEN 'Intelligence level selected' WHEN 'perspective-explored' THEN 'Perspective explored' WHEN 'upgrade-price-requested' THEN 'Upgrade price requested' WHEN 'commercial-offer' THEN 'Upgrade options viewed' WHEN 'commercial-checkout' THEN 'Checkout started' ELSE 'Payment form opened' END,coalesce(a.metadata->>'perspective',a.metadata->>'target'),v.id FROM director.audit a JOIN members m ON m.id=a.actor_id JOIN director.reviews v ON v.id::text=a.resource_id JOIN director.reports r ON r.id=v.report_id AND r.expires_at>now() WHERE m.account_id=$1 AND a.action IN ('commercial-view','commercial-select','perspective-explored','upgrade-price-requested','commercial-offer','commercial-checkout','upgrade-checkout-opened')
 UNION ALL SELECT o.paid_at,'Payment received',o.tier,o.review_id FROM director.assessment_orders o JOIN members m ON m.id=o.owner_id WHERE m.account_id=$1 AND o.livemode AND o.paid_at IS NOT NULL AND o.paid_pence>0
 UNION ALL SELECT f.created_at,'Feedback submitted',f.status,f.review_id FROM director.feedback f JOIN members m ON m.id=f.owner_id WHERE m.account_id=$1
 UNION ALL SELECT e.created_at,'Enquiry received',e.service,e.review_id FROM director.enquiries e JOIN members m ON m.id=e.owner_id WHERE m.account_id=$1 AND e.service<>'feedback'
 ) SELECT * FROM events WHERE ($2::uuid IS NULL OR review=$2 OR label='Account registered') ORDER BY at DESC LIMIT 100`,
    [person, review ?? null],
  );
}
export async function relationship(person: string) {
  const [row] = await query<{
    id: string;
    name: string;
    email: string;
    marketing: boolean;
    verified: boolean;
    status: string;
    source: string;
    note: string;
    last_contact: string;
    next_followup: string;
    revision: number;
  }>(
    `SELECT u.id,u.name,u.email,u.marketing_opt_in AS marketing,u.email_verified_at IS NOT NULL AND NOT u.is_anonymous AS verified,coalesce(f.status,'New') AS status,coalesce(f.source,'') AS source,coalesce(f.note,'') AS note,coalesce(f.last_contact::text,'') AS last_contact,coalesce(f.next_followup::text,'') AS next_followup,coalesce(f.revision,0) AS revision FROM director.users u LEFT JOIN director.founder_followups f ON f.owner_id=u.id WHERE u.id=$1 AND u.retired_at IS NULL`,
    [person],
  );
  return row;
}
export async function engagementFeedback(person: string, review?: string) {
  return query(
    `${accountScope} SELECT f.id,f.rating,f.comment,f.section,f.created_at,f.report_score,f.report_stage,f.upgrade_barrier,f.reply_consent,f.analysis->'categories' AS categories,f.analysis->>'theme' AS theme FROM director.feedback f JOIN members m ON m.id=f.owner_id WHERE m.account_id=$1 AND ($2::uuid IS NULL OR f.review_id=$2) ORDER BY f.created_at DESC LIMIT 100`,
    [person, review ?? null],
  );
}
