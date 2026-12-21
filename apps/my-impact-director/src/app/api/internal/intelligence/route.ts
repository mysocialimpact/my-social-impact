import { snapshotOverview } from "@/lib/bi/overview";
import { failure, secretMatches } from "@/lib/security";
export const maxDuration = 180;
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (
    !secret ||
    !secretMatches(req.headers.get("authorization") || "", "Bearer " + secret)
  )
    return new Response(null, { status: 401 });
  try {
    await snapshotOverview();
    return Response.json({ ok: true });
  } catch (e) {
    return failure(e);
  }
}
