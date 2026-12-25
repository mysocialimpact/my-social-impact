import { giftPerformance } from "./gift-performance";
import { challengeEmailReport } from "../challenge-outreach";
import { regions, type Region } from "../challenge-regions";
import { query } from "../db";
import type { Group } from "../challenge";
import type { ResultEvent } from "../challenge-events";
import { campaignPurchase } from "./challenge-purchase";

type Funnel = {
  visits: number;
  selected: number;
  started: number;
  received: number;
  completed: number;
  opened: number;
  explored: number;
};
type Activity = Record<ResultEvent | "returned", number> & {
  cohort: Group | "pending" | null;
  received: number;
  completed: number;
  verified: number;
  failed: number;
  upgrades: number;
  places: number;
  bookings: number;
  feedback: number;
};

// A visit is one visible load, not a person. Only an accepted upload can link
// that page to a review. Keep orphaned entries in the review totals below.
async function funnel(days: number, region: Region) {
  const [row] = await query<Funnel>(
    `with visits as (
 select l.resource_id,
 bool_or(s.id is not null) selected,bool_or(t.id is not null) started,
 bool_or(e.id is not null) received,bool_or(done.id is not null) completed,
 bool_or(op.id is not null) opened,bool_or(p.id is not null) explored
 from director.audit l
 left join director.audit s on s.event_key='gbic-page:'||l.resource_id||':selected'
 left join director.audit t on t.event_key='gbic-page:'||l.resource_id||':started'
 left join director.audit e on e.action in ('gbic-start','gbic-entry') and e.metadata->>'visit'=l.resource_id and coalesce(e.metadata->>'region','uk')=$2
 left join director.audit done on done.event_key='gbic-ready:'||e.resource_id
 left join director.audit op on op.event_key='gbic-use:'||e.resource_id||':opened'
 left join director.audit p on p.event_key='gbic-use:'||e.resource_id||':pillar'
 where l.action='gbic-page' and l.reason='landed' and coalesce(l.metadata->>'region','uk')=$2
 and ($1::int=0 or l.created_at>=now()-make_interval(days=>$1::int))
 group by l.resource_id)
 select count(*)::int visits, count(*) filter(where selected or started or received)::int selected,
 count(*) filter(where started or received)::int started, count(*) filter(where received)::int received,
 count(*) filter(where completed)::int completed,count(*) filter(where opened)::int opened,
 count(*) filter(where explored and opened)::int explored from visits`,
    [days, region],
  );
  return row;
}
async function activity(days: number, region: Region) {
  return query<Activity>(
    `with actions as (
 select resource_id,array_agg(reason) events from director.audit where action='gbic-use' group by resource_id
 ), entries as (
 select case when e.action='gbic-start' then 'pending' else coalesce(e.metadata->>'group','bcorp') end cohort,v.status,a.events,
 (v.status='complete' or done.id is not null or place.id is not null) completed,place.id is not null verified,
 purchase.paid upgraded,purchase.founding_place,purchase.booked,
 exists(select 1 from director.feedback f where f.review_id=v.id and f.created_at>=e.created_at) feedback
 from director.audit e
 left join director.reviews v on v.id=(case when e.action in ('gbic-start','gbic-entry') then e.resource_id::uuid end)
 ${campaignPurchase}
 left join actions a on a.resource_id=e.resource_id
 left join director.audit done on done.event_key='gbic-ready:'||e.resource_id
 left join director.audit place on place.action='gbic-place' and place.resource_id=e.resource_id
 where (e.action='gbic-entry' or (e.action='gbic-start' and not exists(select 1 from director.audit matched where matched.event_key='gbic-entry:'||e.resource_id)))
 and coalesce(e.metadata->>'region','uk')=$2 and ($1::int=0 or e.created_at>=now()-make_interval(days=>$1::int))
 ) select cohort,count(*)::int received,
 count(*) filter(where completed)::int completed,count(*) filter(where verified)::int verified,
 count(*) filter(where status='failed')::int failed,
 count(*) filter(where upgraded)::int upgrades,count(founding_place)::int places,count(*) filter(where booked)::int bookings,count(*) filter(where feedback)::int feedback,
 count(*) filter(where 'opened'=any(events))::int opened,
 count(*) filter(where 'returned'=any(events))::int returned,
 count(*) filter(where 'pillar'=any(events))::int pillar,
 count(*) filter(where 'findings'=any(events))::int findings,
 count(*) filter(where 'compare'=any(events))::int compare,
 count(*) filter(where 'benchmark'=any(events))::int benchmark,
 count(*) filter(where 'offer'=any(events))::int offer,
 count(*) filter(where 'email'=any(events))::int email,
 count(*) filter(where 'linkedin'=any(events))::int linkedin,
 count(*) filter(where 'copied'=any(events))::int copied
 from entries group by grouping sets ((cohort),())`,
    [days, region],
  );
}
async function operations(region: Region, days: number) {
  const [row] = await query<{
    drafts: number;
    approved: number;
    sent: number;
    responses: number;
    positive: number;
    relationships: number;
    acquisition: string | null;
    ai: string | null;
    partial: boolean;
  }>(
    `with invitations as (select * from director.bi_records where kind='draft' and data->>'campaign'=$1),
 costs as (select distinct e.metadata->>'report' report from director.audit e where e.action in ('gbic-start','gbic-entry') and coalesce(e.metadata->>'region','uk')=$2 and ($3::int=0 or e.created_at>=now()-make_interval(days=>$3::int))),
 spend as (select sum((metadata->>'pence')::numeric)/100 acquisition from director.audit where action='gbic-spend' and metadata->>'region'=$2 and ($3::int=0 or created_at>=now()-make_interval(days=>$3::int)))
 select count(*)::int drafts,count(*) filter(where data?'approved' and data->>'stage'<>'Draft prepared')::int approved,count(*) filter(where data?'sent')::int sent,
 count(*) filter(where data?'replied' or data->>'positive'<>'')::int responses,count(*) filter(where data->>'positive'<>'')::int positive,
 (select count(distinct org)::int from director.bi_records where kind='relationship' and org in(select org from invitations)) relationships,
 (select acquisition from spend) acquisition,
 (select sum(c.cost_usd) from costs e join director.report_ai_costs c on c.report_id=e.report::uuid) ai,
 exists(select 1 from costs e left join director.report_ai_costs c on c.report_id=e.report::uuid where c.cost_usd is null or c.incomplete) partial
 from invitations`,
    [regions[region].campaign, region, days],
  );
  return row;
}
export async function performanceReport(days = 0, region: Region = "uk") {
  const [path, rows, ops, gifts, email] = await Promise.all([
    funnel(days, region),
    activity(days, region),
    operations(region, days),
    region === "uk" ? giftPerformance(days).catch(() => null) : null,
    challengeEmailReport(region, days).catch(() => null),
  ]);
  return {
    ops,
    gifts,
    email,
    path,
    all: rows.find((row) => row.cohort === null)!,
    groups: rows.filter((row) => row.cohort !== null),
  };
}
