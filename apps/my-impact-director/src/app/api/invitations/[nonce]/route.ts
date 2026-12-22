import { identity } from "@/lib/auth";
import { sameOrigin, failure } from "@/lib/security";
import { claimInvitation } from "@/lib/review-invitations";
export async function POST(
  req: Request,
  ctx: { params: Promise<{ nonce: string }> },
) {
  try {
    sameOrigin(req);
    return Response.json(
      await claimInvitation(await identity(req), (await ctx.params).nonce),
      { headers: { "cache-control": "private,no-store" } },
    );
  } catch (e) {
    return failure(e);
  }
}
