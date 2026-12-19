import { humanReviewPricePence } from "./founding-50-copy";
import { z } from "zod";
import { assessmentTiers, type AssessmentTier } from "./assessment-pricing";

export const commercialModels = [
  "openai/gpt-5.4-nano",
  "openai/gpt-5.4-mini",
  "openai/gpt-6.1-terra",
  "openai/gpt-6.1-sol",
  "openai/gpt-6-astra",
] as const;
export const maximumPackagePence = 1_000_000;
const amount = z.number().int().min(0).max(maximumPackagePence);
const rate = z.number().int().min(0).max(5000);
const delivery = z
  .object({
    suggested: amount.min(30),
    minimum: amount.min(30),
    ai: amount.nullable(),
    labour: amount.nullable(),
    overhead: amount.nullable(),
    basis: z.string().trim().max(500),
  })
  .strict();
const moneyByTier = z
  .object({ advanced: delivery, ultimate: delivery, human: delivery })
  .strict();
export const commercialPolicySchema = z
  .object({
    tiers: moneyByTier,
    paymentFixedPence: amount.nullable(),
    paymentFeeBps: rate.nullable(),
    taxBps: rate.nullable(),
    freeReports: z.number().int().min(0).max(50),
    freeClaims: z.boolean(),
    freeExcellence: z.boolean(),
    snapshotModel: z.enum(commercialModels),
    advancedModel: z.enum(commercialModels),
    ultimateModel: z.enum(commercialModels),
    dailyBudgetUsd: z.number().positive().max(2000),
    alertUsd: z.number().positive().max(2000),
    humanCapacity: z.number().int().min(0).max(200),
    contributionOptions: z.array(amount.min(100).max(100000)).min(1).max(8),
  })
  .strict()
  .superRefine((p, ctx) => {
    const error = (message: string) =>
      ctx.addIssue({ code: "custom", message });
    for (const t of assessmentTiers) {
      const v = p.tiers[t],
        costLowerBound = grossDeliveryCost(v, p);
      if (v.minimum > v.suggested || costLowerBound > v.suggested)
        error(
          t +
            " suggested price must cover its minimum and verified delivery costs.",
        );
      if (t === "human" && v.suggested > 14900)
        error("Human suggested price exceeds the supported booking balance.");
      if (t === "human" && v.minimum < 5000)
        error("Human minimum must cover the £50 booking deposit.");
    }
    if (
      commercialModels.indexOf(p.ultimateModel) <
      commercialModels.indexOf(p.advancedModel)
    )
      error(
        "The Ultimate model must be at least as capable as the legacy Advanced model.",
      );
    if (
      commercialModels.indexOf(p.advancedModel) <=
      commercialModels.indexOf(p.snapshotModel)
    )
      error("Choose a higher reasoning tier for Advanced than the snapshot.");
    if (p.alertUsd > p.dailyBudgetUsd)
      error("The alert threshold must be at or below the daily budget.");
    if (new Set(p.contributionOptions).size !== p.contributionOptions.length)
      error("Each contribution amount must be distinct.");
  });
export type CommercialPolicy = z.infer<typeof commercialPolicySchema>;
export type TierValues = Record<AssessmentTier, number>;
export type BundlePriceTerms = {
  suggested: TierValues;
  minimum: TierValues;
  available: Record<AssessmentTier, boolean>;
  professionalReviewAvailable: boolean;
  models: Record<AssessmentTier, string>;
};
const tierDefaults = (suggested: number, minimum: number) => ({
  suggested,
  minimum,
  ai: null,
  labour: null,
  overhead: null,
  basis: "",
});
export const defaultCommercialPolicy: CommercialPolicy = {
  tiers: {
    advanced: tierDefaults(1900, 30),
    ultimate: tierDefaults(2900, 30),
    human: tierDefaults(9900, 5000),
  },
  paymentFixedPence: null,
  paymentFeeBps: null,
  taxBps: null,
  freeReports: 3,
  freeClaims: false,
  freeExcellence: true,
  snapshotModel: "openai/gpt-6.1-terra",
  advancedModel: "openai/gpt-6.1-sol",
  ultimateModel: "openai/gpt-6.1-sol",
  dailyBudgetUsd: 20,
  alertUsd: 15,
  humanCapacity: 0,
  contributionOptions: [200, 500, 1000, 2000],
};
export function deliveryFloor(
  v: z.infer<typeof delivery>,
  p: {
    paymentFixedPence: number | null;
    paymentFeeBps: number | null;
    taxBps: number | null;
  },
) {
  if (
    v.ai === null ||
    v.labour === null ||
    v.overhead === null ||
    !v.basis ||
    p.paymentFixedPence === null ||
    p.paymentFeeBps === null ||
    p.taxBps === null
  )
    return null;
  return grossDeliveryCost(v, p);
}
function grossDeliveryCost(
  v: z.infer<typeof delivery>,
  p: {
    paymentFixedPence: number | null;
    paymentFeeBps: number | null;
    taxBps: number | null;
  },
) {
  const cost =
    (v.ai ?? 0) +
    (v.labour ?? 0) +
    (v.overhead ?? 0) +
    (p.paymentFixedPence ?? 0);
  const grossFactor = 10000 + (p.taxBps ?? 0);
  return Math.ceil(
    (cost * 10000 * grossFactor) /
      (10000 * 10000 - (p.paymentFeeBps ?? 0) * grossFactor),
  );
}
export function policyTerms(p: CommercialPolicy): BundlePriceTerms {
  const result: BundlePriceTerms = {
    suggested: { advanced: 0, ultimate: 0, human: 0 },
    minimum: { advanced: 0, ultimate: 0, human: 0 },
    available: { advanced: true, ultimate: true, human: false },
    // The fixed-price appointment follows a completed Ultimate purchase.
    // Only flexible package pricing needs an estimated delivery floor.
    professionalReviewAvailable: p.humanCapacity > 0,
    models: {
      advanced: p.advancedModel,
      ultimate: p.ultimateModel,
      human: p.ultimateModel,
    },
  };
  for (const tier of assessmentTiers) {
    const t = p.tiers[tier],
      floor = deliveryFloor(t, p);
    result.suggested[tier] = t.suggested;
    result.minimum[tier] = Math.max(t.minimum, floor ?? t.suggested);
    if (tier === "human")
      result.available.human =
        p.humanCapacity > 0 && floor !== null && (t.labour ?? 0) > 0;
  }
  result.professionalReviewAvailable &&=
    result.minimum.human <= humanReviewPricePence;
  return result;
}
