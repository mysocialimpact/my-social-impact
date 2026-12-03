import { founder } from "@/lib/auth";
import { founderProfile } from "@/lib/founder-data";
import { query } from "@/lib/db";
import { AppError, failure, sameOrigin, readJson } from "@/lib/security";
import { z } from "zod";
type Context = { params: Promise<{ id: string }> };
export async function GET(req: Request, ctx: Context) {
  try {
    await founder(req);
    const data = await founderProfile((await ctx.params).id);
    if (!data) throw new AppError(404, "Account unavailable.");
    return Response.json(data, {
      headers: { "cache-control": "private,no-store" },
    });
  } catch (e) {
    return failure(e);
  }
}
export async function POST(req: Request, ctx: Context) {
  try {
    sameOrigin(req);
    const actor = await founder(req);
    const { note } = z
      .object({ note: z.string().trim().min(1).max(2000) })
      .strict()
      .parse(await readJson(req));
    const rows = await query(
      "INSERT INTO director.audit(actor_id,action,resource_id,reason) SELECT $1,'founder-note',id,$3 FROM director.users WHERE id=$2 AND coalesce(canonical_owner_id,id)=id AND NOT is_anonymous RETURNING id",
      [actor.id, (await ctx.params).id, note],
    );
    if (!rows.length) throw new AppError(404, "Account unavailable.");
    return Response.json({ ok: true });
  } catch (e) {
    return failure(e);
  }
}
