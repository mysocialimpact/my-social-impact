import { purchasedReports } from "@/lib/paid-assessments";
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
    const { id, review } = z
      .object({ id: z.uuid().optional(), review: z.uuid().optional() })
      .strict()
      .parse(await readJson(req));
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
          }
        : {
            credits:
              !config || config.live ? [] : await customerProjectCredits(user),
          };
    if ("reports" in data) {
      const pricing =
        data.pricePolicy &&
        (({ models, ...publicPrices }) => publicPrices)(data.pricePolicy);
      const reports = data.reports.map(({ model, ...report }) => {
        void model;
        return report;
      });
      return Response.json(
        { ...data, pricePolicy: pricing, reports },
        { headers: { "cache-control": "private,no-store" } },
      );
    }
    return Response.json(data, { headers: { "cache-control": "no-store" } });
  } catch (e) {
    return failure(e);
  }
}
