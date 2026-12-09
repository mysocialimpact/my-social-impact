import { z } from "zod";
import { founder } from "@/lib/auth";
import { AppError, failure, sameOrigin, readJson } from "@/lib/security";
import { transaction } from "@/lib/db";
import { relationshipStatuses } from "@/lib/engagement-options";
const date = z.union([z.iso.date(), z.literal("")]);
export async function POST(
  req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  try {
    sameOrigin(req);
    await founder(req);
    const { id } = await ctx.params;
    const v = z
      .object({
        status: z.enum(relationshipStatuses),
        source: z.enum(["", "organic", "outreach", "existing", "test"]),
        last_contact: date,
        next_followup: date,
        note: z.string().trim().max(2000),
        revision: z.number().int().nonnegative(),
      })
      .strict()
      .parse(await readJson(req, 12000));
    await transaction(async (c) => {
      const { rowCount } = await c.query(
        "SELECT 1 FROM director.users WHERE id=$1 AND retired_at IS NULL AND coalesce(canonical_owner_id,id)=id FOR UPDATE",
        [id],
      );
      if (!rowCount) throw new AppError(404, "Account unavailable.");
      const {
        rows: [old],
      } = await c.query(
        "SELECT revision FROM director.founder_followups WHERE owner_id=$1",
        [id],
      );
      if ((old?.revision ?? 0) !== v.revision)
        throw new AppError(
          409,
          "This relationship was updated elsewhere. Reload to review the latest details.",
        );
      await c.query(
        `INSERT INTO director.founder_followups(owner_id,status,source,note,last_contact,next_followup) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(owner_id) DO UPDATE SET status=excluded.status,source=excluded.source,note=excluded.note,last_contact=excluded.last_contact,next_followup=excluded.next_followup,revision=founder_followups.revision+1,updated_at=now()`,
        [
          id,
          v.status,
          v.source || null,
          v.note,
          v.last_contact || null,
          v.next_followup || null,
        ],
      );
    });
    return Response.json(
      { revision: v.revision + 1 },
      { headers: { "cache-control": "private,no-store" } },
    );
  } catch (e) {
    return failure(e);
  }
}
