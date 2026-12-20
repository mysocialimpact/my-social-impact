import { query } from "../db";
import type { Group } from "../challenge";
import type { ResultEvent } from "../challenge-events";
import { qualifyingPurchase } from "../founding-50";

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
  cohort: Group | null;
  received: number;
  completed: number;
  verified: number;
  failed: number;
  upgrades: number;
  bookings: number;
  feedback: number;
};

// A visit is one visible load, not a person. Only an accepted upload can link
// that page to a review. Keep orphaned entries in the review totals below.
async function funnel(days: number) {
  const [row] = await query<Funnel>(
    `with visits as (
 select l.resource_id,
 bool_or(s.id is not null) selected,bool_or(t.id is not null) started,
 bool_or(e.id is not null) received,bool_or(done.id is not null) completed,
 bool_or(op.id is not null) opened,bool_or(p.id is not null) explored
 from director.audit l
 left join director.audit s on s.event_key='gbic-page:'||l.resource_id||':selected'
 left join director.audit t on t.event_key='gbic-page:'||l.resource_id||':started'
 left join director.audit e on e.action='gbic-entry' and e.metadata->>'visit'=l.resource_id
 left join director.audit done on done.event_key='gbic-ready:'||e.resource_id
 left join director.audit op on op.event_key='gbic-use:'||e.resource_id||':opened'
 left join director.audit p on p.event_key='gbic-use:'||e.resource_id||':pillar'
 where l.action='gbic-page' and l.reason='landed'
 and ($1::int=0 or l.created_at>=now()-make_interval(days=>$1::int))
 group by l.resource_id)
 select count(*)::int visits, count(*) filter(where selected or started or received)::int selected,
 count(*) filter(where started or received)::int started, count(*) filter(where received)::int received,
 count(*) filter(where completed)::int completed,count(*) filter(where opened)::int opened,
 count(*) filter(where explored and opened)::int explored from visits`,
    [days],
  );
  return row;
}
async function activity(days: number) {
  return query<Activity>(
    `with actions as (
 select resource_id,array_agg(reason) events from director.audit where action='gbic-use' group by resource_id
 ), entries as (
 select coalesce(e.metadata->>'group','bcorp') cohort,v.status,a.events,
 (v.status='complete' or done.id is not null or place.id is not null) completed,place.id is not null verified,
 exists(select 1 from director.assessment_orders o join director.users u on u.id=o.owner_id
 where o.report_id=(e.metadata->>'report')::uuid and o.paid_at>=e.created_at and ${qualifyingPurchase}) upgraded,
 (select metadata->>'slot' from director.audit where action='gbic-booking' and resource_id=e.resource_id order by id desc limit 1) booking,
 exists(select 1 from director.feedback f where f.review_id=v.id and f.created_at>=e.created_at) feedback
 from director.audit e
 left join director.reviews v on v.id=(case when e.action='gbic-entry' then e.resource_id::uuid end)
 left join director.reports r on r.id=v.report_id
 left join actions a on a.resource_id=e.resource_id
 left join director.audit done on done.event_key='gbic-ready:'||e.resource_id
 left join director.audit place on place.action='gbic-place' and place.resource_id=e.resource_id
 where e.action='gbic-entry' and ($1::int=0 or e.created_at>=now()-make_interval(days=>$1::int))
 ) select cohort,count(*)::int received,
 count(*) filter(where completed)::int completed,count(*) filter(where verified)::int verified,
 count(*) filter(where status='failed')::int failed,
 count(*) filter(where upgraded)::int upgrades,count(booking)::int bookings,count(*) filter(where feedback)::int feedback,
 count(*) filter(where 'opened'=any(events))::int opened,
 count(*) filter(where 'returned'=any(events))::int returned,
 count(*) filter(where 'pillar'=any(events))::int pillar,
 count(*) filter(where 'findings'=any(events))::int findings,
 count(*) filter(where 'compare'=any(events))::int compare,
 count(*) filter(where 'benchmark'=any(events))::int benchmark,
 count(*) filter(where 'consultation'=any(events))::int consultation,
 count(*) filter(where 'email'=any(events))::int email,
 count(*) filter(where 'linkedin'=any(events))::int linkedin,
 count(*) filter(where 'copied'=any(events))::int copied
 from entries group by grouping sets ((cohort),())`,
    [days],
  );
}
export async function performanceReport(days = 0) {
  const [path, rows] = await Promise.all([funnel(days), activity(days)]);
  return {
    path,
    all: rows.find((row) => row.cohort === null)!,
    groups: rows.filter((row) => row.cohort !== null),
  };
}
