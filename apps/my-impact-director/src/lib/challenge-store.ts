import { founding50Remaining } from "./founding-50";
import { countries, regions, type Region } from "./challenge-regions";
import { audiences, challengeVersion, type Sample } from "./challenge";
import type { Group } from "./challenge";
import { festiveChallenge } from "./challenge-season";
import { z } from "zod";
import { query, transaction, type PoolClient } from "./db";
import {
  batchSize,
  percentages,
  type Benchmark,
  type Membership,
} from "./challenge";
import { AppError } from "./security";

export const challengeConsent = z
  .object({
    visit: z.uuid().optional(),
    domain: z
      .string()
      .trim()
      .toLowerCase()
      .transform((v) =>
        v
          .replace(/^https?:\/\//, "")
          .replace(/^www\./, "")
          .replace(/\/$/, ""),
      )
      .pipe(z.string().max(253))
      .pipe(
        z
          .string()
          .regex(/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/),
      ),
  })
  .extend({
    region: z.enum(["uk", "africa"]),
    country: z.string().min(1).max(65),
    organisation: z.string().trim().min(2).max(150),
    types: z
      .array(z.enum(["bcorp", "enterprise", "charity"]))
      .min(1)
      .max(3),
    join: z.literal(true),
    contribute: z.boolean(),
  })
  .strict()
  .refine(
    (x) =>
      countries[x.region].includes(x.country) &&
      new Set(x.types).size === x.types.length,
    "Check country and organisation types",
  );
type Consent = z.infer<typeof challengeConsent>;

// The existing audit event key makes retries idempotent. Authorisation for
// registration comes from finishUpload, never a client-supplied review ID.
export async function registerChallenge(
  id: string,
  actor: string,
  consent: Consent,
) {
  const { domain, region, country, types, organisation, contribute, visit } =
    consent;
  const group = types[0];
  await transaction(async (c) => {
    const {
      rows: [row],
    } = await c.query(
      `select r.id,r.owner_id,r.created_at,r.sha256,v.status,v.version from director.reviews v join director.reports r on r.id=v.report_id
 where v.id=$1 and v.framework='excellence' and r.commercial_model='snapshot_v1' and r.free_perspective='excellence'
 and r.origin not in ('test','founder') and v.origin not in ('test','founder') for update of v`,
      [id],
    );
    if (!row)
      throw new AppError(
        400,
        "Please use a new report and a participant account to join the challenge.",
      );
    if (row.owner_id !== actor)
      throw new AppError(
        403,
        "Only the original uploader can enter this report.",
      );
    await c.query(
      `insert into director.audit(actor_id,action,event_key,resource_id,metadata)
 values($1,'gbic-entry','gbic-entry:'||$2,$2,$3) on conflict(event_key) do nothing`,
      [
        actor,
        id,
        {
          domain,
          group,
          region,
          country,
          types,
          organisation,
          contribute,
          joined: true,
          version: row.version,
          report: row.id,
          uploaded: row.created_at,
          fingerprint: row.sha256,
          visit,
        },
      ],
    );
    const {
      rows: [saved],
    } = await c.query(
      "select metadata from director.audit where event_key='gbic-entry:'||$1",
      [id],
    );
    const old = saved.metadata;
    if (
      old.region !== region ||
      old.domain !== domain ||
      old.country !== country ||
      old.contribute !== contribute ||
      old.organisation !== organisation ||
      old.types?.join() !== types.join()
    )
      throw new AppError(
        409,
        "This report already has a challenge entry. Open the saved review in My Progress to keep your original choices.",
      );
    if (row.status === "complete") await completeChallenge(c, id);
  });
}

// Called inside the Snapshot transaction, also for a reopened completed PDF.
// Do not retain individual scores in the campaign ledger. Publish a cumulative
// total only when a whole new batch is available, even if reports later expire.
export async function completeChallenge(
  c: PoolClient,
  id: string,
  verifiedBy?: string,
) {
  const registered = await c.query(
    "select 1 from director.audit where event_key='gbic-entry:'||$1",
    [id],
  );
  if (!registered.rowCount) return;
  const {
    rows: [entry],
  } = await c.query(
    `select e.metadata,v.version,coalesce(e.metadata->>'group','bcorp') cohort,e.metadata->>'domain' domain,e.actor_id,r.sha256,v.result->'scores'->'excellence' score,
 o.id org,o.data->>'identity' identity, r.organisation
 from director.audit e join director.reviews v on v.id=$1::text::uuid join director.reports r on r.id=v.report_id
 left join director.bi_records o on o.kind='organisation' and o.data->>'domain'=e.metadata->>'domain'
 and o.data->>'country'=coalesce(e.metadata->>'country','United Kingdom') and o.data->>'certification'='Certified'
 where e.event_key='gbic-entry:'||$1::text and v.status='complete' and v.framework='excellence'`,
    [id],
  );
  if (!entry?.score) return;
  await c.query(
    `insert into director.audit(actor_id,action,event_key,resource_id) values('gbic','gbic-ready','gbic-ready:'||$1,$1) on conflict(event_key) do nothing`,
    [id],
  );
  const name = entry.organisation
    ?.toLowerCase()
    .replace(/\b(limited|ltd|plc|cic)\b/g, "")
    .replace(/[^\p{L}\p{N}]/gu, "");
  const group: Group = entry.cohort;
  const {
    region = "uk",
    country = "United Kingdom",
    types = [group],
    contribute = false,
  } = entry.metadata;
  const version = entry.version;

  if (
    !verifiedBy &&
    (types.length !== 1 ||
      group !== "bcorp" ||
      !entry.org ||
      !name ||
      name !== entry.identity)
  )
    return;
  await c.query("select pg_advisory_xact_lock(72630127)");
  const {
    rows: [dupe],
  } = await c.query(
    `select 1 from director.audit where action='gbic-place' and (metadata->>'domain'=$1 or metadata->>'pdf'=$2 or resource_id=$3 or metadata->>'org'=$4)`,
    [entry.domain, entry.sha256, id, entry.org],
  );
  if (dupe) return;
  const {
    rows: [{ place }],
  } = await c.query(
    "select count(*)::int+1 place from director.audit where action='gbic-place' and metadata->>'region'=$1",
    [region],
  );
  await c.query(
    `insert into director.audit(actor_id,action,event_key,resource_id,metadata) values($1,'gbic-place','gbic-place:'||$2,$3,$4)`,
    [
      verifiedBy || entry.actor_id,
      entry.domain,
      id,
      {
        place,
        group,
        region,
        country,
        types,
        version,
        contribute,
        eligible: contribute && !!percentages(entry.score),
        domain: entry.domain,
        pdf: entry.sha256,
        org: entry.org,
        verified: !!verifiedBy,
      },
    ],
  );
  if (!contribute || !percentages(entry.score)) return;
  for (const scope of scopes(region, country, types, version, true)) {
    const {
      rows: [last],
    } = await c.query(
      "select metadata from director.audit where action='gbic-batch' and metadata->>'key'=$1 order by id desc limit 1",
      [scope.key],
    );
    const { rows } = await c.query(
      `select a.id,a.metadata->>'country' country,v.result->'scores'->'excellence' score
       from director.audit a join director.reviews v on v.id=case when a.action='gbic-place' then a.resource_id::uuid end
       where a.action='gbic-place' and a.id>$1 and a.metadata->>'version'=$2 and a.metadata->>'eligible'='true'
        and ($3::text is null or a.metadata->>'region'=$3)
        and ($4::text is null or a.metadata->>'country'=$4)
        and ($5::text is null or (a.metadata->'types') ? $5)
       order by a.id limit $6`,
      [
        last?.metadata.through || 0,
        version,
        scope.region,
        scope.country,
        scope.group,
        batchSize,
      ],
    );
    const valid = rows
      .map((r) => ({ ...r, values: percentages(r.score) }))
      .filter((r) => r.values);
    if (valid.length !== batchSize) continue;
    const sums = valid[0].values.map((_: number, i: number) =>
      valid.reduce((n, r) => n + r.values[i], last?.metadata.sums[i] ?? 0),
    );
    const sample = (last?.metadata.sample || 0) + batchSize;
    const nations = [
      ...new Set([
        ...(last?.metadata.nations ?? []),
        ...valid.map((r) => r.country),
      ]),
    ];
    await c.query(
      `insert into director.audit(actor_id,action,event_key,metadata) values('gbic','gbic-batch','gbic-batch:'||$1,$2)`,
      [
        scope.key + ":" + sample,
        {
          key: scope.key,
          group: scope.group,
          version,
          sample,
          sums,
          nations,
          through: valid.at(-1)!.id,
        },
      ],
    );
  }
}
function scopes(
  region: Region,
  country: string,
  types: Group[],
  version: string,
  includeOverall = false,
) {
  const areas = [
    {
      region: region as Region | null,
      country: null as string | null,
      label: regions[region].short as string,
    },
  ];
  if (region === "africa") areas.unshift({ region, country, label: country });
  areas.push({ region: null, country: null, label: "International" });
  return areas.flatMap((area) =>
    [
      ...types,
      ...(includeOverall && area.region === region && !area.country
        ? [null]
        : []),
    ].map((group) => ({
      ...area,
      group,
      key: [
        version,
        area.region ?? "world",
        area.country ?? "*",
        group ?? "all",
      ].join(":"),
    })),
  );
}
async function samples(keys: string[]) {
  const rows = await query<{
    key: string;
    date: string;
    metadata: { sample: number; sums: number[]; nations: string[] };
  }>(
    `select distinct on(metadata->>'key') metadata->>'key' key,metadata,to_char(created_at at time zone 'UTC','YYYY-MM-DD') date
 from director.audit where action='gbic-batch' and metadata->>'key'=any($1::text[]) order by metadata->>'key',id desc`,
    [keys],
  );
  return (key: string): Sample => {
    const r = rows.find((r) => r.key === key);
    if (!r || (key.includes(":world:") && r.metadata.nations.length < 2))
      return { sample: 0, averages: null, date: null };
    return {
      date: r.date,
      sample: r.metadata.sample,
      averages: r.metadata.sums.map((n) => Math.round(n / r.metadata.sample)),
    };
  };
}
export async function benchmark(
  region: Region = "uk",
  version = challengeVersion,
): Promise<Benchmark> {
  const key = scopes(region, "", [], version, true)[0].key;
  const [[totals], read, remaining] = await Promise.all([
    query<{
      count: number;
      completed: number;
      eligible: number;
      types: Record<Group, number>;
      asOf: string;
    }>(
      `with entries as (
 select e.metadata m,done.id is not null completed,p.metadata->>'eligible'='true' and p.metadata->>'version'=$2 eligible
 from director.audit e
 left join director.audit done on done.event_key='gbic-ready:'||e.resource_id
 left join director.audit p on p.action='gbic-place' and p.resource_id=e.resource_id
 where e.action='gbic-entry' and coalesce(e.metadata->>'region','uk')=$1
 ) select count(distinct m->>'domain')::int count,
 count(*) filter(where completed)::int completed,count(*) filter(where eligible)::int eligible,
 jsonb_build_object('bcorp',count(distinct m->>'domain') filter(where (m->'types')?'bcorp'),
 'enterprise',count(distinct m->>'domain') filter(where (m->'types')?'enterprise'),
 'charity',count(distinct m->>'domain') filter(where (m->'types')?'charity')) types,
 to_char(now() at time zone 'UTC','YYYY-MM-DD') "asOf" from entries`,
      [region, version],
    ),
    samples([key]),
    founding50Remaining(),
  ]);
  return { ...totals, ...read(key), remaining, version };
}
export async function membership(id: string): Promise<Membership | undefined> {
  const [row] = await query<{
    pending: boolean;
    metadata: Consent & { group: Group; version: string };
    place: number | null;
    duplicate: boolean;
  }>(
    `select e.metadata,exists(select 1 from director.reviews v where v.id=$1::text::uuid and v.status='complete') and not exists(select 1 from director.audit where event_key='gbic-ready:'||$1) pending,(p.metadata->>'place')::int place, d.id is not null and p.id is null as duplicate from director.audit e
 left join director.audit p on p.resource_id=e.resource_id and p.action='gbic-place'
 left join director.audit d on d.event_key='gbic-place:'||(e.metadata->>'domain')
 where e.event_key='gbic-entry:'||$1`,
    [id],
  );
  if (!row) return;
  if (row.pending) await transaction((c) => completeChallenge(c, id));
  const {
    region = "uk",
    country = "United Kingdom",
    group = "bcorp",
    types = [group],
    version = challengeVersion,
    contribute = false,
  } = row.metadata;
  const areas = scopes(region, country, types, version);
  const [b, read] = await Promise.all([
    benchmark(region, version),
    samples(areas.map((a) => a.key)),
  ]);
  return {
    region,
    country,
    group,
    types,
    version,
    contribute,
    place: row.place,
    duplicate: row.duplicate,
    festive: region === "uk" && festiveChallenge(),
    benchmark: b,
    comparisons: areas.map((a) => ({
      ...read(a.key),
      label: a.label + " · " + audiences[a.group!],
    })),
  };
}
