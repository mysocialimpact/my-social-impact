import { processPaidAssessment } from "@/lib/paid-assessments";
import { secretMatches } from "@/lib/security";
export const maxDuration = 240;
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  if (
    !process.env.CRON_SECRET ||
    !secretMatches(
      req.headers.get("authorization") || "",
      "Bearer " + process.env.CRON_SECRET,
    )
  )
    return Response.json({ error: "Unauthorised" }, { status: 401 });
  return Response.json({ processed: await processPaidAssessment() });
}
