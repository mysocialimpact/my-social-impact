import {
  includedFounding50Session,
  claimSnapshotSession,
} from "@/lib/founding-50";
import { purchasedReports, retryPaidAssessment } from "@/lib/paid-assessments";
import { FRAMEWORKS } from "@/lib/rubric";
import { query } from "@/lib/db";
import { z } from "zod";
import { identity } from "@/lib/auth";
import {
  assessmentAccess,
  assessmentOrderStatus,
} from "@/lib/assessment-orders";
import { customerProjectCredits } from "@/lib/assessment-commerce-admin";
import {
  assessmentStripeConfig,
  requireAssessmentStripe,
} from "@/lib/assessment-stripe";
import {
  AppError,
  failure,
  rateLimit,
  readJson,
  sameOrigin,
} from "@/lib/security";

export async function POST(req: Request) {
  try {
    sameOrigin(req);
    const user = await identity(req);
    if (!user.emailVerified || user.anonymous)
      throw new AppError(
        403,
        "Verify your account to see payment information.",
      );
    const input = await readJson(req);
    if (input.action === "retry") {
      const { order, framework } = z
        .object({
          action: z.literal("retry"),
          order: z.uuid(),
          framework: z.enum(FRAMEWORKS),
        })
        .strict()
        .parse(input);
      await rateLimit("assessment-retry:" + user.id, 8, 3600);
      await retryPaidAssessment(user, order, framework);
      return Response.json(
        { ok: true },
        { headers: { "cache-control": "no-store" } },
      );
    }
    const { id, review } = z
      .object({ id: z.uuid().optional(), review: z.uuid().optional() })
      .strict()
      .parse(input);
    await rateLimit("assessment-status:" + user.id, 90, 900);
    const config =
      user.founder && !id
        ? assessmentStripeConfig(true)
        : requireAssessmentStripe(true);
    const data = id
      ? await assessmentOrderStatus(user, id)
      : review
        ? {
            ...(await assessmentAccess(user, review, true)),
            reports: await purchasedReports(user, review, config),
            foundingSession:
              (await includedFounding50Session(user.id, review)) ??
              (user.founder
                ? null
                : await claimSnapshotSession(user.id, review)),
          }
        : {
            credits:
              !config || config.live ? [] : await customerProjectCredits(user),
          };
    if ("reports" in data) {
      // The limit is lifetime places, including both early orders and free snapshots.
      const [offer] =
        data.bundle && review
          ? await query<{ remaining: number | null; requested: boolean }>(
              `SELECT
        CASE WHEN starts_at<=now() THEN greatest(0,50-(SELECT coalesce(max(place),0) FROM director.founding_50_places))::int END remaining,
        EXISTS (SELECT 1 FROM director.enquiries e JOIN director.reviews a ON a.id=e.review_id
          JOIN director.reviews b ON b.report_id=a.report_id
          WHERE b.id=$1 AND e.owner_id=$2 AND e.service='discussion'
          AND e.message LIKE 'Founding 50 · 30-minute session request. %') requested
        FROM director.founding_50_launch WHERE singleton`,
              [review, user.id],
            ).catch(() => [])
          : [];
      const pricing =
        data.pricePolicy &&
        (({ models, ...publicPrices }) => publicPrices)(data.pricePolicy);
      const reports = data.reports.map(({ model, ...report }) => {
        void model;
        return report;
      });
      return Response.json(
        {
          ...data,
          pricePolicy: pricing,
          reports,
          foundingRemaining: offer?.remaining ?? null,
          foundingSession: data.foundingSession && {
            ready: data.foundingSession.ready,
            requested: Boolean(offer?.requested),
          },
        },
        { headers: { "cache-control": "private,no-store" } },
      );
    }
    return Response.json(data, { headers: { "cache-control": "no-store" } });
  } catch (e) {
    return failure(e);
  }
}
