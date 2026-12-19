import { releaseRehearsalReview } from "./release-rehearsal";
import { awardFounding50 } from "./founding-50";
import { humanReviewPricePence, ultimatePricePence } from "./founding-50-copy";
import { releasedBundleSQL } from "./paid-release";
import {
  bundlePriceTerms,
  bundleQuote,
  readCommercialPolicy,
  professionalReviewQuote,
} from "./commercial-policy";
import { enqueueHumanReview } from "./human-review";
import {
  earnedAssessmentOrder,
  founderAssessmentAccount,
} from "./assessment-entitlement-sql";
import { foundingOffer } from "./review-offers";
import { promotionUsage, bookingCode } from "./consultation-promotions";
import { recordBookEvent } from "./meeting-books";
import { shed } from "./shed-service";
import { isOnboardingTest } from "./onboarding-test";
import { z } from "zod";
import { labelMsiPayment } from "./msi-payment";
import type { PoolClient } from "./db";
import type { Identity } from "./auth";
import { query, transaction } from "./db";
import { AppError } from "./security";
import {
  assessmentEntitlement,
  assessmentPrices,
  consultationDeposit,
  assessmentQuote,
  eligibleAssessmentPayments,
  assessmentTierNames,
  assessmentTiers,
  type AssessmentTier,
  type SettledAssessmentPayment,
} from "./assessment-pricing";
import {
  assessmentDispute,
  assessmentStripe,
  assessmentStripeConfig,
  assessmentStripePrice,
  requireAssessmentStripe,
  readAssessmentSession,
  verifiedStripePromotion,
  verifyAssessmentMerchant,
  type AssessmentPromotion,
  type AssessmentStripeConfig,
  type AssessmentStripeSession,
} from "./assessment-stripe";
import type { Framework } from "./rubric";

const metadataType = "mid_assessment";
const lockScope = "assessment-order:";
const promoScope = "assessment-promotion:";

export const assessmentOrderInput = z
  .object({
    review: z.uuid(),
    chosenPence: z.number().int().min(30).max(1000000).optional(),
    slot: z.iso.datetime().optional(),
    tier: z.enum(assessmentTiers),
    promotion: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9_-]{3,32}$/)
      .optional(),
  })
  .strict();
type OrderInput = z.infer<typeof assessmentOrderInput>;

type OrderScope = {
  bundle?: boolean;
  livemode: boolean;
  stripe_account: string;
  owner_id: string | null;
  report_id: string;
  framework: Framework;
};
export type AssessmentOrder = OrderScope &
  SettledAssessmentPayment & {
    suggested_pence: number | null;
    meeting_credit_pence: number;
    meeting_discount_pence: number;
    consultation_promo_code: string | null;
    meeting_promo_code: string | null;
    meeting_at: Date | null;
    meeting_email: string | null;
    meeting_state: string | null;
    invoice_balance_pence: number;
    id: string;
    review_id: string;
    state: "creating" | "open" | "expired" | "paid";
    msi_attribution: boolean;
    stripe_session_id: string | null;
    stripe_intent_id: string | null;
    stripe_price_id: string | null;
    stripe_product_id: string | null;
    promo_code: string | null;
    stripe_promo_id: string | null;
    expires_at: Date;
    paid_at: Date | null;
    list_pence: number;
    credit_pence: number;
    amount_pence: number;
    dispute_status: string | null;
  };

export async function lockAssessmentScope(
  client: PoolClient,
  scope: OrderScope,
) {
  await client.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))", [
    lockScope +
      JSON.stringify([
        scope.owner_id,
        scope.report_id,
        scope.bundle ? "bundle" : scope.framework,
      ]),
  ]);
}
export async function lockAssessmentPromotion(
  client: PoolClient,
  code: string,
) {
  await client.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))", [
    promoScope + code,
  ]);
}
function scopeParameters(scope: OrderScope) {
  return [scope.owner_id, scope.report_id, scope.framework];
}

export async function settledAssessmentPayments(
  client: PoolClient,
  scope: OrderScope,
) {
  const { rows } = await client.query<
    SettledAssessmentPayment & {
      dispute_status: string | null;
      earned: boolean;
    }
  >(
    `SELECT tier, paid_pence, refunded_pence, blocked_pence, discount_pence, dispute_status,meeting_state, (${earnedAssessmentOrder}) AS earned
    FROM director.assessment_orders o
    WHERE owner_id=$1 AND report_id=$2 AND (framework=$3 OR bundle) AND bundle=$6 AND stripe_account=$4 AND livemode=$5 AND state='paid' AND (meeting_at IS NULL OR meeting_state='confirmed')
    ORDER BY paid_at, id`,
    [
      ...scopeParameters(scope),
      scope.stripe_account,
      scope.livemode,
      !!scope.bundle,
    ],
  );
  return rows;
}

async function purchaseScope(
  client: PoolClient,
  user: Identity,
  review: string,
  config: { account: string; live: boolean },
) {
  if (user.anonymous || !user.emailVerified)
    throw new AppError(
      403,
      "A verified account is required to buy an assessment.",
    );
  const {
    rows: [scope],
  } = await client.query<OrderScope & { review_id: string }>(
    `SELECT $2::text AS owner_id, v.report_id, v.framework, v.id AS review_id, (r.commercial_model='snapshot_v1') AS bundle
      FROM director.reviews v JOIN director.reports r ON r.id=v.report_id
      WHERE v.id=$1 AND v.framework IN ('claims','excellence','report')
      AND v.status='complete' AND jsonb_typeof(v.result->'scores'->v.framework)='object'
      AND r.expires_at>now() AND (NOT $4::boolean OR EXISTS (SELECT 1 FROM jsonb_array_elements(r.pages) page WHERE page->>'readable'='true' AND length(trim(page->>'text'))>=12))
      AND (r.owner_id=ANY($3::text[]) OR EXISTS (
        SELECT 1 FROM director.review_grants g JOIN director.reviews gv ON gv.id=g.review_id
        WHERE gv.report_id=r.id AND g.owner_id=ANY($3::text[])
      ))`,
    [review, user.id, user.accessIds || [user.id], config.live],
  );
  if (!scope)
    throw new AppError(404, "Open a completed assessment from My Reports.");
  return { ...scope, stripe_account: config.account, livemode: config.live };
}

