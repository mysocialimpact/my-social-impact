import { randomUUID } from "node:crypto";
import { query, transaction } from "../db";
import { AppError } from "../security";
import { africa, privateEvidence, type Data, type Item } from "./model";
import { normal, profileKey } from "./network";
import { mark, save } from "./store";
import { researchWebsite } from "./website-research";
import { searchPeople } from "./people-search";

type Job = { org: string; lease: string };
const batchSize = 6;
const auditOrganisations = (process.env.BI_ENRICHMENT_AUDIT_ORGS || "")
  .split(",")
  .filter((value) =>
    /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(value),
  )
  .slice(0, 24);

async function claim(org?: string): Promise<Job[]> {
  return query<Job>(
    `
    with candidates as (
      select o.id, w.detail,
        coalesce(o.data->>'region','')='South West' as south_west,
        coalesce(o.data->>'country','')=any($2::text[]) as africa,
        o.data->>'certification'='Certified' and coalesce(o.data->>'certifiedSince','') >= to_char(current_date-30,'YYYY-MM-DD') as recent,
        exists(select 1 from director.bi_records e where e.org=o.id and e.kind='relationship'
          and (e.data->>'linkedinStatus'='Connected' or e.data->>'type'='Mutual correspondence')) as warm
      from director.bi_records o left join director.bi_work w on w.org=o.id and w.stream='Contacts'
      where o.kind='organisation'
        and ($1::uuid is null or o.id=$1)
        and coalesce(o.data->>'stage','') <> 'Do not contact'
        and (w.detail->>'enrichmentLease' is null or (w.detail->>'enrichmentLease')::timestamptz <= now())
        and ($1 is not null or (o.id=any($4::uuid[]) and not coalesce(w.detail?'enrichmentAudit',false))
      or w.detail->>'enrichmentNext' is null or (w.detail->>'enrichmentNext')::timestamptz <= now() or (w.detail->>'enrichmentStatus'='Completed with gaps' and w.detail->>'peopleFound'='0'
          and (w.detail->>'enrichmentChecked')::timestamptz < now()-interval '30 minutes'))
    ), due as (
      select id from candidates order by
       case when id=any($4::uuid[]) and not coalesce(detail?'enrichmentAudit',false) then 0 else 1 end,
       case mod(extract(minute from now())::int,5)
        when 0 then case when africa then 0 else 2 end
        when 1 then case when south_west then 0 else 2 end
        when 2 then case when recent then 0 else 2 end
        when 3 then case when warm then 0 else 2 end
        else case when not africa and not south_west then 0 else 2 end end,
       detail->>'enrichmentChecked' nulls first,id
      limit $3
    )
    insert into director.bi_work(org,stream,detail)
    select id,'Contacts',jsonb_build_object('enrichmentLease', now()+interval '4 minutes') from due
    on conflict(org,stream) do update set detail=director.bi_work.detail||excluded.detail
    where (director.bi_work.detail->>'enrichmentLease' is null or (director.bi_work.detail->>'enrichmentLease')::timestamptz <= now())
      and ($1 is not null or (director.bi_work.org=any($4::uuid[]) and not coalesce(director.bi_work.detail?'enrichmentAudit',false))
      or director.bi_work.detail->>'enrichmentNext' is null or (director.bi_work.detail->>'enrichmentNext')::timestamptz <= now() or (director.bi_work.detail->>'enrichmentStatus'='Completed with gaps' and director.bi_work.detail->>'peopleFound'='0'
          and (director.bi_work.detail->>'enrichmentChecked')::timestamptz < now()-interval '30 minutes'))
    returning org,detail->>'enrichmentLease' lease`,
    [
      org || null,
      [
        ...africa,
        "Côte d’Ivoire",
        "Côte d'Ivoire",
        "Cote d'Ivoire",
        "Eswatini",
        "Cabo Verde",
      ],
      org ? 1 : batchSize,
      auditOrganisations,
    ],
  );
}

async function write(
  org: string,
  kind: "organisation" | "person",
  source: string,
  data: Data,
  old?: Item,
  confidence = 88,
) {
  if (old && privateEvidence(old)) return false;
  const changes = Object.fromEntries(
    Object.entries(data).filter(
      ([key, value]) =>
        value &&
        value !== old?.data[key] &&
        (!old?.data[key] ||
          ((old.evidence[key]?.confidence || 0) < confidence &&
            ![
              "name",
              "linkedin",
              "email",
              "emailStatus",
              "emailSource",
              "verified",
            ].includes(key))),
    ),
  );
  if (kind === "person" && !changes.email) {
    delete changes.emailStatus;
    delete changes.emailSource;
  }
  if (
    kind === "person" &&
    changes.email &&
    (!changes.emailStatus || !changes.emailSource)
  ) {
    delete changes.email;
    delete changes.emailStatus;
    delete changes.emailSource;
    delete changes.verified;
  }
  if (!Object.keys(changes).length) return false;
  await save("agent:contact-enrichment", {
    kind,
    ...(kind === "person" ? { org } : {}),
    id: old?.id,
    revision: old?.revision,
    source,
    confidence,
    request: randomUUID(),
    data: changes,
  });
  return true;
}

