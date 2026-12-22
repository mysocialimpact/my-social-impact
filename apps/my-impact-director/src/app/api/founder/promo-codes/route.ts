import { founder } from "@/lib/auth";
import { failure, readJson, sameOrigin, rateLimit } from "@/lib/security";
import {
  consultationInput,
  saveConsultationCode,
} from "@/lib/consultation-promotions";
export async function POST(req: Request) {
  try {
    sameOrigin(req);
    const actor = await founder(req);
    await rateLimit("consultation-codes:" + actor.id, 60, 900);
    await saveConsultationCode(
      actor.id,
      consultationInput.parse(await readJson(req)),
    );
    return Response.json({ saved: true });
  } catch (e) {
    return failure(e);
  }
}