async function findPromotion(
  client: PoolClient,
  scope: OrderScope,
  code: string,
) {
  const {
    rows: [promo],
  } = await client.query<AssessmentPromotion>(
    `SELECT p.* FROM ${scope.livemode ? "director.consultation_promotions" : "director.assessment_promotions"} p
      WHERE p.code=$1 AND p.active AND p.starts_at<=now()
      AND (p.ends_at IS NULL OR p.ends_at>now()+interval '31 minutes')
      AND (p.max_redemptions IS NULL OR p.max_redemptions > (
        SELECT count(*) FROM director.assessment_orders o WHERE ${bookingCode}=p.code AND o.stripe_account=$3 AND o.livemode=$4
        AND ${promotionUsage}
      ))
      AND (p.eligibility='any' OR NOT EXISTS (
        SELECT 1 FROM director.assessment_orders o WHERE o.owner_id=$2 AND o.tier='human' AND o.stripe_account=$3 AND o.livemode=$4
        AND ${promotionUsage}
      ))`,
    [code, scope.owner_id, scope.stripe_account, scope.livemode],
  );
  return promo;
}

async function availablePromotion(
  client: PoolClient,
  input: OrderInput,
  scope: OrderScope,
) {
  if (!input.promotion) return null;
  if (input.tier !== "human")
    throw new AppError(400, "This promotion is for Human Intelligence.");
  await lockAssessmentPromotion(client, input.promotion);
  const promo = await findPromotion(client, scope, input.promotion);
  if (!promo)
    throw new AppError(409, "This promotion is unavailable for this purchase.");
  return promo;
}

async function pendingOrder(client: PoolClient, scope: OrderScope) {
  await client.query(
    `UPDATE director.assessment_orders SET state='expired', updated_at=now()
     WHERE owner_id=$1 AND report_id=$2 AND (framework=$3 OR bundle) AND bundle=$6 AND stripe_account=$4 AND livemode=$5
       AND state='creating' AND stripe_session_id IS NULL AND expires_at<=now()`,
    [
      ...scopeParameters(scope),
      scope.stripe_account,
      scope.livemode,
      !!scope.bundle,
    ],
  );
  const {
    rows: [pending],
  } = await client.query<AssessmentOrder>(
    `SELECT * FROM director.assessment_orders
     WHERE owner_id=$1 AND report_id=$2 AND (framework=$3 OR bundle) AND bundle=$6 AND stripe_account=$4 AND livemode=$5 AND state IN ('creating','open')`,
    [
      ...scopeParameters(scope),
      scope.stripe_account,
      scope.livemode,
      !!scope.bundle,
    ],
  );
  return pending;
}

function priceFromOrder(order: AssessmentOrder) {
  if (order.bundle) {
    const credit = order.meeting_at
      ? order.meeting_credit_pence
      : order.credit_pence;
    const due = order.amount_pence + order.invoice_balance_pence;
    return {
      tier: order.tier,
      suggested: order.suggested_pence,
      list: credit + due,
      discount: 0,
      credit,
      due,
      packageTotal: credit + due,
    };
  }
  return {
    tier: order.tier,
    list: order.meeting_at ? assessmentPrices.human : order.list_pence,
    discount: order.meeting_at
      ? order.meeting_discount_pence
      : order.discount_pence,
    credit: order.meeting_at ? order.meeting_credit_pence : order.credit_pence,
    due: order.amount_pence + order.invoice_balance_pence,
    packageTotal: order.meeting_at
      ? assessmentPrices.human - order.meeting_discount_pence
      : order.list_pence - order.discount_pence,
  };
}

function currentLevel(
  scope: OrderScope,
  payments: Awaited<ReturnType<typeof settledAssessmentPayments>>,
) {
  if (!scope.bundle) return assessmentEntitlement(payments);
  return (
    [...assessmentTiers]
      .reverse()
      .find((tier) => payments.some((p) => p.tier === tier && p.earned)) ??
    "everyday"
  );
}

// The results page offers a fixed professional review only to customers who
// have received all three assessments and have no included appointment.
function isProfessionalReview(input: OrderInput) {
  return input.tier === "human" && input.chosenPence === humanReviewPricePence;
}

async function checkProfessionalReview(client: PoolClient, scope: OrderScope) {
  const { rowCount } = await client.query(
    `SELECT 1 FROM director.assessment_orders o
    WHERE o.owner_id=$1 AND o.report_id=$2 AND o.stripe_account=$3 AND o.livemode=$4
    AND o.bundle AND o.tier='ultimate' AND ${earnedAssessmentOrder} AND ${releasedBundleSQL("o.id")}
    AND NOT EXISTS (SELECT 1 FROM director.founding_50_places f
      JOIN director.assessment_orders a ON a.id=f.order_id
      WHERE a.report_id=o.report_id AND a.owner_id=o.owner_id AND a.refunded_pence=0 AND a.blocked_pence=0)
    LIMIT 1`,
    [scope.owner_id, scope.report_id, scope.stripe_account, scope.livemode],
  );
  if (!rowCount)
    throw new AppError(
      409,
      "Check your completed Ultimate AI results for your booking options.",
    );
}

