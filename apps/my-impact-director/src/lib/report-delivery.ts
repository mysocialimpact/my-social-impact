import { EDIT_ATTRIBUTION, EDIT_CAVEAT } from "./branding";
import { query } from "./db";
import { emailEnabled } from "./email-save";
import type { Framework } from "./rubric";
export async function sendPendingReports() {
  if (!emailEnabled()) return;
  const rows = await query<{
    id: string;
    review_id: string;
    owner_id: string;
    email: string;
    framework: Framework | null;
    opted_in: boolean;
    entry_platform: string | null;
    commercial_model: string | null;
  }>(
    `WITH picked AS (SELECT id FROM director.report_deliveries WHERE delivered_at IS NULL AND attempts<8 AND next_attempt_at<=now() AND (lease_until IS NULL OR lease_until<now()) ORDER BY next_attempt_at FOR UPDATE SKIP LOCKED LIMIT 3), claimed AS (UPDATE director.report_deliveries d SET lease_until=now()+interval '5 minutes',attempts=attempts+1 FROM picked WHERE d.id=picked.id RETURNING d.*) SELECT c.id,c.email,c.review_id,v.framework,r.entry_platform,r.commercial_model,exists(SELECT 1 FROM director.users u WHERE u.id=c.owner_id AND lower(u.email)=lower(c.email) AND u.marketing_opt_in AND u.email_verified_at IS NOT NULL) AS opted_in FROM claimed c JOIN director.reviews v ON v.id=c.review_id JOIN director.reports r ON r.id=v.report_id WHERE v.status='complete' AND v.framework IS DISTINCT FROM 'document' AND jsonb_typeof(v.result)='object' AND r.expires_at>now()`,
  );
  for (const row of rows) {
    try {
      const sorp = row.entry_platform === "sorp2026";
      const link = sorp
        ? new URL(
            "/charity-impact-reports/workspace/" + row.review_id + "/",
            "https://sorp2026.org",
          ).href
        : new URL("/open/" + row.review_id, process.env.APP_ORIGIN).href;
      const snapshot =
        !sorp &&
        row.commercial_model === "snapshot_v1" &&
        row.framework === "excellence";
      const snapshotOffer =
        snapshot && row.opted_in
          ? "\n\nUltimate AI (£29) includes three complete assessments. The first 50 eligible organisations to buy Ultimate AI for £29 also receive a 30-minute review with Marcus Warry ACA, normally £150. Book when all three assessments are ready."
          : "";
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          "idempotency-key": "mid-report-" + row.id,
        },
        body: JSON.stringify({
          from: process.env.EMAIL_FROM,
          to: [row.email],
          subject: snapshot
            ? "Your free Social Impact Excellence Snapshot is ready"
            : row.framework === "report"
              ? "The Impact Design Review — your review is ready"
              : `Your ${row.framework === "claims" ? "Social Impact Claims Code" : row.framework === "excellence" ? "Social Impact Excellence" : "impact report"} review is ready`,
          text: `${row.framework === "report" ? `THE IMPACT DESIGN REVIEW\nIndicative Creative Assessment\n${EDIT_ATTRIBUTION}\n${EDIT_CAVEAT}\n\n` : ""}${snapshot ? "Your free Snapshot" : "Your digital report"} is ready. Open it in your ${sorp ? "SORP 2026" : "My Impact Director"} account: ${link}\n\n${sorp ? "Your report is private. Sign in with the SORP account you used to submit it." : "You control who can read this assessment. To invite someone else, open the report and select Create sharing link."}${snapshot ? snapshotOffer : row.opted_in && row.framework ? "\n\nLooking for more detail? Explore premium reviews of reporting practice, claims and visual communication. Paid reviews help keep free Social Impact Excellence snapshots accessible. " + link + "?from=email" : ""}`,
        }),
        signal: AbortSignal.timeout(20000),
      });
      if (!response.ok) throw Error("Email transport unavailable");
      const receipt = await response.json();
      await query(
        "UPDATE director.report_deliveries SET delivered_at=now(),receipt=$2,lease_until=NULL WHERE id=$1",
        [row.id, String(receipt.id || "")],
      );
      await query(
        "INSERT INTO director.daily_metrics(event,count) VALUES('full_report_delivered',1) ON CONFLICT(day,event) DO UPDATE SET count=daily_metrics.count+1",
      );
    } catch {
      await query(
        "UPDATE director.report_deliveries SET lease_until=NULL,next_attempt_at=now()+interval '5 minutes' WHERE id=$1",
        [row.id],
      );
    }
  }
}
