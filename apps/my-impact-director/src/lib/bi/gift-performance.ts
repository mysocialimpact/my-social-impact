import { query } from "../db";

type GiftStats = {
  source: "page" | "result" | null;
  channel: "email" | "copied" | "linkedin" | null;
  elves: number;
  sharers: number;
  opened: number;
  reached: number;
  completed: number;
  verified: number;
};

// Attribute to the date a set of gift links was requested. Only the server's
// completed Snapshot event counts. Resolve newness before applying the date
// filter so an older participant can't become a new referral next month.
export async function giftPerformance(days: number) {
  const rows = await query<GiftStats>(
    `with gifts as (
 select actor_id,resource_id token,reason channel,metadata->>'source' as source,created_at
 from director.audit where action='gbic-gift'
 and ($1::int=0 or created_at>=now()-make_interval(days=>$1::int))
 ), visits as (
 select l.resource_id visit,l.metadata->>'gift' token,l.created_at
 from director.audit l
 where l.action='gbic-page' and l.reason='landed' and l.metadata->>'region'='uk' and l.metadata?'gift'
 ), entries as (
 select e.resource_id,e.actor_id,e.metadata->>'domain' domain,e.metadata->>'visit' visit,
 e.metadata->>'fingerprint' fingerprint,(e.metadata->>'uploaded')::timestamptz uploaded,
 first_value(v.token) over(partition by e.metadata->>'domain' order by e.id) first_gift,
 row_number() over(partition by e.metadata->>'domain' order by ready.id nulls last,e.id) completion_rank,
 row_number() over(partition by e.metadata->>'fingerprint' order by ready.id nulls last,e.id) file_rank
 from director.audit e
 left join visits v on v.visit=e.metadata->>'visit'
 left join director.audit ready on ready.event_key='gbic-ready:'||e.resource_id
 where e.action='gbic-entry' and coalesce(e.metadata->>'region','uk')='uk'
 ), activity as (
 select g.actor_id,g.source,g.channel,g.token,
 (sent.id is not null or v.visit is not null) shared,v.visit,
 case when done.id is not null then e.domain end completed,
 case when done.id is not null and verified.id is not null then e.domain end verified
 from gifts g
 left join director.audit sent on sent.event_key='gbic-given:'||g.token
 left join visits v on v.token=g.token and v.created_at>=g.created_at
 left join entries e on e.visit=v.visit and e.actor_id<>g.actor_id and e.first_gift=g.token and e.completion_rank=1
 and e.file_rank=1 and e.fingerprint is not null and e.uploaded>=v.created_at
 left join director.audit done on done.event_key='gbic-ready:'||e.resource_id
 left join director.audit verified on verified.action='gbic-place' and verified.resource_id=e.resource_id
 )
 select source,channel,count(distinct actor_id)::int elves,
 count(distinct actor_id) filter(where shared)::int sharers,
 count(distinct actor_id) filter(where visit is not null)::int reached,
 count(distinct token) filter(where visit is not null)::int opened,
 count(distinct completed)::int completed,count(distinct verified)::int verified
 from activity group by grouping sets ((),(source),(channel))`,
    [days],
  );
  return {
    all: rows.find((x) => !x.channel && !x.source)!,
    sources: rows.filter((x) => x.source),
    channels: rows.filter((x) => x.channel),
  };
}