async function newQuote(
  client: PoolClient,
  scope: OrderScope,
  owner: string,
  input: OrderInput,
) {
  const payments = await settledAssessmentPayments(client, scope);
  const current = currentLevel(scope, payments);
  if (
    current !== "everyday" &&
    assessmentTiers.indexOf(current) >= assessmentTiers.indexOf(input.tier)
  ) {
    throw new AppError(409, "Your account already has this assessment level.");
  }
  if (
    payments.some(
      (p) =>
        p.dispute_status &&
        !["lost", "won", "warning_closed"].includes(p.dispute_status),
    )
  ) {
    throw new AppError(
      409,
      "An earlier payment is under review. Wait for it to be resolved before upgrading.",
    );
  }
  // A standard purchase can also change first-purchase eligibility for
  // another framework or upload.
  if (input.tier === "human") {
    await client.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))", [
      "assessment-promotion-account:" + owner,
    ]);
    const { rowCount } = await client.query(
      `SELECT 1 FROM director.assessment_orders
        WHERE owner_id=$1 AND tier='human' AND stripe_account=$2 AND livemode=$3
        AND (state='open' OR (state='creating' AND expires_at>now())) LIMIT 1`,
      [owner, scope.stripe_account, scope.livemode],
    );
    if (rowCount)
      throw new AppError(
        409,
        "Finish or check your existing Human Intelligence checkout first.",
      );
  }
  if (scope.bundle && input.promotion)
    throw new AppError(400, "Set your chosen price for this package.");
  if (!scope.bundle && input.chosenPence !== undefined)
    throw new AppError(400, "This review uses its original pricing.");
  const promo = scope.bundle
    ? undefined
    : await availablePromotion(client, input, scope);
  const professional = scope.bundle && isProfessionalReview(input);
  const quote = professional
    ? professionalReviewQuote(
        await bundlePriceTerms(client, {
          ownerId: owner,
          reportId: scope.report_id,
        }),
        eligibleAssessmentPayments(payments),
      )
    : scope.bundle && input.tier === "ultimate"
      ? await fixedUltimateQuote(
          client,
          scope,
          owner,
          eligibleAssessmentPayments(payments),
          input.chosenPence,
        )
      : scope.bundle
        ? bundleQuote(
            await bundlePriceTerms(client, {
              ownerId: owner,
              reportId: scope.report_id,
            }),
            input.tier,
            eligibleAssessmentPayments(payments),
            input.chosenPence,
          )
        : assessmentQuote(
            input.tier,
            eligibleAssessmentPayments(payments),
            promo?.discount_pence,
          );
  if (
    scope.livemode &&
    input.tier === "human" &&
    quote.due < consultationDeposit
  )
    throw new AppError(
      409,
      "This discount and your previous payments leave less than the £50 deposit. Contact us to book at your credited price.",
    );
  if (
    quote.due < 30 &&
    !(scope.bundle && input.tier !== "human" && quote.due === 0)
  )
    throw new AppError(
      409,
      "Please contact us to settle the remaining balance.",
    );
  return { quote, promo, current };
}

async function fixedUltimateQuote(
  client: PoolClient,
  scope: OrderScope,
  owner: string,
  credit: number,
  chosen?: number,
) {
  if (chosen !== undefined && chosen !== ultimatePricePence)
    throw new AppError(400, "Ultimate AI costs £29 per report.");
  const terms = await bundlePriceTerms(client, {
    ownerId: owner,
    reportId: scope.report_id,
  });
  return bundleQuote(
    {
      ...terms,
      minimum: { ...terms.minimum, ultimate: ultimatePricePence },
      suggested: { ...terms.suggested, ultimate: ultimatePricePence },
    },
    "ultimate",
    credit,
    ultimatePricePence,
  );
}

const founderScope = { account: founderAssessmentAccount, live: false };

async function founderOrder(
  user: Identity,
  input: OrderInput & { due?: number; founderDiscount?: number },
) {
  return transaction(async (client) => {
    const scope = await purchaseScope(client, user, input.review, {
      ...founderScope,
      // Founder generation uses the same readable source as customer orders.
      live: true,
    });
    const terms =
      scope.bundle && input.tier !== "ultimate"
        ? await bundlePriceTerms(client, {
            ownerId: user.id,
            reportId: scope.report_id,
          })
        : undefined;
    if (input.chosenPence !== undefined && !scope.bundle)
      throw new AppError(400, "This review uses its original pricing.");
    if (
      input.tier === "ultimate" &&
      input.chosenPence !== undefined &&
      input.chosenPence !== ultimatePricePence
    )
      throw new AppError(400, "Ultimate AI costs £29 per report.");
    const customer = terms
      ? bundleQuote(
          {
            ...terms,
            available: { advanced: true, ultimate: true, human: true },
          },
          input.tier,
          0,
          input.chosenPence,
        )
      : assessmentQuote(input.tier, 0);
    const quote = {
      ...customer,
      discount: customer.list,
      packageTotal: 0,
      due: 0,
      founder: true as const,
    };
    if (input.due === undefined) return { quote };
    if (input.due !== 0 || input.founderDiscount !== quote.discount)
      throw new AppError(409, "Refresh your founder price before confirming.");
    await lockAssessmentScope(client, scope);
    const key = [
      ...scopeParameters(scope),
      scope.bundle,
      input.tier,
      founderScope.account,
    ];
    const {
      rows: [existing],
    } = await client.query<AssessmentOrder>(
      `SELECT * FROM director.assessment_orders WHERE owner_id=$1 AND report_id=$2 AND
       (framework=$3 OR bundle) AND bundle=$4 AND tier=$5 AND stripe_account=$6 AND founder_reassessment_of IS NULL`,
      key,
    );
    if (existing) return { founderConfirmed: true as const, id: existing.id };
    const {
      rows: [order],
    } = await client.query<AssessmentOrder>(
      `INSERT INTO director.assessment_orders
       (owner_id,report_id,framework,bundle,tier,stripe_account,review_id,list_pence,discount_pence,
        credit_pence,amount_pence,state,paid_at,expires_at,msi_attribution)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$8,0,0,'paid',now(),now()+interval '1 hour',false)
       RETURNING *`,
      [...key, input.review, quote.list],
    );
    // The controlled release rehearsal is enabled only for one preselected
    // report in the isolated preview. Store the ceiling before enqueuing.
    if (releaseRehearsalReview() === input.review) {
      if (input.tier !== "ultimate" || !order.bundle)
        throw new AppError(
          409,
          "The release rehearsal requires an Ultimate bundle.",
        );
      await client.query(
        "UPDATE director.assessment_orders SET ai_budget_usd=2 WHERE id=$1",
        [order.id],
      );
    }
    if (order.bundle) await enqueuePaidPerspectives(client, order);
    else
      await client.query(
        `INSERT INTO director.paid_assessments (order_id,review_id) VALUES ($1,$2)`,
        [order.id, order.review_id],
      );
    await client.query(
      `INSERT INTO director.audit(actor_id,action,resource_id,event_key,metadata)
       VALUES ($1,'founder-assessment-confirmed',$2,'founder-assessment:'||$3::text,
               jsonb_build_object('order',$3::text,'tier',$4::text,'listPence',$5::int,'slot',$6::text))`,
      [
        user.id,
        input.review,
        order.id,
        order.tier,
        quote.list,
        input.slot ?? null,
      ],
    );
    return { founderConfirmed: true as const, id: order.id };
  });
}

