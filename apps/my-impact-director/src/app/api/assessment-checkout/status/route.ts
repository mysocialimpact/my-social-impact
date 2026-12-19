import {
  includedFounding50Session,
  founding50Remaining,
} from "@/lib/founding-50";
import { purchasedReports, retryPaidAssessment } from "@/lib/paid-assessments";
import { FRAMEWORKS } from "@/lib/rubric";
import { latestSnapshot } from "@/lib/impact";
import { consentVersion } from "@/lib/impact-definitions";
import { publicEvidenceMilestone } from "@/lib/impact-public";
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
              user.founder || user.founderInUserMode
                ? null
                : await includedFounding50Session(user.id, review),
          }
        : {
            credits:
              !config || config.live ? [] : await customerProjectCredits(user),
          };
    if ("reports" in data) {
      const completed = data.reports.some(
        (r) => r.tier === "ultimate" && r.status === "ready",
      );
      const [remaining, [offer], snapshot, [permission], [appointment]] =
        await Promise.all([
          data.bundle ? founding50Remaining() : null,
          data.foundingSession && review
            ? query<{ requested: boolean; booked: boolean }>(
                `SELECT bool_or(e.calendar_founding_place IS NOT NULL) booked,
                 bool_or(e.message LIKE 'Founding 50 · 30-minute session request. %') requested
               FROM director.enquiries e JOIN director.reviews a ON a.id=e.review_id
               JOIN director.reviews b ON b.report_id=a.report_id
               WHERE b.id=$1 AND e.owner_id=$2 AND e.service='discussion'`,
                [review, user.id],
              )
            : [],
          completed ? latestSnapshot().catch(() => undefined) : undefined,
          completed
            ? query<{ granted: boolean }>(
                `SELECT p.granted AND p.version=$2 granted
          FROM director.impact_permissions p JOIN director.reviews v ON v.report_id=p.report_id
          WHERE v.id=$1 AND p.scope='aggregate-research-and-benchmarking'
          ORDER BY p.id DESC LIMIT 1`,
                [review, consentVersion],
              ).catch(() => [])
            : [],
          completed && config && !user.founder
            ? query<{
                slot: string;
                state: string;
                meet: string | null;
                id: string;
              }>(
                `SELECT o.meeting_at slot,coalesce(o.meeting_state,o.state) state,o.meet_url meet,o.id
          FROM director.assessment_orders o JOIN director.reviews v ON v.report_id=o.report_id
          WHERE v.id=$1 AND o.owner_id=$2 AND o.stripe_account=$3 AND o.livemode=$4 AND o.meeting_at IS NOT NULL
          AND ((o.state='paid' AND o.refunded_pence=0 AND o.blocked_pence=0 AND o.meeting_state='confirmed')
            OR (o.state IN ('creating','open') AND o.expires_at>now()))
          ORDER BY o.paid_at DESC NULLS LAST,o.created_at DESC LIMIT 1`,
                [review, user.id, config.account, config.live],
              )
            : [],
        ]);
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
          foundingRemaining: remaining,
          appointment,
          benchmark: completed
            ? {
                count: snapshot?.measurements.research ?? null,
                measuredAt: snapshot?.measured_at,
                goal: publicEvidenceMilestone,
                granted: !!permission?.granted,
              }
            : undefined,
          foundingSession: data.foundingSession && {
            ready: data.foundingSession.ready,
            requested: Boolean(offer?.requested),
            booked: Boolean(offer?.booked),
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
