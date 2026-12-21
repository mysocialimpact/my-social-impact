import { failure, secretMatches } from "@/lib/security";
import { runEnrichment } from "@/lib/bi/enrichment";

export const maxDuration = 90;
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (
    !secret ||
    !secretMatches(req.headers.get("authorization") || "", "Bearer " + secret)
  )
    return new Response(null, { status: 401 });
  try {
    const result = await runEnrichment();
    console.info(
      JSON.stringify({
        event: "contact_research",
        claimed: result.claimed,
        outcomes: result.saved.map(({ status, pages, writes }) => ({
          status,
          pages,
          writes,
        })),
        audit: result.saved.filter(({ audited }) => audited),
        retry: result.retry,
      }),
    );
    return Response.json({
      claimed: result.claimed,
      processed: result.saved.length,
      retry: result.retry,
    });
  } catch (error) {
    return failure(error);
  }
}