export async function quoteAssessmentOrder(
  user: Identity,
  input: OrderInput,
  fullReviewOnly = false,
) {
  if (user.founder) return founderOrder(user, input);
  const config = requireAssessmentStripe();
  if (config.live && isOnboardingTest(user.email))
    throw new AppError(409, "Use Stripe Sandbox for onboarding test payments.");
  return transaction(async (client) => {
    if (config.live && input.tier === "human" && !config.bridge)
      throw new AppError(409, "Human Intelligence booking is coming soon.");
    const scope = await purchaseScope(client, user, input.review, config);
    if (fullReviewOnly && !scope.bundle)
      throw new AppError(
        409,
        "Start a Free Snapshot to buy an Ultimate review. Earlier assessments stay in My Progress.",
      );

    if (scope.bundle && input.tier === "human" && !config.bridge)
      throw new AppError(409, "Human review booking is unavailable.");
    await lockAssessmentScope(client, scope);
    if (scope.bundle && isProfessionalReview(input))
      await checkProfessionalReview(client, scope);
    const pending = await pendingOrder(client, scope);
    if (
      pending &&
      fullReviewOnly &&
      (pending.tier !== input.tier ||
        (input.tier === "human"
          ? priceFromOrder(pending).list !== humanReviewPricePence
          : pending.list_pence !== ultimatePricePence))
    )
      throw new AppError(
        409,
        "An earlier checkout is still open for this report. Close it or contact support before starting an Ultimate review.",
      );
    if (pending)
      return {
        pending: {
          id: pending.id,
          promotion:
            pending.consultation_promo_code ||
            pending.meeting_promo_code ||
            pending.promo_code,
          slot: pending.meeting_at?.toISOString(),
        },
        quote: priceFromOrder(pending),
      };
    const { quote, current } = await newQuote(client, scope, user.id, input);
    return { quote, current };
  });
}

