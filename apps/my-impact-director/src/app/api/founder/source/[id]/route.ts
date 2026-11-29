import { founder } from "@/lib/auth";
import { query } from "@/lib/db";
import { AppError, failure } from "@/lib/security";
import { pdfResponse } from "@/lib/pdf-response";
import { z } from "zod";
export async function GET(
  req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  try {
    const actor = await founder(req),
      id = z.uuid().parse((await ctx.params).id);
    const [row] = await query<{ file_bytes: Buffer }>(
      `WITH permitted AS MATERIALIZED (
 SELECT id,file_bytes FROM director.reports WHERE id=$1 AND founder_source_consent AND expires_at>now() FOR SHARE
 ), logged AS (INSERT INTO director.audit(actor_id,action,resource_id,reason)
 SELECT $2,'inspect-source',id::text,'Opened original PDF in client profile' FROM permitted RETURNING resource_id)
 SELECT file_bytes FROM permitted JOIN logged ON resource_id=id::text`,
      [id, actor.id],
    );
    if (!row)
      throw new AppError(403, "Owner permission is required for this PDF.");
    return pdfResponse(row.file_bytes);
  } catch (e) {
    return failure(e);
  }
}
