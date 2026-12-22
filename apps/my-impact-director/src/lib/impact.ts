import { query, transaction } from "./db";
import { earnedAssessmentOrder } from "./assessment-entitlement-sql";
import { accountScope } from "./founder-scopes";
import {
  consentVersion,
  definitionVersion,
  type Measurements,
} from "./impact-definitions";

// Ambiguous linked memberships must be reconciled before an organisation can be counted.
export const impactScope = `${accountScope}, independent AS (
 SELECT m.account_id,min(im.organisation_ref) AS org FROM members m
 JOIN director.impact_members im ON im.account_id=m.id
 WHERE m.class='customer' GROUP BY m.account_id HAVING count(DISTINCT im.organisation_ref)=1
), customers AS (
 SELECT m.id,m.account_id,i.org FROM members m JOIN independent i USING(account_id)
 JOIN director.users u ON u.id=m.id WHERE u.account_class NOT IN ('founder','test')
), submissions AS (
 SELECT r.id,r.sha256,r.reporting_period,r.commercial_model,m.account_id,m.org FROM director.reports r
 JOIN customers m ON m.id=r.initiated_by JOIN customers owner ON owner.id=r.owner_id AND owner.account_id=m.account_id
 WHERE r.origin='customer' AND r.expires_at>now()
), assessments AS (
 SELECT v.id,v.report_id,v.framework,v.version,v.result->>'version' AS methodology,v.updated_at,s.org,
 v.result->'scores'->v.framework AS score FROM director.reviews v JOIN submissions s ON s.id=v.report_id
 JOIN customers m ON m.id=v.initiated_by AND m.account_id=s.account_id
 WHERE v.origin='customer' AND v.framework IN ('claims','excellence','report') AND v.status='complete'
 AND jsonb_typeof(v.result->'scores'->v.framework)='object'
), enquiries AS (
 SELECT e.converted_at FROM director.enquiries e JOIN customers m ON m.id=e.owner_id WHERE e.service<>'feedback'
)`;
export const measurementQuery = `${impactScope}, eligible_orders AS (
 SELECT o.* FROM director.assessment_orders o JOIN submissions s ON s.id=o.report_id
 JOIN customers c ON c.id=o.owner_id AND c.account_id=s.account_id
 WHERE o.livemode AND ${earnedAssessmentOrder}
), paid_deliveries AS (
 SELECT o.id,o.report_id,o.framework,o.bundle FROM eligible_orders o
 WHERE (o.bundle AND (SELECT count(*) FROM director.paid_perspectives p WHERE p.order_id=o.id AND jsonb_typeof(p.result)='object')=3
        AND (o.tier<>'human' OR EXISTS (SELECT 1 FROM director.human_reviews h WHERE h.order_id=o.id AND h.status='delivered')))
 OR (NOT o.bundle AND o.tier<>'human' AND EXISTS (SELECT 1 FROM director.paid_assessments p WHERE p.order_id=o.id AND jsonb_typeof(p.result)='object'))
), completed AS (
 SELECT report_id,framework FROM assessments
 UNION SELECT p.report_id,p.framework FROM director.paid_perspectives p JOIN paid_deliveries o ON o.id=p.order_id AND o.bundle
 UNION SELECT report_id,framework FROM paid_deliveries WHERE NOT bundle
), counted AS (
 SELECT DISTINCT s.account_id,s.sha256,s.org,c.framework FROM completed c JOIN submissions s ON s.id=c.report_id
) SELECT
 (SELECT count(DISTINCT org)::int FROM counted) AS organisations,
 (SELECT count(DISTINCT (account_id,sha256))::int FROM counted) AS reports,
 (SELECT count(*)::int FROM counted) AS assessments,
 (SELECT count(*)::int FROM counted WHERE framework='claims') AS claims,
 (SELECT count(*)::int FROM counted WHERE framework='excellence') AS excellence,
 (SELECT count(*)::int FROM counted WHERE framework='report') AS design,
 (SELECT count(DISTINCT (s.account_id,s.sha256))::int FROM submissions s JOIN assessments a ON a.report_id=s.id WHERE s.commercial_model='snapshot_v1') AS snapshots,
 (SELECT count(DISTINCT (s.account_id,s.sha256))::int FROM submissions s JOIN paid_deliveries p ON p.report_id=s.id) AS paid,
 (SELECT count(DISTINCT (s.account_id,s.sha256))::int FROM submissions s JOIN completed c ON c.report_id=s.id
 JOIN LATERAL (SELECT granted,version FROM director.impact_permissions WHERE report_id=s.id
 AND scope='aggregate-research-and-benchmarking' ORDER BY id DESC LIMIT 1) permission ON permission.granted AND permission.version=${consentVersion}) AS research,
 (SELECT count(*)::int FROM director.feedback f JOIN customers c ON c.id=f.owner_id) AS feedback,
 (SELECT count(*)::int FROM enquiries) AS enquiries,
 (SELECT count(converted_at)::int FROM enquiries) AS engagements,
 (SELECT count(*)::int FROM director.reports r LEFT JOIN members actor ON actor.id=r.initiated_by
 LEFT JOIN members owner ON owner.id=r.owner_id WHERE coalesce(r.origin,'unclassified') NOT IN ('founder','test')
 AND coalesce(actor.class,'unclassified') NOT IN ('founder','test') AND coalesce(owner.class,'unclassified') NOT IN ('founder','test')
 AND NOT EXISTS(SELECT 1 FROM submissions s WHERE s.id=r.id)) AS pending`;
