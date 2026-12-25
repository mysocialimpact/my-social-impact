import { ukChallenge } from "@/lib/uk-challenge";
import { regionOf } from "@/lib/challenge-regions";
import { africaProgress } from "@/lib/africa-challenge";
import { z } from "zod";
import { privateNetworkKey } from "@/lib/access";
import { receivedGift } from "@/lib/challenge-gifts";
import { visitor } from "@/lib/auth";
import { query } from "@/lib/db";
import { recordChallengeEmailVisit } from "@/lib/challenge-outreach";
import { visitEvents, resultEvents } from "@/lib/challenge-events";
import {
  AppError,
  failure,
  sameOrigin,
  rateLimit,
  readJson,
} from "@/lib/security";
export async function GET(req: Request) {
  try {
    const data =
      regionOf(new URL(req.url).searchParams.get("region")) === "uk"
        ? (await ukChallenge()).progress
        : await africaProgress();
    return Response.json(data, {
      status: data ? 200 : 503,
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return new Response(null, { status: 503 });
  }
}

const signal = z.union([
  z
    .object({
      visit: z.uuid(),
      gift: z.uuid().optional(),
      emailInvite: z.uuid().optional(),
      event: z.enum(visitEvents),
      region: z.enum(["uk", "africa"]).default("uk"),
      group: z.enum(["bcorp", "enterprise", "charity"]),
    })
    .strict(),
  z.object({ review: z.uuid(), event: z.enum(resultEvents) }).strict(),
]);
export async function POST(req: Request) {
  try {
    sameOrigin(req);
    const data = signal.parse(await readJson(req, 512));
    await rateLimit("campaign-activity:" + privateNetworkKey(req), 240, 3600);
    if ("visit" in data) {
      let gift;
      if (data.gift && data.event === "landed" && data.region === "uk") {
        const recipient = await visitor(req).catch((e) => {
          if (e instanceof AppError && e.status === 401) return undefined;
          throw e;
        });
        gift = await receivedGift(data.gift, recipient);
      }
      await query(
        `insert into director.audit(actor_id,action,event_key,resource_id,reason,metadata)
      values('gbic','gbic-page',$1,$2,$3,$4) on conflict(event_key) do nothing`,
        [
          "gbic-page:" + data.visit + ":" + data.event,
          data.visit,
          data.event,
          { group: data.group, region: data.region, gift },
        ],
      );
      if (data.emailInvite && data.event === "landed") {
        await recordChallengeEmailVisit(data.emailInvite, data.region).catch(
          () => {},
        );
      }
    } else {
      const user = await visitor(req);
      if (!user.founder && !user.founderInUserMode) {
        // Only the owner of a live, completed entry can register activity. A poll
        // for status or a founder inspecting the report never counts as an open.
        await query(
          `with eligible as (
    select case when $2::text='opened' and exists(
       select 1 from director.audit where event_key='gbic-use:'||$1::text||':opened' and created_at<=now()-interval '30 minutes'
     ) then 'returned' else $2::text end as event
    from director.reviews v join director.reports r on r.id=v.report_id
    where exists(select 1 from director.audit where event_key in ('gbic-start:'||v.id::text,'gbic-entry:'||v.id::text))
    and v.id=$1::text::uuid and v.status='complete' and r.expires_at>now()
    and (r.owner_id=any($3::text[]) or exists(select 1 from director.review_grants g join director.reviews gv on gv.id=g.review_id where g.owner_id=any($3::text[]) and gv.report_id=v.report_id))
   ) insert into director.audit(actor_id,action,event_key,resource_id,reason)
    select 'gbic','gbic-use','gbic-use:'||$1::text||':'||event,$1::text,event from eligible on conflict(event_key) do nothing`,
          [data.review, data.event, user.accessIds || [user.id]],
        );
      }
    }
    return new Response(null, { status: 204 });
  } catch (e) {
    return failure(e);
  }
}
