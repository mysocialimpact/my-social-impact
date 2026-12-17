import type { PoolClient } from "./db";
import { query } from "./db";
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

export async function includedFounding50Session(
  ownerId: string,
  reviewId: string,
) {
  const [row] = await query<{ ready: boolean }>(
    `
    SELECT ${releasedBundleSQL("o.id")} ready
    FROM director.founding_50_places p JOIN director.assessment_orders o ON o.id=p.order_id
    JOIN director.reviews v ON v.report_id=o.report_id
    JOIN director.reports r ON r.id=o.report_id
    WHERE o.owner_id=$1 AND v.id=$2 AND r.expires_at>now() AND o.refunded_pence=0 AND o.blocked_pence=0 AND ${earnedAssessmentOrder}`,
    [ownerId, reviewId],
  );
  return row ?? null;
}
