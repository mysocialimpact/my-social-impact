import { humanReviewPricePence } from "@/lib/founding-50-copy";
import { releaseRehearsalReview } from "@/lib/release-rehearsal";
import { after } from "next/server";
import { processAssessmentQueue } from "@/lib/paid-assessments";
import { randomUUID } from "node:crypto";
import { accountEvent } from "@/lib/account-events";
import { z } from "zod";
import { identity } from "@/lib/auth";
import {
  assessmentOrderInput,
  openAssessmentOrder,
  quoteAssessmentOrder,
} from "@/lib/assessment-orders";
import { requireAssessmentStripe } from "@/lib/assessment-stripe";
import {
  AppError,
  failure,
  rateLimit,
  readJson,
  sameOrigin,
} from "@/lib/security";

import { commercialPlacements } from "@/lib/commercial-placements";
const context = z
  .object({
    placement: z.enum(commercialPlacements),
    entry: z.enum(commercialPlacements),
    device: z.enum(["mobile", "desktop"]),
    visit: z.uuid(),
  })
  .strict()
  .optional();
const inputSchema = z.discriminatedUnion("action", [
  assessmentOrderInput.extend({ context, action: z.literal("quote") }),
  assessmentOrderInput.extend({
    context,
    action: z.literal("checkout"),
    due: z.number().int().min(0).max(1000000),
    founderDiscount: z.number().int().positive().max(1000000).optional(),
  }),
]);

// Match the paid worker deadline, including any work scheduled via after().
export const maxDuration = 800;

export async function POST(req: Request) {
  try {
    sameOrigin(req);
    const user = await identity(req);
    const config = user.founder ? null : requireAssessmentStripe();
    const input = inputSchema.parse(await readJson(req));
    const rehearsal = releaseRehearsalReview();
    if (
      rehearsal &&
      (!user.founder || input.review !== rehearsal || input.tier !== "ultimate")
    )
      throw new AppError(
        404,
        "This checkout is unavailable in the release rehearsal.",
      );
    const professional =
      input.tier === "human" &&
      input.chosenPence === humanReviewPricePence &&
      !user.founder &&
      !user.founderInUserMode &&
      config?.bridge &&
      !!input.slot &&
      !input.promotion;
    if (
      input.tier === "advanced" ||
      (!user.founder && input.tier !== "ultimate" && !professional)
    )
      throw new AppError(
        410,
        "New report reviews are available through Ultimate AI. You can still open previous purchases in My Progress.",
      );
    await rateLimit("assessment-checkout:" + user.id, 30, 900);
    const result =
      input.action === "quote"
        ? await quoteAssessmentOrder(user, input, true)
        : await openAssessmentOrder(user, input, true);
    if (
      config?.live &&
      !user.founder &&
      !user.founderInUserMode &&
      input.action === "quote" &&
      input.tier !== "human"
    ) {
      await accountEvent(
        user.id,
        "upgrade-price-requested",
        input.review,
        `upgrade-price:${randomUUID()}`,
      ).catch(() => console.error("Could not record assessment quote event."));
    }
    if (
      config?.live &&
      !user.founder &&
      !user.founderInUserMode &&
      input.action === "checkout" &&
      "id" in result &&
      typeof result.id === "string"
    ) {
      await accountEvent(
        user.id,
        "commercial-checkout",
        input.review,
        "commercial-order:" + result.id,
        {
          ...input.context,
          order: result.id,
          target: input.tier,
          due: input.due,
        },
      ).catch(() => console.error("Could not record checkout attribution."));
    }
    if (
      "id" in result &&
      typeof result.id === "string" &&
      (("founderConfirmed" in result && result.founderConfirmed) ||
        ("state" in result && result.state === "paid"))
    ) {
      const id = result.id;
      after(() => processAssessmentQueue(id));
    }
    return Response.json(result, { headers: { "cache-control": "no-store" } });
  } catch (e) {
    return failure(e);
  }
}
