import { z } from "zod";
import { identity } from "@/lib/auth";
import { accountEvent } from "@/lib/account-events";
import { assessmentLevel } from "@/lib/assessment-orders";
import { requireAssessmentStripe } from "@/lib/assessment-stripe";
import { query } from "@/lib/db";
import { failure, rateLimit, readJson, sameOrigin } from "@/lib/security";

const input = z.discriminatedUnion("stage", [
  z.object({ stage: z.literal("seen"), review: z.uuid() }).strict(),
  z
    .object({ stage: z.literal("opened"), review: z.uuid(), order: z.uuid() })
    .strict(),
]);

export async function POST(req: Request) {
  try {
    sameOrigin(req);
    const config = requireAssessmentStripe(true);
    const user = await identity(req);
    const event = input.parse(await readJson(req, 512));
    if (!config.live || user.founder || user.anonymous || !user.emailVerified)
      return new Response(null, { status: 204 });
    await rateLimit("assessment-engagement:" + user.id, 90, 900);
    if (event.stage === "seen") {
      if ((await assessmentLevel(user, event.review)) !== "everyday")
        return new Response(null, { status: 204 });
      await accountEvent(
        user.id,
        "upgrade-offer-seen",
        event.review,
        `upgrade-seen:${user.id}:${event.review}`,
      );
    } else {
      const [order] = await query(
        "SELECT 1 FROM director.assessment_orders WHERE id=$1 AND owner_id=$2 AND review_id=$3 AND livemode AND stripe_account=$4 AND stripe_session_id IS NOT NULL AND tier IN ('advanced','ultimate')",
        [event.order, user.id, event.review, config.account],
      );
      if (order)
        await accountEvent(
          user.id,
          "upgrade-checkout-opened",
          event.review,
          `upgrade-opened:${event.order}`,
          { order: event.order },
        );
    }
    return new Response(null, { status: 204 });
  } catch (e) {
    return failure(e);
  }
}
