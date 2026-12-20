import { FOUNDER_OWNER } from "../founder-policy";
import type { Region } from "../challenge-regions";
import { z } from "zod";
import { query, type PoolClient } from "../db";
import { completeChallenge } from "../challenge-store";
import { campaignPurchase } from "./challenge-purchase";
import { bad } from "./store";

export type Entry = {
  cohort: import("../challenge").Group;
  types: import("../challenge").Group[];
  country: string;
  version: string;
  contribute: boolean;
  declared: string;
  id: string;
  domain: string;
  organisation: string | null;
  place: number | null;
  status: string;
  paid: boolean;
  founding_place: number | null;
  booked: boolean;
  cost: string | null;
  partial: boolean;
  feedback: { rating: number | null; comment: string }[] | null;
};
export async function campaignEntries(region: Region = "uk") {
  return query<Entry>(
    `select coalesce(e.metadata->>'group','bcorp') cohort,coalesce(e.metadata->'types',jsonb_build_array(e.metadata->>'group')) types,e.metadata->>'country' country,e.metadata->>'version' version,e.metadata->>'organisation' declared,(e.metadata->>'contribute')::boolean contribute,e.resource_id id,e.metadata->>'domain' domain,r.organisation,v.status,(p.metadata->>'place')::int place,
 purchase.paid,purchase.founding_place,purchase.booked,
 costs.cost,costs.partial,
 (select json_agg(json_build_object('rating',f.rating,'comment',f.comment)) from director.feedback f where f.review_id=v.id and f.created_at>=e.created_at) feedback
 from director.audit e left join director.reviews v on v.id=(case when e.action='gbic-entry' then e.resource_id::uuid end)
 left join director.reports r on r.id=v.report_id
 ${campaignPurchase}
 left join director.audit p on p.action='gbic-place' and p.resource_id=e.resource_id
 left join lateral (select sum(cost_usd) cost,bool_or(incomplete or cost_usd is null) partial from director.report_ai_costs where report_id=(e.metadata->>'report')::uuid) costs on true
 where e.action='gbic-entry' and coalesce(e.metadata->>'region','uk')=$1 order by e.id desc`,
    [region],
  );
}
export async function campaignAction(
  c: PoolClient,
  actor: string,
  value: unknown,
) {
  const a = z
    .discriminatedUnion("type", [
      z.object({
        type: z.literal("spend"),
        id: z.uuid(),
        region: z.enum(["uk", "africa"]),
        pence: z.number().int().min(1).max(100000000),
        note: z.string().trim().min(2).max(180),
      }),
      z.object({ type: z.literal("verify"), id: z.uuid() }),
      z.object({
        type: z.literal("positive"),
        id: z.uuid(),
        positive: z.boolean(),
      }),
    ])
    .parse(value);
  if (a.type === "spend") {
    await c.query(
      "insert into director.audit(actor_id,action,event_key,metadata) values($1,'gbic-spend',$2,$3) on conflict(event_key) do nothing",
      [actor, "gbic-spend:" + a.id, a],
    );
    return { ok: true };
  }
  if (a.type === "positive") {
    const changed = await c.query(
      `update director.bi_records set data=data||jsonb_build_object('positive',$2::text),updated=now(),revision=revision+1 where id=$1 and kind='draft' and data->>'campaign' in ('gbic','gaic') and data?'sent'`,
      [a.id, a.positive ? new Date().toISOString() : ""],
    );
    if (!changed.rowCount) bad("Select a sent campaign invitation");
  } else {
    await completeChallenge(c, a.id, actor);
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
  }
  await c.query(
    "insert into director.audit(actor_id,action,resource_id,metadata) values($1,$2,$3,$4)",
    [actor, "gbic-" + a.type, a.id, a],
  );
  return { ok: true };
}

// Called inside the same locked transaction as the final recipient, suppression,
// policy and message checks. Approval alone never triggers delivery.
export async function requirePilotApproval(c: PoolClient) {
  const {
    rows: [pilot],
  } = await c.query(
    `select count(*)::int n,count(distinct org)::int organisations,
 count(*) filter(where data->>'approvedBy'=$1 and data?'approved' and data->>'stage'<>'Draft prepared')::int approved
 from director.bi_records where kind='draft' and data->>'campaign'='gbic'`,
    [FOUNDER_OWNER],
  );
  if (pilot.n !== 10 || pilot.organisations !== 10 || pilot.approved !== 10)
    bad("Marcus must approve all ten UK invitations before sending any.");
}
