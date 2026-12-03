import { founder } from "@/lib/auth";
import {
  humanQueue,
  humanReviewChange,
  updateHumanReview,
} from "@/lib/human-review";
import { failure, readJson, sameOrigin } from "@/lib/security";
import { z } from "zod";
export async function GET(req: Request) {
  try {
    const actor = await founder(req);
    const page = z.coerce
      .number()
      .int()
      .min(0)
      .max(100000)
      .parse(new URL(req.url).searchParams.get("page") || 0);
    return Response.json(await humanQueue(actor.id, page), {
      headers: { "cache-control": "private, no-store" },
    });
  } catch (e) {
    return failure(e);
  }
}
export async function POST(req: Request) {
  try {
    sameOrigin(req);
    const actor = await founder(req);
    await updateHumanReview(
      actor,
      humanReviewChange.parse(await readJson(req, 50000)),
    );
    return Response.json({ ok: true });
  } catch (e) {
    return failure(e);
  }
}
