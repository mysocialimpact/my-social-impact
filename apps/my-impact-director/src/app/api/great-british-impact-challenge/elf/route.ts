import { z } from "zod";
import { createGuest, privateNetworkKey } from "@/lib/access";
import { visitor } from "@/lib/auth";
import { issueGifts, recordGiftShare } from "@/lib/challenge-gifts";
import { festiveChallenge } from "@/lib/challenge-season";
import {
  AppError,
  failure,
  rateLimit,
  readJson,
  sameOrigin,
} from "@/lib/security";

const signal = z.union([
  z.object({ join: z.literal(true), review: z.uuid().optional() }).strict(),
  z.object({ shared: z.uuid() }).strict(),
]);
export async function POST(req: Request) {
  try {
    sameOrigin(req);
    const input = signal.parse(await readJson(req, 512));
    await rateLimit("gbic-gifts:" + privateNetworkKey(req), 120, 3600);
    if ("shared" in input) {
      await recordGiftShare(await visitor(req), input.shared);
      return new Response(null, { status: 204 });
    }
    if (!festiveChallenge()) return Response.json({ gifts: null });
    const headers = new Headers({ "cache-control": "no-store" });
    let user;
    try {
      user = await visitor(req);
    } catch (e) {
      if (input.review || !(e instanceof AppError && e.status === 401)) throw e;
      const guest = await createGuest(req);
      if (guest.cookie) headers.set("set-cookie", guest.cookie);
      user = guest.user;
    }
    return Response.json(
      { gifts: await issueGifts(user, input.review) },
      { headers },
    );
  } catch (e) {
    return failure(e);
  }
}
