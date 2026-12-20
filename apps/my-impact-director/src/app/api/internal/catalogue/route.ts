import { weekly } from "@/lib/bi/weekly";
import { failure, rateLimit, secretMatches } from "@/lib/security";
export const maxDuration = 180;
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (
    !secret ||
    !secretMatches(req.headers.get("authorization") || "", "Bearer " + secret)
  )
    return new Response(null, { status: 401 });
  try {
    await rateLimit("bi-weekly", 2, 86400);
    return Response.json(await weekly());
  } catch (e) {
    return failure(e);
  }
}
