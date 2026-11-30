import { identity } from "@/lib/auth";
import { query } from "@/lib/db";
import { failure } from "@/lib/security";
export async function GET(req: Request) {
  try {
    const user = await identity(req);
    const reports = await query<{
      id: string;
      title: string;
      framework: string;
    }>(
      `SELECT v.id,r.title,v.framework FROM director.reviews v JOIN director.reports r ON r.id=v.report_id
      WHERE v.status='complete' AND v.framework IN ('claims','excellence','report') AND r.expires_at>now()
      AND (r.owner_id=ANY($1::text[]) OR EXISTS(SELECT 1 FROM director.review_grants g JOIN director.reviews x ON x.id=g.review_id WHERE x.report_id=r.id AND g.owner_id=ANY($1::text[])))
      ORDER BY v.updated_at DESC`,
      [user.accessIds || [user.id]],
    );
    const appointments = await query(
      `SELECT id,review_id,meeting_at,meeting_state,meet_url,invoice_balance_pence,state,stripe_session_id IS NOT NULL AS has_checkout,refunded_pence FROM director.assessment_orders WHERE owner_id=$1 AND meeting_at IS NOT NULL AND livemode=$2 AND (state='paid' OR (state IN ('creating','open') AND expires_at>now())) ORDER BY meeting_at DESC LIMIT 12`,
      [user.id, process.env.VERCEL_ENV === "production"],
    );
    return Response.json(
      { reports, appointments },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (e) {
    return failure(e);
  }
}
