import type { PoolClient } from "./db";
import { database, transaction } from "./db";
import { earnedAssessmentOrder } from "./assessment-entitlement-sql";
import { releasedBundleSQL } from "./paid-release";
import { ultimatePricePence } from "./founding-50-copy";

export function foundingOrganisationKey(name: string | null | undefined) {
  const key = name
    ?.normalize("NFKC")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
  return key &&
    ![
      "unknown",
      "not specified",
      "unnamed",
      "unknown organisation",
      "n a",
    ].includes(key)
    ? key
    : null;
}

export async function awardFounding50(client: PoolClient, orderId: string) {
  // Settlement can be retried. A single transaction lock protects the
  // lifetime limit and the uniqueness checks across different checkouts.
  await client.query(
    "SELECT pg_advisory_xact_lock(hashtext('director.founding-50-places'))",
  );
  const {
    rows: [eligible],
  } = await client.query<{ organisation: string; profile: string }>(
    `
    SELECT r.organisation,u.organisation profile
    FROM director.assessment_orders o
    JOIN director.reports r ON r.id=o.report_id
    JOIN director.users u ON u.id=o.owner_id
    CROSS JOIN director.founding_50_launch launch
    WHERE o.id=$1 AND o.livemode AND o.bundle AND o.tier='ultimate' AND o.list_pence=$2
      AND o.created_at>=launch.starts_at AND o.paid_pence>0 AND o.refunded_pence=0
      AND o.blocked_pence=0 AND ${earnedAssessmentOrder}`,
    [orderId, ultimatePricePence],
  );
  if (!eligible) return;
  const key =
    foundingOrganisationKey(eligible.organisation) ??
    foundingOrganisationKey(eligible.profile);
  if (!key) return;
  await client.query(
    `INSERT INTO director.founding_50_places(organisation_key,order_id,place)
    SELECT $1,$2,next_place FROM (SELECT coalesce(max(place),0)+1 next_place FROM director.founding_50_places) slots
    WHERE next_place<=50 ON CONFLICT DO NOTHING`,
    [key, orderId],
  );
}

type FoundingEntitlement = { ready: boolean; place: number; review: string };

export async function includedFounding50Session(
  ownerId: string,
  reviewId: string,
) {
  const place = await founding50Entitlement(ownerId, reviewId);
  return place ? { ready: place.ready } : null;
}

export function founding50Entitlement(ownerId: string, reviewId: string) {
  return includedSession(database(), ownerId, reviewId);
}

async function includedSession(
  client: Pick<PoolClient, "query">,
  ownerId: string,
  reviewId: string,
): Promise<FoundingEntitlement | null> {
  const {
    rows: [row],
  } = await client.query<FoundingEntitlement>(
    `
    SELECT true ready,p.place,s.id review FROM director.founding_50_places p
    JOIN director.reviews s ON s.id=p.snapshot_id
    JOIN director.reviews v ON v.report_id=s.report_id
    JOIN director.reports r ON r.id=s.report_id
    WHERE p.snapshot_owner=$1 AND v.id=$2 AND r.expires_at>now() AND s.status='complete' AND s.result IS NOT NULL
    UNION ALL
    SELECT (${releasedBundleSQL("o.id")} OR EXISTS (
      SELECT 1 FROM director.reviews s WHERE s.report_id=r.id AND s.framework='excellence'
      AND r.commercial_model='snapshot_v1' AND r.free_perspective='excellence'
      AND s.status='complete' AND s.result IS NOT NULL
    )) ready,p.place,o.review_id review
    FROM director.founding_50_places p JOIN director.assessment_orders o ON o.id=p.order_id
    JOIN director.reviews v ON v.report_id=o.report_id
    JOIN director.reports r ON r.id=o.report_id
    WHERE o.owner_id=$1 AND v.id=$2 AND r.expires_at>now() AND o.refunded_pence=0 AND o.blocked_pence=0 AND ${earnedAssessmentOrder}`,
    [ownerId, reviewId],
  );
  return row ?? null;
}

// Called only on opening a completed report in a verified account. A shared
// read-only link is not proof of original upload or adoption of a guest PDF.
export async function claimSnapshotSession(owner: string, review: string) {
  const existing = await reserveSnapshotSession(owner, review);
  return existing ? { ready: existing.ready } : null;
}

export async function reserveSnapshotSession(owner: string, review: string) {
  return transaction(async (client) => {
    const {
      rows: [candidate],
    } = await client.query<{
      id: string;
      organisation: string;
      profile: string;
    }>(
      `
      SELECT s.id,r.organisation,u.organisation profile FROM director.reviews v
      JOIN director.reports r ON r.id=v.report_id
      JOIN director.reviews s ON s.report_id=r.id AND s.framework='excellence'
      JOIN director.users u ON u.id=$1
      JOIN director.users uploader ON uploader.id=r.owner_id
      CROSS JOIN director.founding_50_launch launch
      WHERE v.id=$2 AND r.expires_at>now() AND r.entry_platform='mid'
      AND s.status='complete' AND s.result IS NOT NULL AND s.updated_at>=launch.starts_at
      AND r.commercial_model='snapshot_v1' AND r.free_perspective='excellence'
      AND u.email_verified_at IS NOT NULL AND NOT u.is_anonymous AND u.retired_at IS NULL
      AND u.account_class NOT IN ('test','founder')
      AND coalesce(r.origin,'customer') NOT IN ('test','founder')
      AND coalesce(s.origin,'customer') NOT IN ('test','founder')
      AND (coalesce(uploader.canonical_owner_id,uploader.id)=$1 OR
        (uploader.is_anonymous AND EXISTS(SELECT 1 FROM director.review_grants g JOIN director.reviews gv ON gv.id=g.review_id WHERE gv.report_id=r.id AND g.owner_id=$1)
        AND EXISTS(SELECT 1 FROM director.free_snapshot_choices c WHERE c.sha256=r.sha256 AND c.owner_id=$1 AND c.perspective='excellence')))
      ORDER BY s.updated_at LIMIT 1`,
      [owner, review],
    );
    if (!candidate) return null;
    const key =
      foundingOrganisationKey(candidate.organisation) ??
      foundingOrganisationKey(candidate.profile);
    if (!key) return null;
    await client.query(
      "SELECT pg_advisory_xact_lock(hashtext('director.founding-50-places'))",
    );
    await client.query(
      `INSERT INTO director.founding_50_places(organisation_key,snapshot_id,snapshot_owner,place)
      SELECT $1,$2,$3,next_place FROM (SELECT coalesce(max(place),0)+1 next_place FROM director.founding_50_places) slots
      WHERE next_place<=50 ON CONFLICT DO NOTHING`,
      [key, candidate.id, owner],
    );
    return includedSession(client, owner, review);
  });
}
