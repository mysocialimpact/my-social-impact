import { z } from "zod";
import { query, transaction } from "./db";
import { AppError } from "./security";
import { shedMerchant } from "./shed-service";

export const promotionUsage = `(o.state='open' OR (o.state='paid' AND o.paid_pence>o.refunded_pence AND o.meeting_state IS DISTINCT FROM 'refunded') OR (o.state='creating' AND o.expires_at>now()))`;
export const bookingCode =
  "coalesce(o.consultation_promo_code,o.meeting_promo_code,o.promo_code)";
export const consultationInput = z
  .object({
    code: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9_-]{3,32}$/),
    discount: z.number().int().min(1).max(9900),
    limit: z.number().int().min(1).max(100000).nullable(),
    eligibility: z.enum(["any", "first_human_purchase"]),
    active: z.boolean(),
    starts: z.iso.datetime({ offset: true }),
    ends: z.iso.datetime({ offset: true }).nullable(),
    create: z.boolean(),
    audience: z.string().trim().min(1).max(80).nullable(),
  })
  .strict();
export type ConsultationCode = {
  code: string;
  audience: string | null;
  discount_pence: number;
  max_redemptions: number | null;
  eligibility: "any" | "first_human_purchase";
  active: boolean;
  starts_at: Date;
  ends_at: Date | null;
  redeemed: number;
  reserved: number;
};
export async function consultationCodes(code: string | null = null) {
  return query<ConsultationCode>(
    `SELECT p.*,count(o.id) FILTER(WHERE o.state='paid')::int redeemed,
    count(o.id) FILTER(WHERE o.state<>'paid')::int reserved
    FROM director.consultation_promotions p LEFT JOIN director.assessment_orders o
    ON ${bookingCode}=p.code AND o.stripe_account=$1 AND o.livemode AND ${promotionUsage}
    WHERE ($2::text IS NULL OR p.code=$2) GROUP BY p.code ORDER BY p.code`,
    [shedMerchant, code],
  );
}
export async function publishedOffers() {
  const codes = await consultationCodes().catch(() => {
    console.error("Published consultation offers could not be loaded.");
    return [];
  });
  const open = codes.filter(
    (p) =>
      p.active &&
      p.starts_at.getTime() <= Date.now() &&
      (!p.ends_at || p.ends_at.getTime() > Date.now() + 31 * 60000) &&
      (p.max_redemptions === null ||
        p.redeemed + p.reserved < p.max_redemptions),
  );
  const p = open.find((p) => p.code === "FOUNDING50");
  return {
    founding: p
      ? {
          code: p.code,
          discountPence: p.discount_pence,
          places: p.max_redemptions,
        }
      : null,
    community: open
      .filter((p): p is ConsultationCode & { audience: string } =>
        Boolean(p.audience),
      )
      .map((p) => ({
        code: p.code,
        audience: p.audience,
        discount: p.discount_pence,
      })),
  };
}
export async function saveConsultationCode(
  actor: string,
  data: z.infer<typeof consultationInput>,
) {
  if (data.ends && Date.parse(data.ends) <= Date.parse(data.starts))
    throw new AppError(400, "Choose an end date after the start.");
  await transaction(async (db) => {
    await db.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))", [
      "assessment-promotion:" + data.code,
    ]);
    const existing = await db.query(
      "SELECT code FROM director.consultation_promotions WHERE code=$1",
      [data.code],
    );
    if (data.create && existing.rowCount)
      throw new AppError(
        409,
        "This code already exists. Open it to edit its terms.",
      );
    if (!data.create && !existing.rowCount)
      throw new AppError(404, "This code no longer exists.");
    const {
      rows: [{ used }],
    } = await db.query<{ used: number }>(
      `SELECT count(*)::int used FROM director.assessment_orders o
      WHERE o.livemode AND o.stripe_account=$1 AND ${bookingCode}=$2 AND ${promotionUsage}`,
      [shedMerchant, data.code],
    );
    if (data.limit !== null && data.limit < used)
      throw new AppError(
        409,
        "The limit must cover all paid and reserved bookings.",
      );
    await db.query(
      `INSERT INTO director.consultation_promotions(code,discount_pence,max_redemptions,eligibility,active,starts_at,ends_at,audience)
      VALUES($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT(code) DO UPDATE SET discount_pence=excluded.discount_pence,
      max_redemptions=excluded.max_redemptions,eligibility=excluded.eligibility,active=excluded.active,
      starts_at=excluded.starts_at,ends_at=excluded.ends_at,audience=excluded.audience`,
      [
        data.code,
        data.discount,
        data.limit,
        data.eligibility,
        data.active,
        data.starts,
        data.ends,
        data.audience,
      ],
    );
    await db.query(
      "INSERT INTO director.audit(actor_id,action,resource_id) VALUES($1,'consultation-promotion:update',$2)",
      [actor, data.code],
    );
  });
}
