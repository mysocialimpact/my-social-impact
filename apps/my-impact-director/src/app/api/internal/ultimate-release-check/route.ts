import { releaseRehearsalReview } from "@/lib/release-rehearsal";
import { identity } from "@/lib/auth";
import { query } from "@/lib/db";
import { processAssessmentQueue } from "@/lib/paid-assessments";
import { failure, sameOrigin } from "@/lib/security";
import { founderAssessmentAccount } from "@/lib/assessment-entitlement-sql";

export const maxDuration = 800;

export async function POST(req: Request) {
  const review = releaseRehearsalReview();
  if (process.env.VERCEL_ENV !== "preview" || !review)
    return new Response(null, { status: 404 });
  try {
    sameOrigin(req);
    const actor = await identity(req);
    if (!actor.founder || !actor.emailVerified)
      return new Response(null, { status: 404 });
    const [order] = await query<{ id: string }>(
      `SELECT id FROM director.assessment_orders
       WHERE review_id=$1 AND owner_id=$2 AND stripe_account=$3
         AND ai_budget_usd=2 AND tier='ultimate' AND compact_engine AND amount_pence=0
         AND state='paid' AND NOT livemode`,
      [review, actor.id, founderAssessmentAccount],
    );
    if (!order) return new Response(null, { status: 404 });
    return Response.json({ processed: await processAssessmentQueue(order.id) });
  } catch (error) {
    return failure(error);
  }
}
