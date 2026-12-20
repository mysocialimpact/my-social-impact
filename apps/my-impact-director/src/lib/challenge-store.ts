import type { Group } from "./challenge";
import { festiveChallenge } from "./challenge-season";
import { z } from "zod";
import { query, transaction, type PoolClient } from "./db";
import {
  batchSize,
  consultationLimit,
  percentages,
  type Benchmark,
  type Membership,
} from "./challenge";
import { AppError } from "./security";

export const challengeConsent = z
  .object({
    visit: z.uuid().optional(),
    domain: z
      .string()
      .trim()
      .toLowerCase()
      .transform((v) =>
        v
          .replace(/^https?:\/\//, "")
          .replace(/^www\./, "")
          .replace(/\/$/, ""),
      )
      .pipe(z.string().max(253))
      .pipe(
        z
          .string()
          .regex(/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/),
      ),
  })
  .and(
    z.union([
      z.object({
        ukBCorp: z.literal(true),
        group: z.literal("bcorp").default("bcorp"),
      }),
      z.object({
        group: z.enum(["enterprise", "charity"]),
        contribute: z.literal(true),
      }),
    ]),
  );

// The existing audit event key makes retries idempotent. Authorisation for
// registration comes from finishUpload, never a client-supplied review ID.
export async function registerChallenge(
  id: string,
  actor: string,
  domain: string,
  group: Group = "bcorp",
  visit?: string,
) {
  await transaction(async (c) => {
    const {
      rows: [row],
    } = await c.query(
      `select r.id,r.owner_id,v.status from director.reviews v join director.reports r on r.id=v.report_id
 where v.id=$1 and v.framework='excellence' and r.commercial_model='snapshot_v1' and r.free_perspective='excellence'
 and r.origin not in ('test','founder') and v.origin not in ('test','founder') for update of v`,
      [id],
    );
    if (!row)
      throw new AppError(
        400,
        "Please use a new report and a participant account to join the challenge.",
      );
    if (row.owner_id !== actor)
      throw new AppError(
        403,
        "Only the original uploader can enter this report.",
      );
    await c.query(
      `insert into director.audit(actor_id,action,event_key,resource_id,metadata)
 values($1,'gbic-entry','gbic-entry:'||$2,$2,$3) on conflict(event_key) do nothing`,
      [actor, id, { domain, group, report: row.id, visit }],
    );
    if (row.status === "complete") await completeChallenge(c, id);
  });
}

// Called inside the Snapshot transaction, also for a reopened completed PDF.
// Do not retain individual scores in the campaign ledger. Publish a cumulative
// total only when a whole new batch is available, even if reports later expire.
export async function completeChallenge(
  c: PoolClient,
  id: string,
  verifiedBy?: string,
) {
  const registered = await c.query(
    "select 1 from director.audit where event_key='gbic-entry:'||$1",
    [id],
  );
  if (!registered.rowCount) return;
  const {
    rows: [entry],
  } = await c.query(
    `select coalesce(e.metadata->>'group','bcorp') cohort,e.metadata->>'domain' domain,e.actor_id,r.sha256,v.result->'scores'->'excellence' score,
 o.id org,o.data->>'identity' identity, r.organisation
 from director.audit e join director.reviews v on v.id=$1::text::uuid join director.reports r on r.id=v.report_id
 left join director.bi_records o on o.kind='organisation' and o.data->>'domain'=e.metadata->>'domain'
 and o.data->>'country'='United Kingdom' and o.data->>'certification'='Certified'
 where e.event_key='gbic-entry:'||$1::text and v.status='complete' and v.framework='excellence'`,
    [id],
  );
  if (!entry?.score) return;
  await c.query(
    `insert into director.audit(actor_id,action,event_key,resource_id) values('gbic','gbic-ready','gbic-ready:'||$1,$1) on conflict(event_key) do nothing`,
    [id],
  );
  const name = entry.organisation
    ?.toLowerCase()
    .replace(/\b(limited|ltd|plc|cic)\b/g, "")
    .replace(/[^\p{L}\p{N}]/gu, "");
  const group: Group = entry.cohort;
  if (
    !verifiedBy &&
    (group !== "bcorp" || !entry.org || !name || name !== entry.identity)
  )
    return;
  await c.query("select pg_advisory_xact_lock(72630127)");
  const {
    rows: [dupe],
  } = await c.query(
    `select 1 from director.audit where action='gbic-place' and (metadata->>'domain'=$1 or metadata->>'pdf'=$2 or resource_id=$3 or metadata->>'org'=$4)`,
    [entry.domain, entry.sha256, id, entry.org],
  );
  if (dupe) return;
  const {
    rows: [{ place }],
  } = await c.query(
    "select count(*)::int+1 place from director.audit where action='gbic-place' and coalesce(metadata->>'group','bcorp')=$1",
    [group],
  );
  await c.query(
    `insert into director.audit(actor_id,action,event_key,resource_id,metadata) values($1,'gbic-place','gbic-place:'||$2,$3,$4)`,
    [
      verifiedBy || entry.actor_id,
      entry.domain,
      id,
      {
        place,
        group,
        domain: entry.domain,
        pdf: entry.sha256,
        org: entry.org,
        verified: !!verifiedBy,
      },
    ],
  );
  const {
    rows: [last],
  } = await c.query(
    "select metadata from director.audit where action='gbic-batch' and coalesce(metadata->>'group','bcorp')=$1 order by id desc limit 1",
    [group],
  );
  const { rows } = await c.query(
    `select a.id,v.result->'scores'->'excellence' score from director.audit a join director.reviews v on v.id=(case when a.action='gbic-place' then a.resource_id::uuid end)
 where a.action='gbic-place' and a.id>$1 and coalesce(a.metadata->>'group','bcorp')=$2 order by a.id`,
    [last?.metadata.through || 0, group],
  );
  const valid = rows
    .map((r) => ({ id: r.id, values: percentages(r.score) }))
    .filter((r) => r.values)
    .slice(0, batchSize);
  if (valid.length !== batchSize) return;
  const sums = valid[0].values!.map((_, i) =>
    valid.reduce((n, r) => n + r.values![i], last?.metadata.sums[i] ?? 0),
  );
  const sample = (last?.metadata.sample || 0) + batchSize;
  await c.query(
    `insert into director.audit(actor_id,action,event_key,metadata) values('gbic','gbic-batch','gbic-batch:'||$1,$2)`,
    [group + ":" + sample, { group, sample, sums, through: valid.at(-1)!.id }],
  );
}
export async function benchmark(group: Group = "bcorp"): Promise<Benchmark> {
  const [row] = await query<{
    count: number;
    batch: { sample: number; sums: number[] } | null;
  }>(
    `select count(*)::int count,
 (select metadata from director.audit where action='gbic-batch' and coalesce(metadata->>'group','bcorp')=$1 order by id desc limit 1) batch from director.audit where action='gbic-place' and coalesce(metadata->>'group','bcorp')=$1`,
    [group],
  );
  const { count, batch } = row;
  return {
    count,
    remaining: group === "bcorp" ? Math.max(0, consultationLimit - count) : 0,
    sample: batch?.sample ?? 0,
    averages: batch
      ? batch.sums.map((n) => Math.round(n / batch.sample))
      : null,
  };
}
export async function membership(id: string): Promise<Membership | undefined> {
  const [row] = await query<{
    group: Group;
    place: number | null;
    duplicate: boolean;
  }>(
    `select coalesce(e.metadata->>'group','bcorp') as "group",(p.metadata->>'place')::int place, d.id is not null and p.id is null as duplicate from director.audit e
 left join director.audit p on p.resource_id=e.resource_id and p.action='gbic-place'
 left join director.audit d on d.event_key='gbic-place:'||(e.metadata->>'domain')
 where e.event_key='gbic-entry:'||$1`,
    [id],
  );
  if (row)
    return {
      ...row,
      festive: festiveChallenge(),
      benchmark: await benchmark(row.group),
    };
}
