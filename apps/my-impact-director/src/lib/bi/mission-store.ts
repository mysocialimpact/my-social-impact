import { z } from "zod";
import { qualifyingPurchase } from "../founding-50";
import { releasedBundleSQL } from "../paid-release";
import { query, type PoolClient } from "../db";
import { audit, bad, byId } from "./store";
import type { Place } from "./mission";

export const placesSQL = `select p.place,p.organisation_key as organisation,o.paid_at as paid,
o.paid_pence as pence, ${releasedBundleSQL("o.id")} ready,
e.calendar_founding_place is not null booked,
substring(e.message from 'confirmed for ([0-9: .+-]+ UTC)') as slot,
m.org,m.person,m.report,to_char(m.held,'YYYY-MM-DD') held,coalesce(m.revision,0) revision
from director.founding_50_places p join director.assessment_orders o on o.id=p.order_id
join director.reports r on r.id=o.report_id join director.users u on u.id=o.owner_id
join director.founding_50_launch l on l.singleton and o.paid_at>=l.starts_at
left join director.enquiries e on e.calendar_founding_place=p.place and e.owner_id=o.owner_id
left join director.bi_mission m on m.place=p.place
where ${qualifyingPurchase} order by p.place`;
export async function mission(actor: string) {
  const [places, library, observations] = await Promise.all([
    query<Place>(placesSQL),
    query(
      "select id,title,organisation,reporting_period,source_url from director.reports where owner_id=$1 and origin='founder' and expires_at>now() order by created_at desc",
      [actor],
    ),
    query(
      "select org,count(*)::int n from director.bi_observations group by org",
    ),
  ]);
  return { places, library, observations };
}
export async function connect(c: PoolClient, actor: string, raw: unknown) {
  const a = z
    .object({
      place: z.number().int().min(1).max(50),
      revision: z.number().int(),
      org: z.uuid().nullable(),
      person: z.uuid().nullable(),
      report: z.uuid().nullable(),
      held: z.iso.date().nullable(),
    })
    .strict()
    .parse(raw);
  const p = (await c.query<Place>(placesSQL)).rows.find(
    (x) => x.place === a.place,
  );
  if (!p || p.revision !== a.revision)
    return bad("Reload the current paid places");
  if (a.org && (await byId(c, a.org)).kind !== "organisation")
    bad("Choose an organisation");
  for (const k of ["person", "report"] as const) {
    const id = a[k];
    if (id) {
      const x = await byId(c, id);
      if (!a.org || x.org !== a.org || x.kind !== k)
        bad("Choose records from this organisation");
    }
  }
  if (
    a.held &&
    (!p.booked ||
      a.held > new Date().toISOString().slice(0, 10) ||
      a.held < new Date(p.paid).toISOString().slice(0, 10))
  )
    bad("Confirm an actual meeting after payment and calendar booking");
  await c.query(
    "insert into director.bi_mission(place,org,person,report,held) values($1,$2,$3,$4,$5) on conflict(place) do update set org=excluded.org,person=excluded.person,report=excluded.report,held=excluded.held,revision=bi_mission.revision+1",
    [a.place, a.org, a.person, a.report, a.held],
  );
  await audit(
    c,
    actor,
    "Mission 50 · " + p.place + (a.held ? " · held " + a.held : " · updated"),
    a.org || undefined,
  );
  return { message: "Place updated" };
}
