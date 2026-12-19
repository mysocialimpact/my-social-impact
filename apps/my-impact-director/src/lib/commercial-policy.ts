import { humanReviewPricePence } from "./founding-50-copy";
import { database, type PoolClient } from "./db";
import { AppError } from "./security";
import type { AssessmentTier } from "./assessment-pricing";
import {
  commercialPolicySchema,
  defaultCommercialPolicy,
  maximumPackagePence,
  policyTerms,
  type BundlePriceTerms,
} from "./commercial-policy-types";

type Connection = Pick<PoolClient, "query">;
export async function policyRecord(client: Connection = database()) {
  const {
    rows: [row],
  } = await client.query(
    "SELECT revision,settings FROM director.commercial_policy WHERE singleton",
  );
  if (!row)
    throw new AppError(503, "Pricing settings are temporarily unavailable.");
  return {
    revision: Number(row.revision),
    policy: commercialPolicySchema.parse(
      Object.keys(row.settings).length
        ? { ...row.settings, freeClaims: false }
        : defaultCommercialPolicy,
    ),
  };
}
export async function readCommercialPolicy(client?: Connection) {
  return (await policyRecord(client)).policy;
}
async function recentHumanCommitments(client: Connection) {
  const {
    rows: [row],
  } =
    await client.query(`SELECT count(*)::int AS count FROM director.assessment_orders WHERE tier='human' AND bundle AND livemode AND
  ((state='paid' AND paid_at>now()-interval '7 days' AND refunded_pence<paid_pence) OR (state IN ('creating','open') AND expires_at>now()))`);
  return Number(row.count);
}
export async function bundlePriceTerms(
  client: Connection = database(),
  scope?: { ownerId: string; reportId: string },
): Promise<BundlePriceTerms> {
  const policy = await readCommercialPolicy(client),
    terms = policyTerms(policy);
  if (terms.available.human)
    terms.available.human =
      (await recentHumanCommitments(client)) < policy.humanCapacity;
  if (scope) {
    const { rows } = await client.query<{
      tier: AssessmentTier;
      minimum_pence: number;
    }>(
      "SELECT tier,minimum_pence FROM director.bundle_subsidies WHERE owner_id=$1 AND report_id=$2 AND expires_at>now()",
      [scope.ownerId, scope.reportId],
    );
    for (const row of rows)
      terms.minimum[row.tier] = Math.min(
        terms.minimum[row.tier],
        row.minimum_pence,
      );
  }
  return terms;
}
export async function reserveHumanCapacity(client: PoolClient) {
  await client.query(
    "SELECT pg_advisory_xact_lock(hashtext('director-human-bundle-capacity'))",
  );
  const terms = await bundlePriceTerms(client);
  if (!terms.available.human)
    throw new AppError(
      409,
      "Human review bookings are currently full or paused. Please enquire about availability.",
    );
}
export function bundleQuote(
  terms: BundlePriceTerms,
  tier: AssessmentTier,
  previouslyPaid: number,
  chosenPence?: number,
) {
  if (!terms.available[tier])
    throw new AppError(
      409,
      "This review is currently unavailable. Please enquire about availability.",
    );
  const suggested = terms.suggested[tier],
    list = chosenPence ?? suggested;
  if (
    !Number.isSafeInteger(list) ||
    list < terms.minimum[tier] ||
    list > (tier === "human" ? 14900 : maximumPackagePence)
  )
    throw new AppError(400, "Choose a price within the available range.");
  if (!Number.isSafeInteger(previouslyPaid) || previouslyPaid < 0)
    throw new AppError(409, "Your eligible credit could not be confirmed.");
  const credit = Math.min(list, previouslyPaid);
  return {
    tier,
    list,
    suggested,
    discount: 0,
    credit,
    packageTotal: list,
    due: list - credit,
  };
}

// Preserve earlier payments and the shared calendar's £50 deposit / £99 balance limit.
export function professionalReviewQuote(
  terms: BundlePriceTerms,
  credit: number,
) {
  if (!terms.available.human || terms.minimum.human > humanReviewPricePence)
    throw new AppError(
      409,
      "Professional reviews are currently paused. Please enquire about availability.",
    );
  const due = humanReviewPricePence - credit;
  if (!Number.isSafeInteger(credit) || due < 5000 || due > 14900)
    throw new AppError(
      409,
      "Please contact us to book at your credited price.",
    );
  return {
    tier: "human" as const,
    list: humanReviewPricePence,
    suggested: humanReviewPricePence,
    packageTotal: humanReviewPricePence,
    discount: 0,
    credit,
    due,
  };
}
