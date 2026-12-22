import type { Identity } from "./auth";
import { AppError, rateLimit } from "./security";
import { transaction } from "./db";
import { consentVersion } from "./impact-definitions";

export async function saveResearchPermission(
  user: Identity,
  input: { report: string; decision: "withdraw" | "grant"; previous: string },
) {
  if (!user.emailVerified || user.anonymous)
    throw new AppError(
      403,
      "Verify your account to manage research permission.",
    );
  await rateLimit("impact-consent:" + user.id, 60, 600);
  await transaction(async (c) => {
    const { rows } = await c.query(
      `SELECT r.id FROM director.reports r JOIN director.users u ON u.id=r.owner_id
   WHERE r.id=$1 AND coalesce(u.canonical_owner_id,u.id)=$2 FOR UPDATE OF r`,
      [input.report, user.id],
    );
    if (!rows.length) throw new AppError(404, "Report unavailable.");
    const {
      rows: [last],
    } = await c.query(
      "SELECT id FROM director.impact_permissions WHERE report_id=$1 AND scope='aggregate-research-and-benchmarking' ORDER BY id DESC LIMIT 1",
      [input.report],
    );
    if (String(last?.id || 0) !== input.previous)
      throw new AppError(
        409,
        "This permission changed. Reload to review its current status.",
      );
    await c.query(
      "INSERT INTO director.impact_permissions(report_id,actor_id,version,granted) VALUES($1,$2,$3,$4)",
      [input.report, user.id, consentVersion, input.decision === "grant"],
    );
  });
}
