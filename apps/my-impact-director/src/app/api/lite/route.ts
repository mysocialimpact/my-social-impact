import { z } from "zod";
import { currentUser } from "@/sie/lib/auth";
import { consent } from "@/sie/lite/model";
import { start, change, saveWork, event } from "@/sie/lite/store";
import {
  sameOrigin,
  readJson,
  rateLimit,
  AppError,
  failure,
} from "@/lib/security";
const text = z.string().max(3000);
const request = z
  .object({
    org: z.string(),
    user: z.string(),
    pillar: z.enum([
      "purpose",
      "leadership",
      "data",
      "delivery",
      "communication",
    ]),
    revision: z.number().int().nonnegative(),
  })
  .and(
    z.discriminatedUnion("action", [
      z.object({
        action: z.literal("save"),
        answers: z
          .array(
            z.object({
              score: z.number().int().min(1).max(5).nullable(),
              text,
            }),
          )
          .length(25),
      }),
      z.object({ action: z.literal("start"), consent: z.literal(consent) }),
      z.object({
        action: z.enum(["support", "plans", "interrupted", "voice_error"]),
      }),
      z.object({
        action: z.enum(["draft", "pause", "reply", "finish"]),
        id: z.uuid(),
        text,
      }),
      z.object({
        action: z.literal("share"),
        id: z.uuid(),
        enabled: z.boolean(),
      }),
      z.object({
        action: z.literal("notes"),
        id: z.uuid(),
        summary: z.array(z.string().max(32000)).length(5),
      }),
    ]),
  );
export async function POST(req: Request) {
  try {
    sameOrigin(req);
    const u = await currentUser();
    if (!u) throw new AppError(401, "Please sign in again.");
    if (u.member_role === "viewer") throw new AppError(403, "This account has view-only access.");
    await rateLimit("lite:" + u.id, 180, 60);
    const c = request.parse(await readJson(req, 400000));
    if (
      u.active_context_type !== "account" ||
      u.organisation_id !== c.org ||
      u.id !== c.user
    )
      throw new AppError(403, "Account changed. Reopen My Progress.");
    const value =
      c.action === "save"
        ? await saveWork(c, c.revision, c.answers)
        : c.action === "start"
          ? await start(c, c.revision)
          : "id" in c
            ? await change(c, c)
            : await event(c.org, c.action);
    return Response.json(value || { ok: true }, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (e) {
    return failure(e);
  }
}
