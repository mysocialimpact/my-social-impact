import { releasedBundleSQL } from "./paid-release";
import { z } from "zod";
import { query, transaction, type PoolClient } from "./db";
import { earnedAssessmentOrder } from "./assessment-entitlement-sql";
import { requireAssessmentStripe } from "./assessment-stripe";
import { AppError } from "./security";

const eligible = `o.bundle AND o.tier='human' AND o.meeting_state='confirmed' AND ${earnedAssessmentOrder}`;

export async function enqueueHumanReview(client: PoolClient, orderId: string) {
  await client.query(
    `INSERT INTO director.human_reviews(order_id,report_id,due_at)
    SELECT o.id,o.report_id,o.meeting_at+interval '2 days' FROM director.assessment_orders o
    WHERE o.id=$1 AND ${eligible} ON CONFLICT(order_id) DO NOTHING`,
    [orderId],
  );
}

export const humanReviewChange = z
  .object({
    id: z.uuid(),
    revision: z.number().int().nonnegative(),
    action: z.enum(["start", "save", "deliver"]),
    judgement: z.string().trim().max(6500).default(""),
    actions: z.string().trim().max(3500).default(""),
    minutes: z.number().int().positive().max(10080).nullable().default(null),
    costPence: z
      .number()
      .int()
      .nonnegative()
      .max(10000000)
      .nullable()
      .default(null),
    dueAt: z.iso.datetime().optional(),
    attest: z.boolean().default(false),
  })
  .strict();

const scope = `FROM director.human_reviews h JOIN director.assessment_orders o ON o.id=h.order_id
  JOIN director.reports r ON r.id=h.report_id`;
const activeScope = `r.expires_at>now() AND o.stripe_account=$1 AND o.livemode=$2 AND ${eligible}`;
function merchant() {
  const c = requireAssessmentStripe(true);
  return [c.account, c.live];
}
export async function humanQueue(actor: string, page: number) {
  return query(
    `SELECT h.*,r.title,r.organisation,o.meeting_at,o.paid_pence,o.invoice_balance_pence,
    CASE WHEN h.reviewer_id=$3 THEN (SELECT jsonb_object_agg(p.framework,p.result)
     FROM director.paid_perspectives p WHERE p.order_id=o.id AND ${releasedBundleSQL("o.id")}) END AS ai
    ${scope} WHERE ${activeScope} ORDER BY (h.status='delivered'),h.due_at,h.order_id LIMIT 21 OFFSET $4`,
    [...merchant(), actor, page * 20],
  );
}

export async function updateHumanReview(
  actor: { id: string; name: string },
  change: z.infer<typeof humanReviewChange>,
) {
  const deliver = change.action === "deliver";
  if (
    deliver &&
    (!change.attest ||
      !change.minutes ||
      change.judgement.length < 20 ||
      change.actions.length < 10)
  )
    throw new AppError(
      400,
      "Confirm your own review, enter your time, findings and recommended actions before delivery.",
    );
  await transaction(async (client) => {
    const {
      rows: [task],
    } = await client.query(
      `SELECT h.* ${scope} WHERE ${activeScope} AND h.order_id=$3 FOR UPDATE OF h,o`,
      [...merchant(), change.id],
    );
    if (!task) throw new AppError(404, "This purchased review is unavailable.");
    if (task.revision !== change.revision || task.status === "delivered")
      throw new AppError(
        409,
        "The task changed. Refresh the queue to see its current state.",
      );
    if (
      change.action === "start"
        ? task.status !== "booked"
        : task.status !== "in_review" || task.reviewer_id !== actor.id
    )
      throw new AppError(
        403,
        "Start and take responsibility for this review before editing it.",
      );
    if (deliver) {
      const {
        rows: [ready],
      } = await client.query(
        `SELECT CASE WHEN ${releasedBundleSQL("$1::uuid")} THEN 3 ELSE 0 END AS count`,
        [change.id],
      );
      if (ready.count !== 3)
        throw new AppError(
          409,
          "Wait for all three paid perspectives before delivering your specialist review.",
        );
    }
    await client.query(
      `UPDATE director.human_reviews SET status=$2,reviewer_id=$3,reviewer_name=$4,
      judgement=$5,actions=$6,minutes_spent=$7,actual_cost_pence=$8,due_at=coalesce($9,due_at),
      completed_at=CASE WHEN $2='delivered' THEN now() END,revision=revision+1 WHERE order_id=$1`,
      [
        change.id,
        deliver ? "delivered" : "in_review",
        actor.id,
        actor.name || "Marcus Warry",
        change.judgement,
        change.actions,
        change.minutes,
        change.costPence,
        change.dueAt || null,
      ],
    );
    if (deliver)
      await client.query(
        `INSERT INTO director.audit(actor_id,action,resource_id,event_key,metadata)
      SELECT owner_id,'commercial-fulfilled',review_id::text,'commercial-fulfilled:'||id,jsonb_build_object('order',id,'bundle',true,'target',tier)
      FROM director.assessment_orders WHERE id=$1 AND livemode ON CONFLICT(event_key) DO NOTHING`,
        [change.id],
      );
    await client.query(
      `INSERT INTO director.audit(actor_id,action,resource_id) VALUES($1,$2,$3)`,
      [actor.id, "human-review-" + change.action, change.id],
    );
  });
}

export async function specialistSource(actor: string, id: string) {
  const [found] = await query<{ file_bytes: Buffer }>(
    `WITH permitted AS MATERIALIZED (
    SELECT r.file_bytes,h.order_id ${scope} WHERE ${activeScope} AND h.order_id=$3 AND h.reviewer_id=$4 AND h.status='in_review' FOR SHARE OF h,o,r
  ), logged AS (INSERT INTO director.audit(actor_id,action,resource_id,reason)
    SELECT $4,'human-review-source',order_id::text,'Purchased specialist review' FROM permitted RETURNING resource_id)
  SELECT file_bytes FROM permitted JOIN logged ON resource_id=order_id::text`,
    [...merchant(), id, actor],
  );
  if (!found?.file_bytes)
    throw new AppError(404, "The source is unavailable for this assignment.");
  return found.file_bytes;
}
export async function customerHumanReview(owner: string, review: string) {
  const [task] = await query(
    `SELECT h.status,h.reviewer_name,h.due_at,h.completed_at,
    CASE WHEN h.status='delivered' THEN h.judgement END AS judgement,
    CASE WHEN h.status='delivered' THEN h.actions END AS actions
    ${scope} JOIN director.reviews v ON v.report_id=r.id WHERE ${activeScope}
    AND o.owner_id=$3 AND v.id=$4 ORDER BY o.created_at DESC LIMIT 1`,
    [...merchant(), owner, review],
  );
  return task || null;
}
