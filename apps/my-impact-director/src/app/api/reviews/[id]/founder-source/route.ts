import { identity } from "@/lib/auth";
import { transaction } from "@/lib/db";
import { AppError, failure, sameOrigin, readJson } from "@/lib/security";
import { z } from "zod";
export async function POST(
  req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  try {
    sameOrigin(req);
    const user = await identity(req);
    if (!user.emailVerified)
      throw new AppError(
        403,
        "Verify your account before changing PDF permission.",
      );
    const { allow } = z
      .object({ allow: z.boolean() })
      .strict()
      .parse(await readJson(req));
    const id = z.uuid().parse((await ctx.params).id);
    await transaction(async (c) => {
      const { rows } = await c.query(
        `UPDATE director.reports r SET founder_source_consent=$3 FROM director.reviews v,director.users u
 WHERE v.id=$1 AND v.report_id=r.id AND u.id=r.owner_id AND coalesce(u.canonical_owner_id,u.id)=$2 AND r.expires_at>now() RETURNING r.id`,
        [id, user.id, allow],
      );
      if (!rows.length)
        throw new AppError(
          403,
          "Only the verified report owner can change PDF permission.",
        );
      await c.query(
        "INSERT INTO director.audit(actor_id,action,resource_id,reason) VALUES($1,'founder-source-permission',$2,$3)",
        [user.id, rows[0].id, allow ? "Granted" : "Revoked"],
      );
    });
    return Response.json({ ok: true });
  } catch (e) {
    return failure(e);
  }
}
