import { snapshotOverview } from "@/lib/bi/overview";
import { runGmailDiscovery } from "@/lib/bi/gmail-discovery";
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
    const gmail = await runGmailDiscovery().catch(() => ({ failed: true }));
    await snapshotOverview(gmail);
    console.info(JSON.stringify({ event: "gmail_discovery", ...gmail }));
    return Response.json({ ok: true, gmail });
  } catch (e) {
    return failure(e);
  }
}
