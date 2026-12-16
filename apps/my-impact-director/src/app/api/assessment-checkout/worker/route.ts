import { syncMeetingBooks } from "@/lib/meeting-books";
import { reconcileSharedPayments } from "@/lib/assessment-orders";
import { processAssessmentQueue } from "@/lib/paid-assessments";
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
  const [reconciled, processed, books] = await Promise.all([
    reconcileSharedPayments(),
    processAssessmentQueue(),
    syncMeetingBooks(),
  ]);
  return Response.json({ reconciled, processed, books });
}