export async function openAssessmentOrder(
  user: Identity,
  input: OrderInput & { due: number; founderDiscount?: number },
  fullReviewOnly = false,
) {
  if (user.founder) return founderOrder(user, input);
  if (user.founderInUserMode && input.tier === "ultimate")
    throw new AppError(
      403,
      "Switch to Founder mode to start your free Ultimate AI assessment.",
    );
  if (input.founderDiscount !== undefined)
    throw new AppError(
      403,
      "Founder mode is required to confirm this discount.",
    );
  const config = requireAssessmentStripe();
  if (config.live && isOnboardingTest(user.email))
    throw new AppError(409, "Use Stripe Sandbox for onboarding test payments.");
  await verifyAssessmentMerchant(config);
  const order = await transaction(async (client) => {
    if (config.live && input.tier === "human" && !config.bridge)
      throw new AppError(409, "Human Intelligence booking is coming soon.");
    const meeting = input.tier === "human" && config.bridge;
    if (meeting && !input.slot)
      throw new AppError(400, "Choose a meeting time.");
    const scope = await purchaseScope(client, user, input.review, config);
    if (fullReviewOnly && !scope.bundle)
      throw new AppError(
        409,
        "Start a Free Snapshot to buy an Ultimate review. Earlier assessments stay in My Progress.",
      );

    if (scope.bundle && input.tier === "human" && !config.bridge)
      throw new AppError(409, "Human review booking is unavailable.");
    await lockAssessmentScope(client, scope);
    if (scope.bundle && isProfessionalReview(input))
      await checkProfessionalReview(client, scope);
    const pending = await pendingOrder(client, scope);
    if (pending) {
      if (
        pending.tier !== input.tier ||
        (pending.consultation_promo_code ||
          pending.meeting_promo_code ||
          pending.promo_code) !== (input.promotion || null) ||
        pending.amount_pence + pending.invoice_balance_pence !== input.due ||
        (meeting && pending.meeting_at?.toISOString() !== input.slot) ||
        pending.stripe_account !== config.account
      )
        throw new AppError(
          409,
          "A checkout already exists for this assessment. Check its status before opening another.",
        );
      return pending;
    }
    // Count reservations and check the applicable price under the same lock
    // as the insert. A resumed checkout already owns its place.
    if (scope.bundle && input.tier === "human")
      await client.query(
        "SELECT pg_advisory_xact_lock(hashtext('director-human-bundle-capacity'))",
      );
    const { quote, promo } = await newQuote(client, scope, user.id, input);
    if (meeting && quote.due < consultationDeposit)
      throw new AppError(
        409,
        "Contact us to settle this discounted appointment.",
      );
    if (input.due !== quote.due)
      throw new AppError(
        409,
        "Your price has changed. Refresh the calculation before continuing.",
      );
    const price =
      config.live || scope.bundle
        ? null
        : await assessmentStripePrice(config, input.tier);
    const stripePromo =
      promo && price
        ? await verifiedStripePromotion(config, promo, price.product)
        : null;
    const now = Math.floor(Date.now() / 1000);
    const expiresAt = Math.min(
      now + 3600,
      promo?.ends_at ? Math.floor(promo.ends_at.getTime() / 1000) : Infinity,
      stripePromo?.expiresAt ?? Infinity,
    );
    if (expiresAt < now + 1860)
      throw new AppError(
        409,
        "This promotion is too close to its expiry for a new checkout.",
      );
    const {
      rows: [reserved],
    } = await client.query<AssessmentOrder>(
      `INSERT INTO director.assessment_orders
        (owner_id, report_id, framework, review_id, tier, stripe_account, stripe_price_id, stripe_product_id,
         list_pence, promo_code, stripe_promo_id, discount_pence, credit_pence, amount_pence, expires_at, msi_attribution, livemode, meeting_at, meeting_email, invoice_balance_pence,meeting_credit_pence,meeting_discount_pence,consultation_promo_code,bundle,suggested_pence)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,to_timestamp($15),true,$16,$17,$18,$19,$20,$21,$22,$23,$24)
      RETURNING *`,
      [
        ...scopeParameters(scope),
        scope.review_id,
        input.tier,
        config.account,
        price?.id ?? null,
        price?.product ?? null,
        meeting ? consultationDeposit : quote.list,
        meeting ? null : (promo?.code ?? null),
        meeting ? null : (stripePromo?.id ?? promo?.stripe_code_id ?? null),
        meeting ? 0 : quote.discount,
        meeting ? 0 : quote.credit,
        meeting ? consultationDeposit : quote.due,
        expiresAt,
        config.live,
        meeting ? input.slot : null,
        meeting ? user.email : null,
        meeting ? quote.due - consultationDeposit : 0,
        meeting ? quote.credit : 0,
        meeting ? quote.discount : 0,
        meeting ? (promo?.code ?? null) : null,
        !!scope.bundle,
        "suggested" in quote ? quote.suggested : null,
      ],
    );
    if (reserved.bundle && reserved.amount_pence === 0) {
      const {
        rows: [credited],
      } = await client.query<AssessmentOrder>(
        "UPDATE director.assessment_orders SET state='paid',paid_at=now(),updated_at=now() WHERE id=$1 RETURNING *",
        [reserved.id],
      );
      await enqueuePaidPerspectives(client, credited);
      return credited;
    }
    return reserved;
  });
  if (order.state === "paid" && order.bundle && order.amount_pence === 0)
    return {
      id: order.id,
      state: order.state,
      quote: priceFromOrder(order),
      clientSecret: null,
      publishableKey: config.publishableKey,
      sandbox: !config.live,
      creditOnly: true,
    };
  // The reservation is already durable. Serialise Stripe creation so retries
  // can resume it without racing the same provider idempotency key.
  return transaction(async (client) => {
    await lockAssessmentScope(client, order);
    const {
      rows: [current],
    } = await client.query<AssessmentOrder>(
      "SELECT * FROM director.assessment_orders WHERE id=$1",
      [order.id],
    );
    if (!current || current.state === "expired")
      throw new AppError(
        409,
        "This checkout has expired. Request a new calculation.",
      );
    return stripeCheckoutForOrder(client, current, config);
  }).catch(async (error) => {
    if (order.meeting_at && error instanceof AppError && error.status === 409)
      await query(
        "UPDATE director.assessment_orders SET state='expired' WHERE id=$1 AND state='creating' AND stripe_session_id IS NULL",
        [order.id],
      );
    throw error;
  });
}

async function stripeCheckoutForOrder(
  client: PoolClient,
  order: AssessmentOrder,
  config: AssessmentStripeConfig,
) {
  if (order.stripe_session_id) {
    const session = await readAssessmentSession(
      config,
      order.stripe_session_id,
    );
    validateSession(order, session);
    return checkoutResponse(order, session, config);
  }
  if (order.state !== "creating")
    throw new AppError(
      409,
      "The saved Stripe checkout reference is unavailable.",
    );
  const params = new URLSearchParams({
    mode: "payment",
    ui_mode: "embedded",
    redirect_on_completion: "never",
    "adaptive_pricing[enabled]": "false",
    ...(config.live ? {} : { "payment_method_types[0]": "card" }),
    "line_items[0][quantity]": "1",
    expires_at: String(Math.floor(order.expires_at.getTime() / 1000)),
    client_reference_id: order.id,
    "metadata[payment_type]": metadataType,
    "metadata[assessment_order]": order.id,
    "payment_intent_data[metadata][payment_type]": metadataType,
    "payment_intent_data[metadata][assessment_order]": order.id,
  });
  if (order.bundle) {
    params.set("metadata[assessment_scope]", "report_bundle");
    params.set(
      "payment_intent_data[metadata][assessment_scope]",
      "report_bundle",
    );
  }
  if (order.msi_attribution)
    labelMsiPayment(params, {
      stream: "report_sale",
      tier: order.tier,
      framework: order.framework,
    });
  if (config.live || order.bundle) {
    params.set("line_items[0][price_data][currency]", "gbp");
    params.set(
      "line_items[0][price_data][unit_amount]",
      String(order.amount_pence),
    );
    params.set(
      "line_items[0][price_data][product_data][name]",
      "MSI · My Impact Director · " +
        assessmentTierNames[order.tier] +
        (order.bundle ? " · All three perspectives" : ""),
    );
  } else if (order.credit_pence > 0 && order.stripe_product_id) {
    params.set("line_items[0][price_data][currency]", "gbp");
    params.set(
      "line_items[0][price_data][unit_amount]",
      String(order.list_pence - order.credit_pence),
    );
    params.set("line_items[0][price_data][product]", order.stripe_product_id);
  } else if (order.stripe_price_id)
    params.set("line_items[0][price]", order.stripe_price_id);
  else throw new AppError(409, "Missing assessment price.");
  if (order.stripe_promo_id)
    params.set("discounts[0][promotion_code]", order.stripe_promo_id);
  const session = config.bridge
    ? await shed<AssessmentStripeSession>("create", {
        order: order.id,
        ...(order.bundle ? { scope: "bundle" } : {}),
        tier: order.tier,
        framework: order.framework,
        amount: String(order.amount_pence),
        expires: String(Math.floor(order.expires_at.getTime() / 1000)),
        ...(order.meeting_at
          ? {
              slot: order.meeting_at.toISOString(),
              email: order.meeting_email!,
              balance: String(order.invoice_balance_pence),
            }
          : {}),
      })
    : await assessmentStripe<AssessmentStripeSession>(
        config,
        "checkout/sessions",
        params,
        "mid-assessment-" + order.id,
      );
  validateSession(order, session);
  const {
    rows: [recorded],
  } = await client.query<AssessmentOrder>(
    `UPDATE director.assessment_orders
     SET stripe_session_id=$2, state='open', updated_at=now()
     WHERE id=$1 AND state='creating'
     RETURNING *`,
    [order.id, session.id],
  );
  if (!recorded)
    throw new AppError(
      409,
      "This checkout has expired. Request a new calculation.",
    );
  return checkoutResponse(recorded, session, config);
}

