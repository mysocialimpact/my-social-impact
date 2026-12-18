import { z } from "zod";
import { founder } from "@/lib/auth";
import { query } from "@/lib/db";
import { AppError, failure } from "@/lib/security";
import { earnedAssessmentOrder } from "@/lib/assessment-entitlement-sql";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ run: string; page: string }> },
) {
  try {
    const actor = await founder(req),
      { run, page } = z
        .object({
          run: z.uuid(),
          page: z.coerce.number().int().positive().max(1000),
        })
        .parse(await params);
    const [result] = await query<{ jpeg: Buffer }>(
      `WITH permitted AS MATERIALIZED (
        SELECT renders.jpeg FROM director.assessment_orders o
        JOIN director.paid_perspectives p ON p.order_id=o.id AND p.framework='report'
        JOIN director.reports r ON r.id=o.report_id JOIN director.users owner ON owner.id=r.owner_id
        JOIN director.users buyer ON buyer.id=o.owner_id
        JOIN director.paid_page_renders renders ON renders.report_id=r.id
          AND renders.render_version='pdfjs-1600-jpeg85-v1' AND renders.page=$2
        WHERE o.id=$1 AND r.expires_at>now() AND ${earnedAssessmentOrder}
          AND ((coalesce(owner.canonical_owner_id,owner.id)=$3 AND coalesce(buyer.canonical_owner_id,buyer.id)=$3)
            OR (r.founder_source_consent AND r.quality_consent AND coalesce(owner.canonical_owner_id,owner.id)=coalesce(buyer.canonical_owner_id,buyer.id)))
          AND (p.visual_evidence @> jsonb_build_array(jsonb_build_object('page',$2::int))
            OR (p.result#>'{designAudit,inspectedPages}') @> jsonb_build_array($2::int))
        FOR SHARE OF r
      ), log AS (
        INSERT INTO director.audit(actor_id,action,resource_id,reason,metadata)
        SELECT $3,'inspect-assessment-image',$1::text,'Opened saved Design Review page',jsonb_build_object('page',$2::int)
        FROM permitted RETURNING 1
      )
      SELECT jpeg FROM permitted CROSS JOIN log`,
      [run, page, actor.id],
    );
    if (!result)
      throw new AppError(
        404,
        "This saved page image is unavailable with current permissions.",
      );
    return new Response(new Uint8Array(result.jpeg), {
      headers: {
        "content-type": "image/jpeg",
        "cache-control": "private, no-store",
        "x-content-type-options": "nosniff",
      },
    });
  } catch (error) {
    return failure(error);
  }
}
