import { z } from "zod";
import { query, type PoolClient } from "../db";
import { audit, byId, hash, mark, bad } from "./store";
import {
  indexCompanies,
  normal,
  profileKey,
  decision,
  historicalConnection,
  retainConnectionDetails,
  type Contact,
  type Connection,
} from "./network";
import { capture } from "./ledger";
import type { Item } from "./model";
const text = z.string().trim().max(360);
const row = z
  .object({
    name: text.min(1),
    company: text,
    title: text,
    email: z.union([z.email(), z.literal("")]),
    url: z.union([z.url().refine((u) => !!profileKey(u)), z.literal("")]),
    connected: text,
    industry: text,
    location: text,
    notice: z
      .url()
      .regex(/^https:\/\/mail\.google\.com\//)
      .optional(),
    observed: z.iso.date().optional(),
  })
  .strict();
const companyRows =
  "select id,data->>'name' as name,jsonb_build_object('name',data->>'name','legalName',data->>'legalName','tradingName',data->>'tradingName','domain',data->>'domain') data from director.bi_records where kind='organisation'";
export async function network(after: string | null) {
  const rows = await query<Connection>(
    "select * from director.bi_network where id>$1 order by id limit 500",
    [after || ""],
  );
  return { rows, cursor: rows.length === 500 ? rows.at(-1)?.id : null };
}
async function associate(
  c: PoolClient,
  actor: string,
  id: string,
  x: Contact,
  org: string,
  method: string,
  selected?: string,
) {
  const parent = await byId(c, org);
  if (parent.kind !== "organisation") bad("Choose an organisation");
  await mark(c, [parent]);
  if (parent.blocked) return false;
  const people = (
    await c.query<Item>(
      "select * from director.bi_records where kind='person' and org=$1 and not data?'ended'",
      [org],
    )
  ).rows;
  const aligned = people.filter(
    (p) =>
      normal(p.data.name) === normal(x.name) ||
      (x.url && profileKey(x.url) === profileKey(p.data.linkedin)) ||
      (x.email && x.email.toLowerCase() === p.data.email?.toLowerCase()),
  );
  let chosen = selected ? people.find((p) => p.id === selected) : aligned[0];
  if (selected && !chosen) bad("Wrong contact");
  if (
    !selected &&
    (aligned.length > 1 ||
      (chosen &&
        (normal(chosen.data.name) !== normal(x.name) ||
          (x.url &&
            chosen.data.linkedin &&
            profileKey(x.url) !== profileKey(chosen.data.linkedin)))))
  )
    return false;
  if (!chosen) {
    const data = {
      name: x.name,
      privateContact: "LinkedIn",
      title: x.title || undefined,
      roleObserved: x.archiveDate || x.observed || undefined,
      linkedin: x.url || undefined,
      email: x.email || undefined,
      emailStatus: x.email ? "LinkedIn export" : undefined,
      relevance: decision(x.title) ? "Influencer" : undefined,
    };
    const item: Item = {
      id: crypto.randomUUID(),
      kind: "person",
      revision: 1,
      created: "",
      updated: "",
      evidence: {},
      data: JSON.parse(JSON.stringify(data)),
    };
    await mark(c, [item]);
    if (item.blocked) return false;
    chosen = (
      await c.query<Item>(
        "insert into director.bi_records(id,kind,org,data)values($1,'person',$2,$3) returning *",
        [item.id, org, data],
      )
    ).rows[0];
    await audit(c, actor, "LinkedIn contact added", chosen.id);
  } else {
    await mark(c, [chosen]);
    if (chosen.blocked) return false;
  }
  const data = {
    name:
      x.notice && !x.confirmedByExport
        ? "LinkedIn acceptance notification"
        : "LinkedIn connections export",
    thread: x.notice,
    notificationDate: x.observed,
    linkedinStatus: historicalConnection(x) ? "Historical" : "Connected",
    archiveDate: x.archiveDate,
    connectedOn: x.connected || undefined,
    profile: x.url || undefined,
    networkId: id,
  };
  const event = (
    await c.query(
      "insert into director.bi_records(kind,org,person,data) values('relationship',$1,$2,$3) returning id",
      [org, chosen.id, data],
    )
  ).rows[0];
  await c.query(
    "update director.bi_network set org=$1,person=$2,method=$3,updated=now() where id=$4",
    [org, chosen.id, method, id],
  );
  await c.query(
    "update director.bi_work set checked=now(),status='Found' where org=$1 and stream='LinkedIn'",
    [org],
  );
  await audit(c, actor, "LinkedIn connection matched", event.id);
  await capture(c, "Added · LinkedIn", event.id, chosen.id);
  return true;
}
export async function importContacts(
  c: PoolClient,
  actor: string,
  value: unknown,
) {
  const { contacts, last, archiveDate } = z
    .object({
      contacts: z.array(row).min(1).max(80),
      last: z.boolean(),
      archiveDate: z.iso.date().optional(),
    })
    .parse(value);
  if (
    archiveDate &&
    (archiveDate > new Date().toISOString().slice(0, 10) ||
      contacts.some((x) => x.notice))
  )
    return bad("Use the date LinkedIn generated the historical archive.");
  const match = indexCompanies((await c.query(companyRows)).rows);
  const notices = (
    await c.query<Connection>(
      "select * from director.bi_network where data?'notice'",
    )
  ).rows;
  const byProfile = new Map(
    notices
      .filter((n) => n.data.url)
      .map((n) => [profileKey(n.data.url), n.id]),
  );

  const existing = (
    await c.query<Item>(
      "select id,org,data from director.bi_records where kind='person' and data?'linkedin' and not data?'ended'",
    )
  ).rows;
  let added = 0,
    matched = 0;
  for (const input of contacts) {
    let x: Contact = { ...input, archiveDate };
    const url = profileKey(x.url);
    let id = hash(
      url
        ? "profile:" + url
        : x.email
          ? "email:" + x.email.toLowerCase()
          : JSON.stringify([
              x.name,
              x.company,
              x.title,
              x.connected,
              x.observed,
            ]),
    );
    if (url && byProfile.has(url)) id = byProfile.get(url)!;
    else if (!x.notice) {
      const candidates = notices.filter(
        (n) =>
          !n.data.url &&
          normal(n.data.name) === normal(x.name) &&
          Math.abs(
            Date.parse(n.data.observed || "") - Date.parse(x.connected),
          ) <= 86400000,
      );
      if (
        candidates.length === 1 &&
        !(await c.query("select id from director.bi_network where id=$1", [id]))
          .rowCount
      )
        id = candidates[0].id;
    }
    const old = (
      await c.query<Connection>(
        "select * from director.bi_network where id=$1",
        [id],
      )
    ).rows[0];
    if (x.notice && old) continue;
    if (archiveDate && old && !historicalConnection(old.data)) continue;
    if (
      archiveDate &&
      old?.data.archiveDate &&
      old.data.archiveDate > archiveDate
    )
      continue;
    if (
      archiveDate &&
      old?.person &&
      x.company &&
      old.data.company &&
      normal(x.company) !== normal(old.data.company)
    )
      continue;
    if (old) {
      x = retainConnectionDetails(x, old.data);
      x.archiveDate = archiveDate || old.data.archiveDate;
      x.notice = old.data.notice;
      x.observed = old.data.observed;
      x.confirmedByExport = !archiveDate;
      if (
        !archiveDate &&
        old.person &&
        old.method !== "Check employer" &&
        normal(old.data.company) === normal(x.company) &&
        historicalConnection(old.data)
      ) {
        await c.query(
          "update director.bi_records set data=data||jsonb_build_object('linkedinStatus','Connected','name','LinkedIn connections export','connectedOn',$2::text),revision=revision+1,updated=now() where data->>'networkId'=$1 and kind='relationship'",
          [id, x.connected],
        );
        await audit(c, actor, "Connection verified in export", old.person);
        await capture(
          c,
          "Connection verified in export",
          undefined,
          old.person,
        );
      }
    }
    if (old?.person) {
      if (normal(old.data.company) !== normal(x.company))
        await c.query(
          "update director.bi_network set data=$1,method='Check employer',updated=now() where id=$2",
          [x, id],
        );
      else
        await c.query(
          "update director.bi_network set data=$1,updated=now() where id=$2 and data<>$1",
          [x, id],
        );
      continue;
    }
    await c.query(
      "insert into director.bi_network(id,data)values($1,$2) on conflict(id)do update set data=excluded.data,updated=now()",
      [id, x],
    );
    if (!old) added++;
    const exact = url
      ? existing.filter((p) => profileKey(p.data.linkedin) === url)
      : [];
    const org = match(x);
    if (
      exact.length > 1 ||
      (exact.length === 1 && x.company && org !== exact[0].org)
    )
      continue;
    const target = org || exact[0]?.org;
    if (
      target &&
      (await associate(
        c,
        actor,
        id,
        x,
        target,
        exact.length ? "Profile URL" : "Exact company",
        exact[0]?.id,
      ))
    )
      matched++;
  }
  if (last && (archiveDate || contacts.some((x) => x.notice)))
    await c.query(
      "update director.bi_work set checked=now(),status='Partial' where stream='LinkedIn' and status='Waiting'",
    );
  if (last && !archiveDate && !contacts.some((x) => x.notice))
    await c.query(
      "update director.bi_work set checked=now(),status=case when status='Found' then status when exists(select from director.bi_network where person is null or method='Check employer') then 'Partial' else 'Empty' end where stream='LinkedIn'",
    );
  await audit(
    c,
    actor,
    contacts.some((x) => x.notice)
      ? "LinkedIn notices processed"
      : "LinkedIn export processed",
  );
  return { added, matched };
}
export async function resolve(c: PoolClient, actor: string, value: unknown) {
  const a = z
    .object({
      id: z.string().length(64),
      org: z.uuid().optional(),
      person: z.uuid().optional(),
      remove: z.boolean().optional(),
    })
    .parse(value);
  const found = (
    await c.query<Connection>("select * from director.bi_network where id=$1", [
      a.id,
    ])
  ).rows[0];
  if (!found) return bad("Reload network");
  if (found.person && found.method === "Check employer" && !a.remove && a.org) {
    await c.query(
      "delete from director.bi_records where kind='relationship' and data->>'networkId'=$1",
      [a.id],
    );
    await capture(c, "Employer reviewed", undefined, found.person);
    found.person = null;
    if (found.org)
      await c.query(
        "update director.bi_work set status='Partial' where org=$1 and stream='LinkedIn' and not exists(select from director.bi_network where org=$1 and id<>$2)",
        [found.org, a.id],
      );
  }
  if (a.remove) {
    await c.query("delete from director.bi_network where id=$1", [a.id]);
    await c.query(
      "delete from director.bi_records where kind='relationship' and data->>'networkId'=$1",
      [a.id],
    );
    if (found.person)
      await capture(c, "LinkedIn evidence removed", undefined, found.person);
    if (found.org)
      await c.query(
        "update director.bi_work set status='Partial' where org=$1 and stream='LinkedIn' and not exists(select from director.bi_network where org=$1)",
        [found.org],
      );
    await audit(c, actor, "Removed LinkedIn evidence", found.org || undefined);
    return {
      message:
        "Connection removed. Review any remaining employment profile separately.",
    };
  }
  if (
    !a.org ||
    found.person ||
    !(await associate(
      c,
      actor,
      a.id,
      found.data,
      a.org,
      "Founder confirmed",
      a.person,
    ))
  )
    return bad("Review the employer, identity and suppression status");
  return { message: "Connection matched" };
}
export async function activity() {
  const [checks, feed, last, summary, enrichment] = await Promise.all([
    query(
      "select org,jsonb_object_agg(stream,status) states, max((select max(value) from jsonb_each_text(detail->'discoveryChecked'))) filter(where stream='Gmail') scan from director.bi_work group by org",
    ),
    query(
      `select o.id org,o.data->>'name' name,h.action,h.source,h.at from director.bi_history h join director.bi_records b on b.id=h.record join director.bi_records o on o.id=coalesce(b.org,b.id) where h.action not like 'catalogue-%' order by h.at desc,h.id desc limit 150`,
    ),
    query(
      "select stream,max(checked) at from director.bi_work where status in ('Found','Empty') group by stream",
    ),
    query(
      "select (select count(*)::int from director.bi_network) connections,(select count(distinct link)::int from director.bi_work w cross join lateral jsonb_array_elements(w.detail->'references') r cross join lateral jsonb_array_elements_text(r->'links') link where w.stream='Gmail') threads",
    ),
    query(
      `select org, jsonb_build_object('status',case when detail->>'enrichmentStatus'='Completed with gaps' and detail->>'peopleFound'='0' then 'Partially researched' else detail->>'enrichmentStatus' end,'checked',detail->>'enrichmentChecked',
        'running',coalesce((detail->>'enrichmentLease')::timestamptz>now(),false),'writes',detail->'writes') state
        from director.bi_work where stream='Contacts' and (detail?'enrichmentStatus' or detail?'enrichmentLease')`,
    ),
  ]);
  return {
    gmailScans: Object.fromEntries(
      checks.filter((r) => r.scan).map((r) => [r.org, r.scan]),
    ),
    checks: Object.fromEntries(checks.map((r) => [r.org, r.states])),
    enrichment: Object.fromEntries(enrichment.map((r) => [r.org, r.state])),
    feed,
    last,
    ...summary[0],
  };
}
