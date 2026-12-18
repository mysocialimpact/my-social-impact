import { releasedBundleSQL } from "@/lib/paid-release";
import { earnedAssessmentOrder } from "@/lib/assessment-entitlement-sql";
import { paidPerspectiveScores } from "@/lib/paid-perspective-scores";
import type { PurchasedReport } from "@/lib/paid-assessments";
import {
  foundingBookingConsent,
  inspectionConsent,
} from "@/lib/founder-consent";
import { z } from "zod";
import { founder } from "@/lib/auth";
import { query } from "@/lib/db";
import { AppError, failure, sameOrigin, readJson } from "@/lib/security";
export async function POST(
  req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  try {
    sameOrigin(req);
    const user = await founder(req),
      id = z.uuid().parse((await ctx.params).id),
      data = z
        .object({ reason: z.string().trim().min(10).max(500) })
        .strict()
        .parse(await readJson(req));
    const [r] = await query(
      `WITH permitted AS MATERIALIZED (SELECT v.id,v.result,v.status,r.title,r.report_context,r.owner_id,r.quality_consent,${foundingBookingConsent} AS booking_consent,r.id AS report_id,CASE WHEN r.founder_source_consent THEN r.pages END AS pages FROM director.reviews v JOIN director.reports r ON r.id=v.report_id WHERE r.expires_at>now() AND v.id=$1 AND (${inspectionConsent} OR EXISTS(SELECT 1 FROM director.users u WHERE u.id=r.owner_id AND coalesce(u.canonical_owner_id,u.id)=$2)) FOR SHARE OF r),
 logged AS (INSERT INTO director.audit(actor_id,action,resource_id,reason) SELECT $2,'inspect-review',id::text,$3 FROM permitted RETURNING resource_id)
 SELECT p.result,p.status,p.title,p.pages,p.report_context,(
 SELECT coalesce(jsonb_agg(to_jsonb(jobs)),'[]') FROM (
 SELECT DISTINCT ON (o.tier,j.framework) CASE WHEN o.tier='human' THEN 'ultimate' ELSE o.tier END AS tier,j.framework,j.result,'ready' AS status
 FROM director.assessment_orders o JOIN director.users buyer ON buyer.id=o.owner_id JOIN director.users owner ON owner.id=p.owner_id
 CROSS JOIN LATERAL (SELECT a.framework,a.result FROM director.paid_perspectives a WHERE a.order_id=o.id AND ${releasedBundleSQL("o.id")} UNION ALL SELECT o.framework,a.result FROM director.paid_assessments a WHERE a.order_id=o.id AND a.review_id=p.id) j
 WHERE o.report_id=p.report_id AND (o.review_id=p.id OR o.bundle) AND o.livemode AND j.result IS NOT NULL AND ${earnedAssessmentOrder}
 AND (
   (coalesce(buyer.canonical_owner_id,buyer.id)=coalesce(owner.canonical_owner_id,owner.id)
    AND (p.quality_consent OR coalesce(owner.canonical_owner_id,owner.id)=$2))
   OR (p.booking_consent AND EXISTS (
     SELECT 1 FROM director.enquiries e JOIN director.reviews booking_review ON booking_review.id=e.review_id
     JOIN director.users guest ON guest.id=e.owner_id
     WHERE e.calendar_founding_place IS NOT NULL AND e.share_review AND booking_review.report_id=p.report_id
     AND coalesce(guest.canonical_owner_id,guest.id)=coalesce(buyer.canonical_owner_id,buyer.id)))
 )
 ORDER BY o.tier,j.framework,o.paid_at DESC)jobs) AS paid
 FROM permitted p JOIN logged ON resource_id=p.id::text`,
      [id, user.id, data.reason],
    );
    if (!r)
      throw new AppError(
        403,
        "The owner has not consented to sharing the detailed review.",
      );
    r.paid = (r.paid as PurchasedReport[]).map((p) => ({
      ...p,
      scores:
        p.framework && p.result
          ? paidPerspectiveScores(p.framework, p.result)
          : null,
    }));
    return Response.json(r, { headers: { "cache-control": "no-store" } });
  } catch (e) {
    return failure(e);
  }
}
