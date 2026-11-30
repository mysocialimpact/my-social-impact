import { randomUUID } from "node:crypto";
import { founder } from "@/lib/auth";
import { sameOrigin, rateLimit, failure } from "@/lib/security";
import { shed } from "@/lib/shed-service";
export async function POST(req: Request) {
  try {
    sameOrigin(req);
    const actor = await founder(req);
    await rateLimit("meeting-checkout-check:" + actor.id, 4, 3600);
    return Response.json(await shed("verify-checkout", { id: randomUUID() }), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (e) {
    return failure(e);
  }
}
