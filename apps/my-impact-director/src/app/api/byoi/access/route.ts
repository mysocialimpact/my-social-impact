import { founder } from "@/lib/auth";
import { FOUNDER_OWNER } from "@/lib/founder-policy";
import { sameOrigin, AppError, failure, readJson } from "@/lib/security";
import { consent, revoke, status } from "@/lib/bi/byoi-auth";
import { z } from "zod";
const headers = { "Cache-Control": "private, no-store" };
async function owner(req: Request) {
  if ((await founder(req)).id !== FOUNDER_OWNER)
    throw new AppError(403, "Founder only");
}
export async function GET(req: Request) {
  try {
    await owner(req);
    return Response.json(await status(), { headers });
  } catch (e) {
    return failure(e);
  }
}
export async function POST(req: Request) {
  try {
    sameOrigin(req);
    await owner(req);
    const input = z
      .union([
        z.object({ action: z.literal("revoke") }).strict(),
        z
          .object({
            action: z.literal("allow"),
            params: z.string().max(8000),
            write: z.boolean(),
          })
          .strict(),
      ])
      .parse(await readJson(req));
    if (input.action === "revoke") {
      await revoke();
      return Response.json({ revoked: true }, { headers });
    }
    return Response.json(
      { url: await consent(new URLSearchParams(input.params), input.write) },
      { headers },
    );
  } catch (e) {
    return failure(e);
  }
}
