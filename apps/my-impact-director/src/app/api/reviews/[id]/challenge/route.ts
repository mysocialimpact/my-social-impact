import { z } from "zod";
import { visitor } from "@/lib/auth";
import { challengeProfile, saveChallengeProfile } from "@/lib/challenge-store";
import {
  sameOrigin,
  rateLimit,
  readJson,
  failure,
  AppError,
} from "@/lib/security";

export async function POST(
  req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  try {
    sameOrigin(req);
    const user = await visitor(req);
    if (
      user.anonymous ||
      !user.emailVerified ||
      user.founder ||
      user.founderInUserMode
    )
      throw new AppError(
        403,
        "Sign in to your account to save organisation details.",
      );
    const id = z.uuid().parse((await ctx.params).id);
    await rateLimit("challenge-details:" + user.id, 20, 3600);
    const data = challengeProfile.safeParse(await readJson(req, 2048));
    if (!data.success)
      throw new AppError(
        400,
        "Check your organisation name, website domain, country and type.",
      );
    await saveChallengeProfile(id, user.accessIds ?? [user.id], data.data);
    return Response.json({ ok: true });
  } catch (e) {
    return failure(e);
  }
}
