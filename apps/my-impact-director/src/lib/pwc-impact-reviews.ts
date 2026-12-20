import { query, transaction } from "./db";
import type { Identity } from "./auth";
import { pwcCohort, type BenchmarkReview } from "./pwc-impact-cohort";
import { AppError } from "./security";

export async function pwcReviews(user: Identity) {
  return query<BenchmarkReview>(
    `
   SELECT DISTINCT ON(r.source_url) r.source_url, r.title, r.reporting_period,
      d.id::text AS document_id, d.status AS document_status, v.id::text AS review_id,
      CASE WHEN d.status='failed' THEN 'failed' WHEN v.id IS NULL THEN d.status ELSE v.status END AS status,
      v.result->'scores'->'excellence' AS score,
      v.version, coalesce(v.intelligence_config, v.result#>'{assessmentProcess,configuration}')::text AS configuration,
      (coalesce(d.cost_usd,0)+coalesce(v.cost_usd,0))::text AS cost
   FROM director.reports r JOIN director.reviews d ON d.report_id=r.id AND d.framework='document'
   LEFT JOIN LATERAL (SELECT * FROM director.reviews x WHERE x.report_id=r.id AND x.framework='excellence' AND x.version LIKE '%-snapshot-v1-excellence' ORDER BY x.created_at ASC LIMIT 1) v ON true
   WHERE r.owner_id=ANY($1::text[]) AND r.origin='founder' AND r.commercial_model='snapshot_v1' AND r.source_url=ANY($2::text[]) AND r.expires_at>now()
   ORDER BY r.source_url,r.created_at ASC`,
    [user.accessIds || [user.id], pwcCohort.map((r) => r.source)],
  );
}
export async function associatePwcReview(
  user: Identity,
  reviewId: string,
  source: string,
) {
  // Never touch another person's report, overwrite recorded provenance or link an unrelated tier.
  const row = await transaction(async (c) => {
    await c.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))", [
      "pwc-source:" + user.id + ":" + source,
    ]);
    const {
      rows: [linked],
    } = await c.query<{ id: string }>(
      `UPDATE director.reports r SET source_url=$3
    FROM director.reviews v WHERE v.id=$1 AND v.report_id=r.id AND v.framework='document'
    AND r.owner_id=ANY($2::text[]) AND r.origin='founder' AND r.commercial_model='snapshot_v1'
    AND r.expires_at>now() AND (r.source_url IS NULL OR r.source_url=$3)
    AND NOT EXISTS (SELECT 1 FROM director.reports other WHERE other.owner_id=ANY($2::text[]) AND other.source_url=$3 AND other.id<>r.id AND other.expires_at>now()) RETURNING r.id`,
      [reviewId, user.accessIds || [user.id], source],
    );
    return linked;
  });
  if (!row)
    throw new AppError(
      409,
      "This document already has different provenance or is not a Founder-owned free report.",
    );
}
