import { z } from "zod";
import { identity, workspaceModeCookie } from "@/lib/auth";
import { failure, AppError, sameOrigin, readJson } from "@/lib/security";

export async function POST(req: Request) {
  try {
    sameOrigin(req);
    const actor = await identity(req);
    if (!actor.founder && !actor.founderInUserMode)
      throw new AppError(403, "Founder access is required.");
    const { mode } = z
      .object({ mode: z.enum(["user", "founder"]) })
      .strict()
      .parse(await readJson(req, 128));
    return Response.json(
      { ok: true },
      {
        headers: {
          "cache-control": "private, no-store",
          "set-cookie": workspaceModeCookie(mode === "user"),
        },
      },
    );
  } catch (error) {
    return failure(error);
  }
}
