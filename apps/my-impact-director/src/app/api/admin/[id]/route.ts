import { inspectionConsent } from "@/lib/founder-consent";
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
      `WITH permitted AS MATERIALIZED (SELECT v.id,v.result,v.status,r.title,CASE WHEN r.founder_source_consent THEN r.pages END AS pages FROM director.reviews v JOIN director.reports r ON r.id=v.report_id WHERE r.expires_at>now() AND v.id=$1 AND ${inspectionConsent} FOR SHARE OF r),
 logged AS (INSERT INTO director.audit(actor_id,action,resource_id,reason) SELECT $2,'inspect-review',id::text,$3 FROM permitted RETURNING resource_id)
 SELECT result,status,title,pages FROM permitted JOIN logged ON resource_id=id::text`,
      [id, user.id, data.reason],
    );
    if (!r)
      throw new AppError(
        403,
        "The owner has not consented to sharing the detailed review.",
      );
    return Response.json(r, { headers: { "cache-control": "no-store" } });
  } catch (e) {
    return failure(e);
  }
}
