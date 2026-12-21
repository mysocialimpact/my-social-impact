import { runReportResearch } from "@/lib/bi/report-research";
import { failure, secretMatches } from "@/lib/security";

export const maxDuration = 90;
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (
    !secret ||
    !secretMatches(req.headers.get("authorization") || "", "Bearer " + secret)
  )
    return new Response(null, { status: 401 });
  try {
    return Response.json(await runReportResearch());
  } catch (error) {
    return failure(error);
  }
}
