import { z } from "zod";
import { founder } from "@/lib/auth";
import { failure, readJson, sameOrigin } from "@/lib/security";
import { manageInvitations } from "@/lib/review-invitations";
async function handle(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    if (req.method !== "GET") sameOrigin(req);
    const user = await founder(req),
      { id } = await ctx.params;
    let email, nonce;
    if (req.method === "POST")
      ({ email } = z
        .object({ email: z.email().max(254), permission: z.literal(true) })
        .strict()
        .parse(await readJson(req, 1024)));
    if (req.method === "DELETE")
      ({ nonce } = z
        .object({ nonce: z.uuid() })
        .strict()
        .parse(await readJson(req, 512)));
    return Response.json(
      { invitations: await manageInvitations(user, id, email, nonce) },
      { headers: { "cache-control": "private,no-store" } },
    );
  } catch (e) {
    return failure(e);
  }
}
export { handle as GET, handle as POST, handle as DELETE };
