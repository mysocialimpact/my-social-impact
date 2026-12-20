import { z } from "zod";
import { query, type PoolClient } from "../db";
import { completeChallenge } from "../challenge-store";
import { consultationLimit } from "../challenge";
import { qualifyingPurchase } from "../founding-50";
import { bad } from "./store";

export type Entry = {
  cohort: import("../challenge").Group;
  id: string;
  domain: string;
  organisation: string | null;
  place: number | null;
  status: string;
  paid: boolean;
  booking: string | null;
  cost: string | null;
  partial: boolean;
  feedback: { rating: number | null; comment: string }[] | null;
};
export async function campaignEntries() {
  return query<Entry>(`select coalesce(e.metadata->>'group','bcorp') cohort,e.resource_id id,e.metadata->>'domain' domain,r.organisation,v.status,(p.metadata->>'place')::int place,
 (select metadata->>'slot' from director.audit where action='gbic-booking' and resource_id=e.resource_id order by id desc limit 1) booking,
 exists(select 1 from director.assessment_orders o join director.users u on u.id=o.owner_id where o.report_id=(e.metadata->>'report')::uuid and o.paid_at>=e.created_at and ${qualifyingPurchase}) paid,
 costs.cost,costs.partial,
 (select json_agg(json_build_object('rating',f.rating,'comment',f.comment)) from director.feedback f where f.review_id=v.id and f.created_at>=e.created_at) feedback
 from director.audit e left join director.reviews v on v.id=e.resource_id::uuid
 left join director.reports r on r.id=v.report_id
 left join director.audit p on p.action='gbic-place' and p.resource_id=e.resource_id
 left join lateral (select sum(cost_usd) cost,bool_or(incomplete or cost_usd is null) partial from director.report_ai_costs where report_id=(e.metadata->>'report')::uuid) costs on true
 where e.action='gbic-entry' order by e.id desc`);
}
export async function campaignAction(
  c: PoolClient,
  actor: string,
  value: unknown,
) {
  const a = z
    .discriminatedUnion("type", [
      z.object({ type: z.literal("verify"), id: z.uuid() }),
      z.object({
        type: z.literal("booking"),
        id: z.uuid(),
        slot: z.iso.datetime().nullable(),
      }),
      z.object({
        type: z.literal("positive"),
        id: z.uuid(),
        positive: z.boolean(),
      }),
    ])
    .parse(value);
  if (a.type === "positive") {
    const changed = await c.query(
      `update director.bi_records set data=data||jsonb_build_object('positive',$2::text),updated=now(),revision=revision+1 where id=$1 and kind='draft' and data->>'campaign'='gbic' and data?'sent'`,
      [a.id, a.positive ? new Date().toISOString() : ""],
    );
    if (!changed.rowCount) bad("Select a sent campaign invitation");
  } else {
    if (a.type === "verify") await completeChallenge(c, a.id, actor);
    const {
      rows: [p],
    } = await c.query(
      "select metadata from director.audit where action='gbic-place' and resource_id=$1",
      [a.id],
    );
    if (!p)
      bad(
        "Check for a duplicate report or organisation, or an incomplete review.",
      );
    if (
      a.type === "booking" &&
      ((p.metadata.group ?? "bcorp") !== "bcorp" ||
        p.metadata.place > consultationLimit)
    )
      bad("Outside the campaign allocation");
  }
  await c.query(
    "insert into director.audit(actor_id,action,resource_id,metadata) values($1,$2,$3,$4)",
    [actor, "gbic-" + a.type, a.id, a],
  );
  return { ok: true };
}
