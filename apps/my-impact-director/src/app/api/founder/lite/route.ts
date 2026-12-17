import { randomUUID } from "node:crypto";
import { z } from "zod";
import { founder } from "@/lib/auth";
import { query, transaction } from "@/lib/db";
import { sameOrigin, readJson, failure, AppError } from "@/lib/security";
import { model } from "@/sie/lite/pinky";
import {
  version,
  consent,
  type Interview,
  type Question,
} from "@/sie/lite/model";
import { aiAvailable } from "@/lib/ai";
const json = (value: unknown) =>
  Response.json(value, { headers: { "Cache-Control": "private, no-store" } });
async function metrics() {
  const [totals, pillars, events, shared, usage] = await Promise.all([
    query<Record<string, number>>(`select
 (select count(*) from mid_excellence.account_assessment_drafts where answered_count>0) + (select count(*) from mid_excellence.assessments where status='completed') "Snapshot starts incl. completed",
 (select count(*) from mid_excellence.assessments where status='completed') "Snapshots completed",
 (select count(*) from director.enquiries where message like '[Diagnostic Lite] Light-touch review request.%') "Light-touch requests",
 count(*) "Interviews started",count(completed_at) "Completed",
 count(*) filter(where paused) "Paused",count(*) filter(where not paused and completed_at is null and updated_at<now()-interval '30 minutes') "Idle over 30 min",
 count(*) filter(where access_id is null) "Free interviews",count(*) filter(where access_id is not null) "Agreement interviews",
 count(distinct organisation_id) filter(where access_id is not null and exists(select 1 from mid_excellence.lite_interviews f where f.organisation_id=i.organisation_id and f.access_id is null and f.started_at<i.started_at)) "Free to paid use · accounts",
 round(avg(active_seconds) filter(where completed_at is not null)) "Mean active seconds, estimated"
 from mid_excellence.lite_interviews i`),
    query<{ pillar: string; started: number; finished: number }>(
      `select b.pillar,count(a.user_id) started,count(*) filter(where answered=25) finished from mid_excellence.lite_bank b left join mid_excellence.lite_answers a using(pillar,version) where version=$1 group by b.pillar`,
      [version],
    ),
    query<{ event: string; n: number }>(
      "select event,count(*) n from mid_excellence.lite_events group by event",
    ),
    query<{ id: string; name: string; pillar: string }>(
      `select i.id,o.name,i.pillar from mid_excellence.lite_interviews i join mid_excellence.organisations o on o.id=i.organisation_id and o.deleted_at is null where shared_at is not null order by shared_at desc`,
    ),
    query<{ model: string; calls: number; ms: number; cost: number }>(
      `select model,count(*) calls,round(avg(latency_ms)) ms,round(sum(cost_usd),5) cost from mid_excellence.lite_events where model is not null group by model`,
    ),
  ]);
  return {
    totals: totals[0],
    pillars,
    events,
    shared,
    usage,
    model,
    configured: aiAvailable(),
    version,
    consent,
  };
}
export type Metrics = Awaited<ReturnType<typeof metrics>>;
export async function GET(req: Request) {
  try {
    await founder(req);
    return json(await metrics());
  } catch (e) {
    return failure(e);
  }
}
const input = z.discriminatedUnion("action", [
  z.object({ action: z.literal("read"), id: z.uuid() }),
  z.object({
    action: z.literal("search"),
    name: z.string().trim().min(3).max(180),
  }),
  z.object({
    action: z.literal("confirm"),
    org: z.string(),
    plan: z.enum(["Supported", "Director", "Bespoke"]),
    ref: z.string().trim().min(3).max(120),
    expires: z.iso.date(),
  }),
  z.object({ action: z.literal("revoke"), org: z.string() }),
]);
export async function POST(req: Request) {
  try {
    sameOrigin(req);
    const actor = await founder(req),
      c = input.parse(await readJson(req));
    if (c.action === "search")
      return json(
        await query(
          `select o.id,o.name,o.slug,(select plan||' to '||expires_at::date from mid_excellence.lite_access where organisation_id=o.id and revoked_at is null and expires_at>now() order by expires_at desc limit 1) active from mid_excellence.organisations o where o.deleted_at is null and (lower(name)=lower($1) or o.slug=$1 or o.id=$1) limit 10`,
          [c.name],
        ),
      );
    if (c.action === "read") {
      const [info] = await query<
        Pick<Interview, "turns" | "summary" | "basis" | "pillar"> & {
          questions: Question[];
        }
      >(
        `select turns,summary,basis,i.pillar,b.questions from mid_excellence.lite_interviews i join mid_excellence.organisations o on o.id=i.organisation_id and o.deleted_at is null join mid_excellence.lite_bank b using(pillar,version) where i.id=$1 and shared_at is not null and completed_at is not null`,
        [c.id],
      );
      if (!info) throw new AppError(404, "Sharing is no longer available.");
      return json(info);
    }
    await transaction(async (db) => {
      if (
        !(
          await db.query(
            "select id from mid_excellence.organisations where id=$1 and deleted_at is null for update",
            [c.org],
          )
        ).rowCount
      )
        throw new AppError(404, "Account unavailable.");
      if (c.action === "revoke")
        await db.query(
          "update mid_excellence.lite_access set revoked_at=now() where organisation_id=$1 and revoked_at is null",
          [c.org],
        );
      else {
        if (Date.parse(c.expires) <= Date.now())
          throw new AppError(400, "Select a future end date.");
        if (
          (
            await db.query(
              "select 1 from mid_excellence.lite_access where organisation_id=$1 and revoked_at is null and expires_at>now()",
              [c.org],
            )
          ).rowCount
        )
          throw new AppError(409, "An agreement is already active.");
        await db.query(
          "insert into mid_excellence.lite_access(id,organisation_id,plan,agreement_ref,confirmed_by,expires_at) values($1,$2,$3,$4,$5,$6)",
          [
            randomUUID(),
            c.org,
            c.plan,
            c.ref,
            actor.id,
            c.expires + "T00:00:00Z",
          ],
        );
      }
      await db.query(
        "insert into mid_excellence.lite_events(id,organisation_id,event) values($1,$2,$3)",
        [randomUUID(), c.org, "agreement_" + c.action],
      );
    });
    return json({ ok: true });
  } catch (e) {
    return failure(e);
  }
}
