import { randomUUID } from "node:crypto";
import { query, transaction } from "./db";
import type { Identity } from "./auth";
import { AppError } from "./security";

const identities = (user: Identity) => [
  ...new Set([user.id, ...(user.accessIds ?? [])]),
];

// Issue opaque links only after the visitor actively joins. Each link is
// scoped to one channel, never a credential for a review or an account.
export async function issueGifts(user: Identity, review?: string) {
  if (user.founder || user.founderInUserMode) return null;
  return transaction(async (c) => {
    const ids = identities(user);
    if (review) {
      const { rowCount } = await c.query(
        `select 1 from director.reviews v join director.reports r on r.id=v.report_id
 join director.audit e on e.event_key in ('gbic-entry:'||v.id::text,'gbic-start:'||v.id::text)
 where v.id=$1 and v.status='complete' and (r.owner_id=any($2::text[]) or exists(select 1 from director.review_grants g join director.reviews gv on gv.id=g.review_id where gv.report_id=r.id and g.owner_id=any($2::text[]))) and r.expires_at>now()
 and coalesce(e.metadata->>'region','uk')='uk'`,
        [review, ids],
      );
      if (!rowCount)
        throw new AppError(
          403,
          "Open your own completed UK review to join from your results.",
        );
    }
    // Keep the same elf when a guest opens their saved workspace.
    const {
      rows: [earlier],
    } = await c.query(
      "select actor_id from director.audit where actor_id=any($1::text[]) and action='gbic-gift' order by id limit 1",
      [ids],
    );
    const actor = earlier?.actor_id ?? user.id;
    const gifts = {
      email: randomUUID(),
      copied: randomUUID(),
      linkedin: randomUUID(),
    };
    await c.query(
      `insert into director.audit(actor_id,action,event_key,resource_id,reason,metadata)
 select $1,'gbic-gift','gbic-gift:'||token,token,channel,$3
 from jsonb_each_text($2::jsonb) as gifts(channel,token)`,
      [actor, gifts, { source: review ? "result" : "page" }],
    );
    return gifts;
  });
}

export async function recordGiftShare(user: Identity, gift: string) {
  if (user.founder || user.founderInUserMode) return;
  await query(
    `insert into director.audit(actor_id,action,event_key,resource_id,reason)
 select actor_id,'gbic-given','gbic-given:'||resource_id,resource_id,reason
 from director.audit where event_key='gbic-gift:'||$1 and actor_id=any($2::text[])
 on conflict(event_key) do nothing`,
    [gift, identities(user)],
  );
}

// A random or expired session must not prevent access to a public campaign.
// Only a visible landing can register an open. Ignore the sender's own session.
export async function receivedGift(gift: string, user?: Identity) {
  if (user?.founder || user?.founderInUserMode) return;
  const [issued] = await query(
    "select 1 from director.audit where event_key='gbic-gift:'||$1 and not(actor_id=any($2::text[]))",
    [gift, user ? identities(user) : []],
  );
  return issued ? gift : undefined;
}
