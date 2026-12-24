import { query, transaction } from "../db";
import { accountScope } from "../founder-scopes";
import { capture } from "./ledger";
import { placesSQL } from "./mission-store";

export async function snapshotOverview(
  gmail?:
    | {
        checked: number;
        matched: number;
        unavailable: number;
        lookupFailures: number;
      }
    | { failed: boolean },
) {
  await transaction(async (c) => {
    await capture(c, "Time elapsed");
    if (gmail) {
      const values =
        "failed" in gmail
          ? [-1, 0, 0, 0]
          : [
              gmail.checked,
              gmail.matched,
              gmail.unavailable,
              gmail.lookupFailures,
            ];
      await c.query(
        `insert into director.daily_metrics(day,event,count)
        select current_date,event,n from unnest($1::text[],$2::bigint[]) as x(event,n)
        on conflict(day,event) do update set count=excluded.count`,
        [
          [
            "bi_mail_checked",
            "bi_mail_matched",
            "bi_mail_unavailable",
            "bi_mail_failed",
          ],
          values,
        ],
      );
    }
    await c.query(`with latest as (select distinct on(person) score from director.bi_capital order by person,id desc),
 places as (${placesSQL}),
 metrics(event,n) as (
 select 'bi_capital',coalesce(sum(score),0) from latest union all
 select 'bi_people',count(score) from latest union all
 select 'bi_sales',count(*) from places union all
 select 'bi_gross',coalesce(sum(pence),0) from places union all
 select 'bi_meetings',count(held) from places union all
 select 'bi_'||kind,count(*) from director.bi_records where kind in ('organisation','person','report') group by kind)
 insert into director.daily_metrics(day,event,count) select current_date,event,n from metrics
 on conflict(day,event) do update set count=excluded.count`);
  });
}
export type Point = { day: string; metric: string; n: number };
export async function performanceData() {
  return query<Point>(`${accountScope},
orders as (select o.* from director.assessment_orders o join members m on m.id=o.owner_id and m.class='customer'
where o.livemode and o.stripe_session_id is not null and o.amount_pence>0),
visits as (select a.created_at,coalesce(a.metadata->>'region','uk') region,a.metadata?'gift' gift,
s.id is not null clicked from director.audit a left join director.audit s on s.event_key='gbic-page:'||a.resource_id||':started'
where a.action='gbic-page' and a.reason='landed'),
events as (
 select created_at::date d,region metric,1 n from visits
 union all select created_at::date,region||'_start',1 from visits where clicked
 union all select created_at::date,'gift',1 from visits where gift
 union all select a.created_at::date,a.action,1 from director.audit a join members m on m.id=a.actor_id and m.class='customer'
 where a.action in ('commercial-upload','commercial-complete') and coalesce(a.metadata->>'origin','') not in ('founder','test')
 union all select created_at::date,'checkout',1 from orders
 union all select created_at::date,'converted',1 from orders where state='paid' and paid_at is not null and paid_pence>0 and refunded_pence=0 and blocked_pence=0
 union all select paid_at::date,'paid',1 from orders where state='paid' and paid_pence>0 and refunded_pence=0 and blocked_pence=0
 union all select paid_at::date,'revenue',paid_pence-refunded_pence-blocked_pence from orders where state='paid' and paid_pence>refunded_pence+blocked_pence
 union all select day,event,count from director.daily_metrics where event in ('browser_session_started','returning_browser_session','service_cta_click','bi_capital') or event like 'traffic:%' or event in ('bi_mail_checked','bi_mail_matched','bi_mail_unavailable','bi_mail_failed'))
 select to_char(d,'YYYY-MM-DD') as day, metric,sum(n)::float8 n from events where d is not null group by d,metric order by d`);
}