function checkoutResponse(
  order: AssessmentOrder,
  session: AssessmentStripeSession,
  config: AssessmentStripeConfig,
) {
  return {
    id: order.id,
    state: order.state,
    quote: priceFromOrder(order),
    clientSecret:
      order.state === "open" && session.status === "open"
        ? session.client_secret
        : null,
    publishableKey: config.publishableKey,
    sandbox: !config.live,
  };
}

function validateSession(
  order: AssessmentOrder,
  session: AssessmentStripeSession,
) {
  if (
    !(
      order.livemode ? /^cs_live_[A-Za-z0-9]+$/ : /^cs_test_[A-Za-z0-9]+$/
    ).test(session.id) ||
    (order.stripe_session_id && order.stripe_session_id !== session.id) ||
    session.livemode !== order.livemode ||
    session.currency !== "gbp" ||
    session.mode !== "payment" ||
    session.amount_total !== order.amount_pence ||
    session.total_details?.amount_discount !==
      (order.meeting_at ? 0 : order.discount_pence) ||
    session.total_details.amount_tax !== 0 ||
    session.metadata?.payment_type !== metadataType ||
    session.metadata.assessment_order !== order.id
  )
    throw new AppError(
      409,
      "The Stripe payment does not match the assessment order.",
    );
}

export function assessmentAccess(
  user: Identity,
  reviewId: string,
  offers = false,
) {
  const config = user.founder
    ? assessmentStripeConfig(true)
    : requireAssessmentStripe(true);
  return transaction(async (client) => {
    const scope = await purchaseScope(
      client,
      user,
      reviewId,
      config ?? founderScope,
    );
    if (!user.founder) await lockAssessmentScope(client, scope);
    const payments = config
      ? await settledAssessmentPayments(client, scope)
      : [];
    const founderPayments = user.founder
      ? await settledAssessmentPayments(client, {
          ...scope,
          stripe_account: founderScope.account,
          livemode: false,
        })
      : [];
    const customerLevel = currentLevel(scope, payments);
    const level =
      [...assessmentTiers]
        .reverse()
        .find(
          (tier) =>
            tier === customerLevel ||
            founderPayments.some(
              (payment) => payment.tier === tier && payment.earned,
            ),
        ) ?? "everyday";
    const promo =
      offers && !scope.bundle && config?.live && config.bridge
        ? await findPromotion(client, scope, foundingOffer.code)
        : null;
    return {
      level,
      customerLevel,
      ownedTiers: [
        ...new Set(
          [...payments, ...founderPayments]
            .filter((p) => p.earned)
            .map((p) => p.tier),
        ),
      ],
      founder: user.founder,
      bundle: !!scope.bundle,
      pricePolicy: scope.bundle
        ? await bundlePriceTerms(client, {
            ownerId: user.id,
            reportId: scope.report_id,
          })
        : undefined,
      credit: eligibleAssessmentPayments(payments),
      founding: promo
        ? { code: foundingOffer.code, discount: promo.discount_pence }
        : null,
      booking: user.founder || !!config?.bridge,
      framework: scope.framework,
    };
  });
}
export async function assessmentLevel(user: Identity, reviewId: string) {
  return (await assessmentAccess(user, reviewId)).level;
}

export async function assessmentOrderStatus(user: Identity, id: string) {
  const config = requireAssessmentStripe(true);
  const [order] = await query<AssessmentOrder>(
    "SELECT * FROM director.assessment_orders WHERE id=$1 AND owner_id=$2 AND stripe_account=$3 AND livemode=$4",
    [id, user.id, config.account, config.live],
  );
  if (!order) throw new AppError(404, "This assessment order is unavailable.");
  if (config.bridge && order.state === "open" && order.stripe_session_id) {
    const session = await readAssessmentSession(
      config,
      order.stripe_session_id,
    );
    if (await reconcileSession(config, order, session)) {
      const [latest] = await query<AssessmentOrder>(
        "SELECT * FROM director.assessment_orders WHERE id=$1",
        [id],
      );
      Object.assign(order, latest);
    }
  } else if (
    order.state === "open" &&
    order.stripe_session_id &&
    order.expires_at.getTime() <= Date.now()
  ) {
    const session = await readAssessmentSession(
      config,
      order.stripe_session_id,
    );
    validateSession(order, session);
    if (session.status === "expired") {
      await query(
        "UPDATE director.assessment_orders SET state='expired', updated_at=now() WHERE id=$1 AND state='open'",
        [id],
      );
      order.state = "expired";
    }
  }
  return {
    id,
    tier: order.tier,
    state: order.state,
    creditOnly: !!order.bundle && order.amount_pence === 0,
    refunded: order.refunded_pence,
    dispute: order.dispute_status,
    meetingState: order.meeting_state,
    quote: priceFromOrder(order),
  };
}