async function run(job: Job, allowSearch: boolean, manual: boolean) {
  const rows = await query<Item>(
    "select * from director.bi_records where id=$1 or (org=$1 and kind in ('person','relationship'))",
    [job.org],
  );
  const org = rows.find((r) => r.id === job.org);
  const work = await query<{ detail: { enrichmentAttempts?: number } }>(
    "select detail from director.bi_work where org=$1 and stream='Contacts'",
    [job.org],
  );
  const attempts = (work[0]?.detail.enrichmentAttempts || 0) + 1;
  const existing = rows.filter((r) => r.kind === "person" && !r.data.ended);
  if (org) await transaction((c) => mark(c, [org]));
  const website = org && !org.blocked ? org.data.website : undefined;
  const alreadyKnown = existing.filter(
    (p) => p.data.relevance === "Decision-maker",
  );
  const report = await query<{ status: string }>(
    "select status from director.bi_work where org=$1 and stream='Reports'",
    [job.org],
  );
  const results =
    website && org && !privateEvidence(org)
      ? await researchWebsite(website)
      : null;
  let writes = 0,
    conflicts = 0,
    failures = 0;
  const apply = async (update: () => Promise<boolean>) => {
    try {
      if (await update()) writes++;
    } catch (error) {
      if (
        error instanceof AppError &&
        (error.status === 409 || error.status === 403)
      )
        conflicts++;
      else failures++;
    }
  };
  if (org && results) {
    const grouped = new Map<string, Data>();
    for (const [key, fact] of results.fields) {
      const group = grouped.get(fact.source) || {};
      group[key] = fact.value;
      grouped.set(fact.source, group);
    }
    for (const [source, data] of grouped) {
      const [current] = await query<Item>(
        "select * from director.bi_records where id=$1",
        [job.org],
      );
      await apply(() => write(job.org, "organisation", source, data, current));
    }
  }
  const people = [...(results?.people || [])];
  const pending = people.filter(
    ({ data }) =>
      !data.linkedin &&
      !existing.some(
        (p) =>
          normal(p.data.name) === normal(data.name) &&
          !!profileKey(p.data.linkedin),
      ),
  );
  const publicEmployer = {
    ...org?.data,
    linkedin:
      results?.fields.get("linkedin")?.value || org?.data.linkedin || "",
  };
  const discover = !!website && !people.length;
  const search =
    (pending.length || discover) && allowSearch
      ? await searchPeople(publicEmployer, pending, manual, discover)
      : {
          state:
            pending.length || discover
              ? "Queued for public profile search"
              : "No missing confirmed profiles",
          profiles: [],
          discovered: [],
        };
  const foundPeople = new Set(people.map(({ data }) => normal(data.name)));
  for (const person of search.discovered || []) {
    const name = normal(person.data.name);
    if (!foundPeople.has(name)) {
      people.push(person);
      foundPeople.add(name);
    }
  }
  const emailByName = new Map(
    people
      .filter(({ data }) => data.email)
      .map(({ data }) => [normal(data.name), data.email]),
  );
  for (const { data, source } of people) {
    const peers = existing.filter(
      (person) =>
        normal(person.data.name) === normal(data.name) ||
        (!!profileKey(data.linkedin) &&
          profileKey(data.linkedin) === profileKey(person.data.linkedin)) ||
        (!!data.email && person.data.email?.toLowerCase() === data.email),
    );
    const current = peers[0];
    if (
      peers.length > 1 ||
      (current && normal(current.data.name) !== normal(data.name))
    ) {
      conflicts++;
      continue;
    }
    const profile = search.profiles.find(
      (p) => normal(p.name) === normal(data.name),
    )?.url;
    await apply(() =>
      write(
        job.org,
        "person",
        source,
        {
          ...data,
          ...(data.email
            ? { verified: new Date().toISOString().slice(0, 10) }
            : {}),
        },
        current,
      ),
    );
    if (profile && !data.linkedin) {
      const matches = await query<Item>(
        "select * from director.bi_records where org=$1 and kind='person' and lower(data->>'name')=lower($2) and not data?'ended'",
        [job.org, data.name],
      );
      if (matches.length === 1)
        await apply(() =>
          write(
            job.org,
            "person",
            profile,
            { linkedin: profile },
            matches[0],
            82,
          ),
        );
      else conflicts++;
    }
  }
  const [counts] = await query<{
    people: number;
    links: number;
    emails: number;
  }>(
    `
    select count(*)::int people,count(*) filter(where data->>'linkedin' ~* '^https://([a-z]+\\.)?linkedin\\.com/in/[^/?#]+')::int links,
      count(*) filter(where data->>'emailStatus' in ('Verified public','Correspondence') and data?'email')::int emails
    from director.bi_records where org=$1 and kind='person' and not data?'ended' and data->>'relevance'='Decision-maker'`,
    [job.org],
  );
  const relationships = rows.filter(
    (p) =>
      p.kind === "relationship" &&
      (p.data.linkedinStatus === "Connected" ||
        p.data.type === "Mutual correspondence"),
  ).length;
  const sourceCount = results?.sources.length || 0;
  const deeper = !!results?.steps.some((step) => step !== "Homepage");
  const status = !sourceCount
    ? "Temporarily blocked"
    : failures
      ? "Failed · retry due"
      : !deeper ||
          !counts.people ||
          (pending.length > search.profiles.length &&
            search.state !== "Public search checked") ||
          conflicts
        ? "Partially researched"
        : counts.people &&
            counts.links >= counts.people &&
            counts.emails >= counts.people
          ? "Completed with findings"
          : "Completed with gaps";
  const delay = status.startsWith("Completed")
    ? 90 * 24 * 60
    : sourceCount
      ? 12 * 60
      : Math.min(7 * 24 * 60, 60 * 2 ** Math.min(attempts, 8));
  const detail = {
    enrichmentAttempts: attempts,
    enrichmentStatus: status,
    websiteLocated: !!website,
    pages: results?.sources || [],
    steps: results?.steps || [],
    failures: results?.failures || [],
    fields: [...(results?.fields.keys() || [])],
    peopleFound: counts.people,
    directProfiles: counts.links,
    verifiedEmails: counts.emails,
    publicPersonalEmailsOnSite: emailByName.size,
    relationshipEvidence: relationships,
    relationshipCheck: "Saved LinkedIn and correspondence evidence checked",
    profileSearch: search.state,
    reportResearch: report[0]?.status || "Waiting",
    writes,
    conflicts,
    writeFailures: failures,
    knownBefore: alreadyKnown.length,
    ...(auditOrganisations.includes(job.org) ? { enrichmentAudit: true } : {}),
  };
  await query(
    `
    update director.bi_work set checked=now(),status=$3,detail=(detail-'enrichmentLease')||$4::jsonb||
      jsonb_build_object('enrichmentChecked',now(),'enrichmentNext',now()+make_interval(mins=>$5))
     where org=$1 and stream='Contacts' and detail->>'enrichmentLease'=$2`,
    [
      job.org,
      job.lease,
      !sourceCount ? "Blocked" : counts.people ? "Found" : "Partial",
      JSON.stringify(detail),
      delay,
    ],
  );
  return {
    org: job.org,
    status,
    writes,
    people: counts.people,
    profiles: counts.links,
    verifiedEmails: counts.emails,
    pages: sourceCount,
    conflicts,
    ...(auditOrganisations.includes(job.org) ? { audited: true } : {}),
  };
}

export async function runEnrichment(org?: string) {
  const jobs = await claim(org);
  if (org && !jobs.length)
    throw new AppError(
      409,
      "This organisation is already being researched or is unavailable.",
    );
  const results = await Promise.allSettled(
    jobs.map(async (job, i) => {
      try {
        return await run(
          job,
          !!org || i < 3 || auditOrganisations.includes(job.org),
          !!org || auditOrganisations.includes(job.org),
        );
      } catch (error) {
        await query(
          `update director.bi_work set detail=(detail-'enrichmentLease')||
          jsonb_build_object('enrichmentStatus','Failed · retry due','enrichmentNext',now()+interval '15 minutes')
          where org=$1 and stream='Contacts' and detail->>'enrichmentLease'=$2`,
          [job.org, job.lease],
        );
        throw error;
      }
    }),
  );
  return {
    claimed: jobs.length,
    saved: results.flatMap((result) =>
      result.status === "fulfilled" ? [result.value] : [],
    ),
    retry: results.filter((result) => result.status === "rejected").length,
  };
}
