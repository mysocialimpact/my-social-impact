import { z } from "zod";
import { founder } from "@/lib/auth";
import { query } from "@/lib/db";
import { sameOrigin, readJson, failure, rateLimit } from "@/lib/security";

export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const actor = await founder(request);
    const { id } = z
      .object({ id: z.uuidv4() })
      .strict()
      .parse(await readJson(request));
    await rateLimit("onboarding-rehearsal:" + actor.id, 30, 3600);
    await query(
      "INSERT INTO director.audit(actor_id,action,resource_id,event_key) VALUES($1,'onboarding-test-created',$2,$3) ON CONFLICT(event_key) DO NOTHING",
      [actor.id, id, "onboarding-test:" + id],
    );
    return Response.json({ id }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return failure(error);
  }
}