async function reconcileSession(
  config: AssessmentStripeConfig,
  order: AssessmentOrder,
  session: AssessmentStripeSession,
) {
  validateSession(order, session);
  const paid = session.payment_status === "paid",
    expired = session.status === "expired";
  if (!paid && !expired) return false;
  const intent =
    typeof session.payment_intent === "object" ? session.payment_intent : null;
  const charge = intent?.latest_charge;
  // Webhook and reconciliation take the same lock and independently verify current Stripe state.
  await settleAssessmentEvent(config, {
    id:
      "reconcile_" +
      session.id +
      "_" +
      session.status +
      "_" +
      (typeof charge === "object" && charge ? charge.amount_refunded : 0) +
      "_" +
      (typeof charge === "object" && charge ? String(charge.disputed) : ""),
    type: expired ? "checkout.session.expired" : "checkout.session.completed",
    livemode: config.live,
    data: { object: { id: session.id, metadata: session.metadata } },
  });
  return true;
}

export async function reconcileSharedPayments() {
  if (!process.env.MID_SHED_SERVICE_KEY) return 0;
  const config = requireAssessmentStripe(true);
  if (!config.bridge) return 0;
  const rows = await query<AssessmentOrder>(
    `WITH todo AS (SELECT id FROM director.assessment_orders WHERE stripe_account=$1 AND livemode=$2 AND stripe_session_id IS NOT NULL
    AND ((state='open' AND coalesce(checked_at,created_at)<now()-interval '1 minute') OR (state='paid' AND coalesce(checked_at,created_at)<now()-interval '12 hours'))
    ORDER BY coalesce(checked_at,created_at) LIMIT 5 FOR UPDATE SKIP LOCKED)
    UPDATE director.assessment_orders o SET checked_at=now() FROM todo WHERE o.id=todo.id RETURNING o.*`,
    [config.account, config.live],
  );
  await Promise.allSettled(
    rows.map(async (order) =>
      reconcileSession(
        config,
        order,
        await readAssessmentSession(config, order.stripe_session_id!),
      ),
    ),
  );
  return rows.length;
}

export type AssessmentStripeEvent = {
  id: string;
  type: string;
  livemode: boolean;
  account?: string;
  data: { object: Record<string, unknown> };
};

