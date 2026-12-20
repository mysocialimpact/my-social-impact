import { qualifyingPurchase } from "../founding-50";

// One row per challenge entry, even after checkout retries. A benchmark
// position never grants a meeting. Only a settled order can link a booking.
export const campaignPurchase = `left join lateral (
 select count(*) > 0 paid, max(fp.place) as founding_place,
 count(cal.calendar_founding_place) > 0 booked
 from director.assessment_orders o
 join director.users u on u.id=o.owner_id
 join director.reports r on r.id=o.report_id
 left join director.founding_50_places fp on fp.order_id=o.id
 left join director.enquiries cal on cal.calendar_founding_place=fp.place and cal.owner_id=o.owner_id
 where o.report_id=(case when e.action in ('gbic-start','gbic-entry') then (e.metadata->>'report')::uuid end)
 and o.paid_at>=e.created_at and ${qualifyingPurchase}
) purchase on true`;