export type Snapshot = { measured_at: Date; measurements: Measurements };
export async function latestSnapshot() {
  const [snapshot] = await query<Snapshot>(
    "SELECT measured_at,measurements FROM director.impact_snapshots WHERE definition_version=$1 ORDER BY measured_at DESC LIMIT 1",
    [definitionVersion],
  );
  return snapshot;
}
export async function refreshImpact(actor: string) {
  try {
    await transaction(async (client) => {
      await client.query("SELECT pg_advisory_xact_lock(77202611)");
      await client.query(
        `INSERT INTO director.impact_snapshots(definition_version,measurements)
    SELECT $1,to_jsonb(t) FROM (${measurementQuery}) t`,
        [definitionVersion],
      );
      await client.query(
        "INSERT INTO director.audit(actor_id,action) VALUES($1,'impact-refresh')",
        [actor],
      );
    });
  } catch (error) {
    await query(
      "INSERT INTO director.audit(actor_id,action) VALUES($1,'impact-refresh-failed')",
      [actor],
    ).catch(() => {});
    throw error;
  }
}
export const readinessQuery = `${impactScope}, eligible AS (
 SELECT a.*,s.sha256,s.reporting_period,c.report_type,cat.sector,cat.basis
 FROM assessments a JOIN submissions s ON s.id=a.report_id
 JOIN director.impact_report_context c ON c.report_id=s.id AND c.organisation_ref=s.org
 JOIN director.impact_categories cat ON cat.organisation_ref=c.organisation_ref
 JOIN LATERAL (SELECT granted,version FROM director.impact_permissions WHERE report_id=s.id
 AND scope='aggregate-research-and-benchmarking' ORDER BY id DESC LIMIT 1) permission ON permission.granted AND permission.version=${consentVersion}
 WHERE nullif(trim(s.reporting_period),'') IS NOT NULL AND nullif(a.methodology,'') IS NOT NULL
 AND jsonb_typeof(a.score->'overall')='number' AND (a.score->>'overall')::numeric BETWEEN 0 AND 100
 AND a.score->>'provisional'='false' AND (cat.sector<>'B Corps' OR cat.basis='Verified')
) SELECT sector,basis,framework,version,methodology,reporting_period,report_type,
 count(DISTINCT report_id)::int AS reports,count(DISTINCT org)::int AS organisations,count(DISTINCT sha256)::int AS documents,
 CASE WHEN least(count(DISTINCT report_id),count(DISTINCT org),count(DISTINCT sha256))<20 THEN 'Suppressed — small cohort'
 ELSE 'Withheld for comparability and disclosure review' END AS publication
 FROM eligible GROUP BY sector,basis,framework,version,methodology,reporting_period,report_type ORDER BY sector,framework,version`;
export async function impactDiagnostics() {
  const [
    origins,
    versions,
    coverage,
    sectors,
    cohorts,
    history,
    notes,
    health,
  ] = await Promise.all([
    query<{
      origin: string;
      reports: number;
    }>(`${impactScope} SELECT CASE WHEN s.id IS NOT NULL THEN 'Included customer'
 WHEN m.class IN ('founder','test') THEN m.class WHEN r.origin IN ('founder','test') THEN r.origin ELSE 'Awaiting verification' END AS origin,
 count(*)::int AS reports FROM director.reports r LEFT JOIN members m ON m.id=r.initiated_by LEFT JOIN submissions s ON s.id=r.id GROUP BY 1 ORDER BY 1`),
    query<{ framework: string; version: string; count: number }>(
      `${impactScope} SELECT framework,version,count(*)::int AS count FROM assessments GROUP BY 1,2 ORDER BY 1,2`,
    ),
    query<{ total: number; granted: number }>(
      `${impactScope} SELECT count(*)::int AS total,count(*) FILTER(WHERE p.granted AND p.version=$1)::int AS granted FROM submissions s
 LEFT JOIN LATERAL (SELECT granted,version FROM director.impact_permissions WHERE report_id=s.id AND scope='aggregate-research-and-benchmarking' ORDER BY id DESC LIMIT 1) p ON true`,
      [consentVersion],
    ),
    query<{ sector: string; basis: string; count: number }>(
      `${impactScope} SELECT c.sector,c.basis,count(DISTINCT i.org)::int AS count FROM independent i JOIN director.impact_categories c ON c.organisation_ref=i.org GROUP BY 1,2 ORDER BY 1,2`,
    ),
    query<Record<string, string | number>>(readinessQuery),
    query<Snapshot>(
      "SELECT measured_at,measurements FROM director.impact_snapshots WHERE definition_version=$1 ORDER BY measured_at DESC LIMIT 30",
      [definitionVersion],
    ),
    query<{
      metric: string;
      evidence: string;
      limitation: string;
      responsible: string;
      next_action: string;
      proposed_target: number | null;
    }>("SELECT * FROM director.impact_reviews ORDER BY id DESC LIMIT 30"),
    query<{ action: string; created_at: Date }>(
      "SELECT action,created_at FROM director.audit WHERE action IN ('impact-refresh','impact-refresh-failed') ORDER BY id DESC LIMIT 1",
    ),
  ]);
  return {
    origins,
    versions,
    coverage: coverage[0],
    sectors,
    cohorts,
    history,
    notes,
    health: health[0],
  };
}