export async function settleAssessmentEvent(
  config: AssessmentStripeConfig,
  event: AssessmentStripeEvent,
) {
  if (
    event.livemode !== config.live ||
    (event.account && event.account !== config.account)
  ) {
    throw new AppError(400, "Unexpected payment environment.");
  }
  const object = event.data.object;
  let orderId: unknown;
  let sessionId: string | undefined;
  if (
    [
      "checkout.session.completed",
      "checkout.session.expired",
      "checkout.session.async_payment_succeeded",
      "checkout.session.async_payment_failed",
    ].includes(event.type)
  ) {
    const metadata = object.metadata as Record<string, unknown> | undefined;
    if (metadata?.payment_type !== metadataType) return;
    orderId = metadata.assessment_order;
    sessionId = typeof object.id === "string" ? object.id : undefined;
  } else if (
    event.type === "charge.refunded" ||
    event.type.startsWith("charge.dispute.")
  ) {
    if (
      typeof object.payment_intent !== "string" ||
      !/^pi_[a-zA-Z0-9]+$/.test(object.payment_intent)
    )
      return;
    const [existing] = await query<{ id: string }>(
      "SELECT id FROM director.assessment_orders WHERE stripe_intent_id=$1 AND stripe_account=$2 AND livemode=$3",
      [object.payment_intent, config.account, config.live],
    );
    orderId = existing?.id;
    if (!orderId) {
      const intent = await assessmentStripe<{
        metadata?: Record<string, string>;
      }>(config, "payment_intents/" + object.payment_intent);
      if (intent.metadata?.payment_type !== metadataType) return;
      orderId = intent.metadata.assessment_order;
    }
  } else return;
  const parsed = z.uuid().safeParse(orderId);
  if (!parsed.success)
    throw new AppError(409, "The order reference is missing.");
  await transaction(async (client) => {
    const {
      rows: [initial],
    } = await client.query<AssessmentOrder>(
      "SELECT * FROM director.assessment_orders WHERE id=$1 AND stripe_account=$2 AND livemode=$3",
      [parsed.data, config.account, config.live],
    );
    if (!initial)
      throw new AppError(409, "The assessment order could not be found.");
    await lockAssessmentScope(client, initial);
    const {
      rows: [order],
    } = await client.query<AssessmentOrder>(
      "SELECT * FROM director.assessment_orders WHERE id=$1 FOR UPDATE",
      [initial.id],
    );
    const {
      rows: [inserted],
    } = await client.query(
      `INSERT INTO director.assessment_payment_events(event_id, order_id, event_type)
       VALUES($1,$2,$3) ON CONFLICT (event_id) DO NOTHING RETURNING event_id`,
      [event.id, order.id, event.type],
    );
    if (!inserted) return;
    const reference = sessionId || order.stripe_session_id;
    if (!reference)
      throw new AppError(503, "The checkout is still being recorded.");
    const session = await readAssessmentSession(config, reference);
    validateSession(order, session);
    if (
      session.status === "expired" ||
      (event.type === "checkout.session.async_payment_failed" &&
        session.status === "complete" &&
        session.payment_status === "unpaid" &&
        typeof session.payment_intent === "object" &&
        session.payment_intent?.status === "requires_payment_method")
    ) {
      if (order.meeting_at && session.status === "expired")
        await shed("release", { id: session.id });
      await client.query(
        "UPDATE director.assessment_orders SET state='expired', stripe_session_id=$2, updated_at=now() WHERE id=$1 AND state IN ('open','creating')",
        [order.id, session.id],
      );
      return;
    }
    if (session.status !== "complete" || session.payment_status !== "paid")
      return;
    const intent = session.payment_intent;
    if (
      !intent ||
      typeof intent === "string" ||
      (order.stripe_intent_id && intent.id !== order.stripe_intent_id) ||
      !/^pi_[A-Za-z0-9]+$/.test(intent.id) ||
      intent.currency !== "gbp" ||
      intent.amount_received !== order.amount_pence ||
      intent.status !== "succeeded" ||
      intent.metadata?.payment_type !== metadataType ||
      intent.metadata.assessment_order !== order.id ||
      !intent.latest_charge?.paid ||
      !intent.latest_charge.captured ||
      intent.latest_charge.amount_captured !== order.amount_pence
    ) {
      throw new AppError(
        409,
        "The captured Stripe payment could not be verified.",
      );
    }
    const charge = intent.latest_charge;
    const refunded = charge.amount_refunded;
    const dispute =
      charge.disputed ||
      order.dispute_status ||
      event.type.startsWith("charge.dispute.")
        ? await assessmentDispute(
            config,
            intent.id,
            order.amount_pence - refunded,
          )
        : { status: null, blocked: 0 };
    const fee =
      charge.balance_transaction?.currency === "gbp"
        ? charge.balance_transaction.fee
        : null;
    await client.query(
      `UPDATE director.assessment_orders
       SET state='paid', paid_at=COALESCE(paid_at,to_timestamp($3)), paid_pence=amount_pence,
       refunded_pence=$4, blocked_pence=$5, dispute_status=$6, stripe_intent_id=$7,
       stripe_fee_pence=COALESCE($8,stripe_fee_pence), stripe_session_id=$2, updated_at=now()
       WHERE id=$1`,
      [
        order.id,
        session.id,
        charge.created,
        refunded,
        dispute.blocked,
        dispute.status,
        intent.id,
        fee,
      ],
    );
    if (
      order.meeting_at &&
      refunded === 0 &&
      dispute.blocked === 0 &&
      !order.meeting_state
    ) {
      const booked = await shed<{
        state: "confirmed" | "refunded";
        meet?: string;
      }>("confirm", { id: session.id });
      await client.query(
        "UPDATE director.assessment_orders SET meeting_state=$2,meet_url=$3 WHERE id=$1",
        [order.id, booked.state, booked.meet || null],
      );
      order.meeting_state = booked.state;
    }
    if (order.meeting_at && config.bridge) {
      const captured = new Date(charge.created * 1000);
      if (order.meeting_state === "confirmed")
        await recordBookEvent(client, order.id, "booking.confirmed", captured);
      await recordBookEvent(client, order.id, "deposit.paid", captured);
      if (refunded === order.amount_pence)
        await recordBookEvent(client, order.id, "deposit.refunded", new Date());
    }
    if (
      (order.tier !== "human" || order.meeting_state === "confirmed") &&
      order.owner_id
    ) {
      if (order.bundle) {
        if (order.tier === "ultimate") await awardFounding50(client, order.id);
        await enqueuePaidPerspectives(client, order);
        if (
          order.tier === "human" &&
          order.meeting_state === "confirmed" &&
          refunded === 0 &&
          dispute.blocked === 0
        )
          await enqueueHumanReview(client, order.id);
      } else
        await client.query(
          `INSERT INTO director.paid_assessments(order_id,review_id)
         SELECT $1,id FROM director.reviews WHERE id=$2 ON CONFLICT DO NOTHING`,
          [order.id, order.review_id],
        );
    }
    if (
      order.tier === "human" &&
      (!order.meeting_at || order.meeting_state === "confirmed") &&
      order.owner_id
    ) {
      await client.query(
        `INSERT INTO director.assessment_project_credits(human_order_id, owner_id, report_id, framework, starts_at, ends_at)
        VALUES ($1,$2,$3,$4,to_timestamp($5),to_timestamp($5)+interval '60 days')
        ON CONFLICT (owner_id, report_id, framework) DO NOTHING`,
        [order.id, ...scopeParameters(order), charge.created],
      );
    }
  });
}

async function enqueuePaidPerspectives(
  client: PoolClient,
  order: AssessmentOrder,
) {
  const policy = await readCommercialPolicy(client);
  const model =
    order.tier === "advanced" ? policy.advancedModel : policy.ultimateModel;
  await client.query(
    `WITH purchase AS (
       SELECT o.* FROM director.assessment_orders o JOIN director.reports r ON r.id=o.report_id
       WHERE o.id=$1 AND r.expires_at>now() AND ${earnedAssessmentOrder})
     INSERT INTO director.paid_perspectives(order_id,report_id,framework,requested_model,result,model,reused_order_id,methodology_version,intelligence_config)
     SELECT p.id,p.report_id,f.framework,$2,previous.result,previous.model,previous.order_id,previous.methodology_version,previous.intelligence_config FROM purchase p
     CROSS JOIN (VALUES ('claims'),('excellence'),('report')) f(framework)
     LEFT JOIN LATERAL (
       SELECT j.result,j.model,j.order_id,j.methodology_version,j.intelligence_config FROM director.paid_perspectives j JOIN director.assessment_orders o ON o.id=j.order_id
       WHERE p.tier='human' AND o.tier='ultimate' AND o.id<>p.id AND o.owner_id=p.owner_id AND o.report_id=p.report_id
       AND o.stripe_account=p.stripe_account AND o.livemode=p.livemode AND j.framework=f.framework AND ${releasedBundleSQL("o.id")}
       AND j.requested_model=$2 AND ${earnedAssessmentOrder} ORDER BY o.paid_at DESC LIMIT 1
     ) previous ON true ON CONFLICT DO NOTHING`,
    [order.id, model],
  );
}
