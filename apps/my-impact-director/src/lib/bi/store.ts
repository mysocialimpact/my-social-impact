import {
  reportAccess,
  reportFormats,
  reportTypes,
  reportVerification,
  samePublication,
  verifiedReport,
} from "./reports";
import { countries, countryLabel, regions } from "../challenge-regions";
import { challengePath, invitation, africaInvitation } from "../challenge";
import { capture } from "./ledger";
import { createHash, randomBytes } from "node:crypto";
import { z } from "zod";
import { query, transaction, type PoolClient } from "../db";
import { AppError, rateLimit } from "../security";
import {
  analyse,
  privateEvidence,
  defaults,
  fields,
  options,
  dates,
  numbers,
  links,
  priorities,
  route,
  usable,
  type Item,
  type Data,
} from "./model";
import { reportScoreProjection, reportTotal } from "../report-total";
export const hash = (s: string) => createHash("sha256").update(s).digest("hex");
export const bad = (message: string): never => {
  throw new AppError(400, message);
};
const url = z
  .url({ protocol: /^https$/ })
  .max(1500)
  .refine((x) => !new URL(x).username && !new URL(x).password);
const uuid = z.uuid();
export const publicKinds = [
  "organisation",
  "person",
  "report",
  "trigger",
  "progress",
];
export const input = z
  .object({
    kind: z.string(),
    id: uuid.optional(),
    org: uuid.optional(),
    person: uuid.optional(),
    revision: z.number().int().positive().optional(),
    source: z.string().trim().min(1).max(1500),
    confidence: z.number().int().min(1).max(100),
    request: z.string().regex(/^[\w.:/-]{1,128}$/),
    data: z.record(z.string(), z.string().trim().max(4000)),
  })
  .strict();
export const settings = z
  .object({
    relationship: z.number().int().min(0).max(100),
    commercial: z.number().int().min(0).max(100),
    timing: z.number().int().min(0).max(100),
    retention: z.number().int().min(1).max(3650),
    priorities: z
      .array(z.enum(priorities))
      .length(7)
      .refine((a) => new Set(a).size === 7),
  })
  .refine((x) => x.relationship + x.timing + x.commercial > 0);
export async function configuration() {
  return (
    (
      await query<{ data: typeof defaults }>(
        "select data from director.bi_settings",
      )
    )[0]?.data || defaults
  );
}
export async function agent(req: Request, bulk = false) {
  const token = req.headers.get("authorization") || "";
  if (!/^Bearer [a-f0-9]{64}$/.test(token))
    throw new AppError(401, "Research key required");
  const [row] = await query<{ id: string }>(
    "select id from director.bi_tokens where digest=$1 and expires>now() and (not $2 or catalogue)",
    [hash(token.slice(7)), bulk],
  );
  if (!row) throw new AppError(401, "Invalid or expired key");
  await rateLimit("research:" + row.id, 60, 60);
  return "agent:" + row.id;
}
export async function audit(
  c: PoolClient,
  actor: string,
  action: string,
  id?: string,
) {
  await c.query(
    "insert into director.bi_history(actor,action,record) values($1,$2,$3)",
    [actor, action, id],
  );
}
export async function key(c: PoolClient, label: string, bulk = false) {
  const token = randomBytes(32).toString("hex");
  await c.query(
    "insert into director.bi_tokens(label,digest,catalogue) values($1,$2,$3)",
    [z.string().trim().min(1).max(80).parse(label), hash(token), bulk],
  );
  return { token };
}
const suppressKeys = (x: Item) =>
  [
    x.id,
    x.data.domain,
    x.data.identity,
    x.data.email?.toLowerCase(),
    x.data.linkedin,
  ]
    .filter(Boolean)
    .map(hash);
export async function block(c: PoolClient, x: Item) {
  await c.query(
    "insert into director.bi_suppression(digest) select unnest($1::text[]) on conflict do nothing",
    [suppressKeys(x)],
  );
}
export async function mark(c: PoolClient, items: Item[]) {
  const blocked = new Set(
    (
      await c.query(
        "select digest from director.bi_suppression where digest=any($1::text[])",
        [items.flatMap(suppressKeys)],
      )
    ).rows.map((r) => r.digest),
  );
  for (const x of items)
    x.blocked = suppressKeys(x).some((k) => blocked.has(k));
}
export async function lock(c: PoolClient) {
  await c.query("select pg_advisory_xact_lock(170061324)");
}
export async function byId(c: PoolClient, id: string): Promise<Item> {
  const row = (
    await c.query("select * from director.bi_records where id=$1", [
      uuid.parse(id),
    ])
  ).rows[0];
  if (!row) throw new AppError(404, "Record unavailable");
  return row;
}
export function validate(kind: string, d: Data) {
  for (const [k, v] of Object.entries(d)) {
    if (links.includes(k)) url.parse(v);
    if (dates.includes(k)) z.iso.date().parse(v);
    if (
      numbers.includes(k) &&
      (!Number.isFinite(Number(v)) || (Number(v) < 0 && k !== "profit"))
    )
      bad("Invalid " + k);
    if (
      !(kind === "trigger" && k === "relevance") &&
      !(kind === "draft" && k === "stage") &&
      Object.hasOwn(options, k) &&
      options[k] &&
      !options[k].split("|").includes(v)
    )
      bad("Invalid " + k);
  }
  if (kind !== "draft" && kind !== "policy" && !d.name)
    bad("Name or headline required");
  if (d.consentEmail) z.email().parse(d.consentEmail);
  if (d.businessEmail) z.email().parse(d.businessEmail);
  if (
    d.verified > new Date().toISOString().slice(0, 10) ||
    d.checked > new Date().toISOString().slice(0, 10)
  )
    bad("Verification cannot be future dated");
  if (d.email) d.email = z.email().parse(d.email).toLowerCase();
  if (
    d.emailStatus === "Verified public" &&
    (!d.email || !d.emailSource || !d.verified)
  )
    bad("Supply public email, source and verification date");
  if (kind === "organisation") {
    d.identity = d.name
      .toLowerCase()
      .replace(/\b(limited|ltd|plc|cic)\b/g, "")
      .replace(/[^\p{L}\p{N}]/gu, "");
    if (!d.identity) bad("Check organisation name");
    if (d.website)
      d.domain = new URL(d.website).hostname
        .toLowerCase()
        .replace(/^www\./, "");
    else delete d.domain;
    if (d.registration && d.country === "United Kingdom") {
      d.registration = z
        .string()
        .regex(/^[A-Z0-9]{8}$/)
        .parse(d.registration.toUpperCase());
      d.registry =
        "https://find-and-update.company-information.service.gov.uk/company/" +
        d.registration;
    }
    if (
      d.certification &&
      d.certification !== "Uncertain" &&
      (!d.checked ||
        !/^https:\/\/(www\.)?bcorporation\.net\/(?:[a-z-]+\/)?find-a-b-corp\/company\/[^/]+/.test(
          d.directory,
        ))
    )
      bad("Official B Lab profile and check date required");
    if (!!d.connection !== !!d.africaCountries)
      bad("Supply both African countries and UK connection");
    for (const k of ["turnover", "profit", "employees"])
      if (
        d[k] &&
        (!d.period ||
          !d[k + "Status"] ||
          d[k + "Status"] === "Unavailable" ||
          (k !== "employees" && !/^[A-Z]{3}$/.test(d.currency)))
      )
        bad("Add reporting period, evidence status and original currency");
    if (d.employees && !Number.isInteger(+d.employees))
      bad("Employee count must be an integer");
    if (d.rateToGBP && (!d.conversionDate || +d.rateToGBP <= 0))
      bad("Provide rate and conversion date");
  }
  if (kind === "report") {
    if (!d.url) bad("Report URL required");
    if (d.format) z.enum(reportFormats).parse(d.format);
    if (d.accessibility) z.enum(reportAccess).parse(d.accessibility);
    if (d.verification) z.enum(reportVerification).parse(d.verification);
    if (
      d.verification === "Verified" &&
      (!verifiedReport(d) || !d.methodology || !d.format || !d.accessibility)
    )
      bad(
        "Supply the checked date, format, access and evidence for the classification.",
      );
    if (d.verification && d.type) z.enum(reportTypes).parse(d.type);
    if (d.imagePages) {
      const pages = d.imagePages.split(/\r?\n/);
      z.array(url).min(1).max(40).parse(pages);
      if (
        d.format !== "Embedded report images" ||
        new Set(pages).size !== pages.length
      )
        bad("Supply distinct image URLs in publication order.");
    }
    for (const field of ["pageCount", "fileBytes"])
      if (d[field]) z.coerce.number().int().positive().parse(d[field]);
    if (d.duplicateOf) uuid.parse(d.duplicateOf);
    if (d.fingerprint)
      z.string()
        .regex(/^[a-f0-9]{64}$/)
        .parse(d.fingerprint);
  }
  if (
    kind === "trigger" &&
    (!d.url ||
      !d.relevance ||
      !d.category ||
      !d.urgency ||
      !d.published ||
      !d.expires ||
      d.expires < d.published ||
      (d.opener && d.read !== "Yes"))
  )
    bad(
      "Supply source, category, relevance, urgency and dates. Read the source before adding an opener.",
    );
  if (
    kind === "relationship" &&
    d.lastContact > new Date().toISOString().slice(0, 10)
  )
    bad("Last contact cannot be in the future");
  if (kind === "draft" && (!d.subject || !d.body || /[\r\n]/.test(d.subject)))
    bad("Check subject and message");
}
export async function save(
  actor: string,
  raw: unknown,
  authorize?: (c: PoolClient) => Promise<void>,
) {
  const a = input.parse(raw),
    research = actor.startsWith("agent:"),
    { kind, org, person } = a;
  if (!Object.hasOwn(fields, kind) || (research && !publicKinds.includes(kind)))
    throw new AppError(403, "Unsupported record");
  if (research) {
    if (["Correspondence", "LinkedIn export"].includes(a.data.emailStatus))
      bad("Public sources only");
    url.parse(a.source);
    if (
      [a.source, a.data.url, a.data.originalUrl].some(
        (link) => link && /^https:\/\/mail\.google\.com\//i.test(link),
      )
    )
      bad("Public sources only");
    if (
      kind === "person" &&
      a.data.emailStatus === "Verified public" &&
      (!a.data.emailSource ||
        !a.data.verified ||
        a.data.emailSource !== a.source)
    )
      bad("Verify against the public email source");
  }
  const keys = Object.keys(a.data);
  if (
    !keys.length ||
    keys.some(
      (k) => !fields[kind].split(" ").includes(k) || (research && k === "used"),
    )
  )
    bad("Unsupported field");
  return transaction(async (c) => {
    await lock(c);
    await authorize?.(c);
    const digest = hash(JSON.stringify(a));
    const seen = (
      await c.query(
        "select record,digest from director.bi_history where actor=$1 and request=$2",
        [actor, a.request],
      )
    ).rows[0];
    if (seen) {
      if (seen.digest !== digest)
        throw new AppError(409, "Request key already used");
      return { id: seen.record, replay: true };
    }
    const parent = org ? await byId(c, org) : undefined;
    const contact = person ? await byId(c, person) : undefined;
    if (
      (kind === "organisation" ? !!org : parent?.kind !== "organisation") ||
      (contact &&
        (contact.kind !== "person" ||
          contact.org !== org ||
          !["relationship", "draft", "trigger"].includes(kind)))
    )
      bad("Check organisation and person");
    if (research && parent) {
      await mark(c, [parent, ...(contact ? [contact] : [])]);
      if (
        parent.blocked ||
        contact?.blocked ||
        (contact && privateEvidence(contact))
      )
        throw new AppError(403, "Suppressed");
    }
    const old = a.id ? await byId(c, a.id) : undefined;
    if (research && old && privateEvidence(old))
      throw new AppError(403, "Restricted");
    if (
      old &&
      (old.kind !== kind ||
        (old.org || undefined) !== org ||
        (old.person || undefined) !== person ||
        old.revision !== a.revision)
    )
      throw new AppError(409, "Reload the latest revision");
    if (research && old) {
      await mark(c, [old]);
      if (old.blocked) throw new AppError(403, "Suppressed");
      if (
        old.data.emailStatus === "Verified public" &&
        keys.some(
          (k) =>
            ["email", "emailStatus", "emailSource"].includes(k) &&
            a.data[k] !== old.data[k],
        )
      )
        throw new AppError(409, "Founder correction needed");
    }
    if (
      old?.data.reportId &&
      keys.some(
        (k) =>
          (k === "url" || (k === "originalUrl" && old.data.originalUrl)) &&
          a.data[k] !== old.data[k],
      )
    )
      bad("Linked reports cannot change source");
    if (
      research &&
      kind === "trigger" &&
      a.data.opener &&
      a.data.read !== "Yes"
    )
      bad("Read and attest the source");

    if (
      old &&
      kind === "draft" &&
      !["Draft prepared", "Approved"].includes(old.data.stage)
    )
      bad("Draft locked");
    const d: Data = { ...old?.data },
      evidence = { ...old?.evidence },
      at = new Date().toISOString();
    const resolvedReport =
      kind === "report" &&
      old?.data.verification === "Unverified" &&
      a.data.verification === "Verified" &&
      a.data.verified >= old.data.verified &&
      a.source === old.data.url &&
      (!a.data.url || a.data.url === old.data.url);
    for (const k of keys) {
      if (
        research &&
        (!a.data[k] ||
          (evidence[k] &&
            evidence[k].confidence >= a.confidence &&
            !(
              ["checked", "verified"].includes(k) &&
              a.data[k] > d[k] &&
              evidence[k].confidence === a.confidence
            ) &&
            !(
              resolvedReport &&
              [
                "type",
                "format",
                "verification",
                "accessibility",
                "methodology",
              ].includes(k) &&
              evidence[k].confidence === a.confidence
            ) &&
            d[k] !== a.data[k]))
      )
        throw new AppError(409, "Protected field: " + k);
      if (
        research &&
        evidence[k]?.confidence >= a.confidence &&
        d[k] === a.data[k]
      )
        continue;
      if (a.data[k]) d[k] = a.data[k];
      else delete d[k];
      evidence[k] = { source: a.source, confidence: a.confidence, at };
    }
    if (
      kind === "person" &&
      old &&
      old.data.email !== d.email &&
      !keys.includes("emailStatus")
    )
      delete d.emailStatus;
    if (
      research &&
      kind === "organisation" &&
      keys.some((k) =>
        [
          "score",
          "certification",
          "certifiedSince",
          "checked",
          "previousScores",
          "recertification",
        ].includes(k),
      ) &&
      !/^https:\/\/(www\.)?bcorporation\.net\//.test(a.source)
    )
      bad("Use B Lab evidence");
    if (kind === "draft") {
      if (!contact) bad("Select a contact");
      if (
        old?.data.campaign === "gaic" ||
        d.body?.includes(regions.africa.path) ||
        d.body?.includes("/great-african-impact-challenge")
      ) {
        const suffix = d.body?.includes("/great-african-impact-challenge")
          ? africaInvitation
              .replace(
                "The African Impact Challenge",
                "The Great African Impact Challenge",
              )
              .replace(regions.africa.path, "/great-african-impact-challenge")
          : africaInvitation;
        if (
          old?.data.campaign === "gbic" ||
          d.body.includes(challengePath) ||
          !countries.africa.includes(
            countryLabel(parent?.data.country || ""),
          ) ||
          !d.body.endsWith(suffix) ||
          !d.body.slice(0, -suffix.length).trim()
        )
          bad(
            "Choose an African organisation and keep the African invitation intact.",
          );
        d.campaign = "gaic";
      } else if (
        old?.data.campaign === "gbic" ||
        d.body?.includes(challengePath)
      ) {
        if (
          parent?.data.country !== "United Kingdom" ||
          parent.data.certification !== "Certified"
        )
          bad("Choose a certified UK B Corp");
        if (
          !d.body?.endsWith(invitation) ||
          !d.body.slice(0, -invitation.length).trim()
        )
          bad(
            "Personalise the introduction and keep the challenge invitation unchanged.",
          );
        const pilot = await c.query(
          "select org from director.bi_records where kind='draft' and data->>'campaign'='gbic' and id is distinct from $1",
          [old?.id],
        );
        if (pilot.rows.some((x) => x.org === org) || pilot.rows.length >= 10)
          bad(
            "The pilot allows one draft per organisation and ten organisations in total.",
          );
        d.campaign = "gbic";
      }
      delete d.approved;
      delete d.approvedBy;
      delete d.sender;
      d.stage = "Draft prepared";
      const trigger = (
        await c.query(
          "select id,data from director.bi_records where org=$1 and kind='trigger' and (person is null or person=$2) and data->>'read'='Yes' and data->>'used' is distinct from 'Yes'",
          [org, person],
        )
      ).rows.find((r) => r.data.opener && d.body.includes(r.data.opener));
      if (trigger) {
        d.triggerId = trigger.id;
        d.trigger = trigger.data.category;
      } else {
        delete d.triggerId;
        delete d.trigger;
      }
      const previous = (
        await c.query(
          "select data->>'professionalEmail' address from director.bi_records where person=$1 and kind='relationship' and data?'professionalEmail' order by created desc limit 1",
          [person],
        )
      ).rows[0]?.address;
      d.recipient = usable(contact!)
        ? contact!.data.email
        : previous || contact!.data.email || "";
    }
    validate(kind, d);
    if (kind === "report") {
      const siblings = (
        await c.query<Item>(
          "select * from director.bi_records where kind='report' and org=$1 and id is distinct from $2",
          [org, a.id],
        )
      ).rows;
      if (
        d.duplicateOf &&
        (old?.data.reportId ||
          !siblings.some(
            (r) =>
              r.id === d.duplicateOf &&
              !r.data.duplicateOf &&
              samePublication(d, r.data),
          ) ||
          siblings.some((r) => r.data.duplicateOf === old?.id))
      )
        bad("Choose the original matching report and preserve linked reviews.");
      if (!old && siblings.some((r) => samePublication(d, r.data)))
        throw new AppError(409, "This publication is already recorded.");
    }
    if (old?.data.labId)
      for (const k of ["domain", "identity"])
        if (old.data[k] === d[k] + ":" + old.data.labId) d[k] = old.data[k];
    if (
      kind === "progress" &&
      d.status === "Complete" &&
      !(
        await c.query(
          "select * from director.bi_records where org=$1 and kind='person'",
          [org],
        )
      ).rows.some((p) => !p.data.ended && route(p))
    )
      bad("Find a usable business route first");
    if (kind === "organisation" || kind === "person") {
      const duplicates = await c.query(
        `select id from director.bi_records where kind=$1 and id is distinct from $2 and
 (case when kind='organisation' then data->>'identity'=$3 or data->>'domain'=$4 or (data->>'registration'=$5 and data->>'country'=$6)
 else org=$7 and data->>'ended' is null and (lower(data->>'name')=lower($8) or lower(data->>'email')=$9 or data->>'linkedin'=$10) end) limit 1`,
        [
          kind,
          a.id,
          d.identity,
          d.domain,
          d.registration,
          d.country,
          org,
          d.name,
          d.email,
          d.linkedin,
        ],
      );
      if (duplicates.rows.length)
        throw new AppError(409, "Possible duplicate " + duplicates.rows[0].id);
    }
    const result = old
      ? await c.query(
          "update director.bi_records set data=$1,evidence=$2,revision=revision+1,updated=now() where id=$3 returning *",
          [d, evidence, old.id],
        )
      : await c.query(
          "insert into director.bi_records(kind,org,person,data,evidence) values($1,$2,$3,$4,$5) returning *",
          [kind, org, person, d, evidence],
        );
    const item: Item = result.rows[0];
    if (d.stage === "Do not contact") await block(c, contact || parent!);
    if (kind === "person" || kind === "organisation") {
      await mark(c, [item]);
      if (item.blocked) {
        if (research) throw new AppError(403, "Suppressed");
        await block(c, item);
      }
      if (
        kind === "person" &&
        old &&
        keys.some((k) => ["email", "emailStatus", "ended", "name"].includes(k))
      )
        await c.query(
          "update director.bi_records set data=data||jsonb_build_object('stage','Draft prepared'),revision=revision+1 where person=$1 and kind='draft' and data->>'stage'='Approved'",
          [item.id],
        );
    }
    await c.query(
      "insert into director.bi_history(actor,action,record,fields,source,confidence,request,digest) values($1,$2,$3,$4,$5,$6,$7,$8)",
      [
        actor,
        old ? "update" : "create",
        item.id,
        keys,
        a.source,
        a.confidence,
        a.request,
        digest,
      ],
    );
    const stream =
      kind === "report" &&
      verifiedReport(d) &&
      !d.duplicateOf &&
      d.accessibility === "Accessible" &&
      d.type !== reportTypes[4]
        ? "Reports"
        : kind === "trigger" && d.read === "Yes"
          ? "News"
          : kind === "person" && route(item)
            ? "Contacts"
            : kind === "organisation" && d.labId
              ? "Company"
              : kind === "relationship" &&
                  d.type === "Mutual correspondence" &&
                  d.thread
                ? "Gmail"
                : kind === "relationship" && d.linkedinStatus === "Connected"
                  ? "LinkedIn"
                  : undefined;
    if (stream)
      await c.query(
        "insert into director.bi_work(org,stream,status,checked) values($1,$2,'Found',now()) on conflict(org,stream) do update set status='Found',checked=now()",
        [org || item.id, stream],
      );
    if (kind === "relationship" && person)
      await capture(
        c,
        (old ? "Corrected" : "Added") +
          " · " +
          (d.type || d.stage || d.linkedinStatus || "Evidence"),
        item.id,
        person,
      );
    return { id: item.id, revision: item.revision };
  });
}
export async function snapshot(
  after: string | null,
  research = false,
  compact = false,
) {
  const config = await configuration();
  const items = await transaction(async (c) => {
    const items: Item[] = (
      await c.query(
        `with page as (select id from director.bi_records where kind='organisation' and ($1::uuid is null or id>$1) order by id limit ${compact ? 500 : 100})
 select ${compact ? "r.id,r.org,r.kind,r.person,r.data,r.revision,r.created,r.updated,case when kind='organisation' then '{}'::jsonb else evidence end as evidence" : "r.*"} from director.bi_records r join page p on coalesce(r.org,r.id)=p.id order by p.id,r.created desc`,
        [after ? uuid.parse(after) : null],
      )
    ).rows;
    await mark(c, items);
    return JSON.parse(JSON.stringify(items)) as Item[];
  });
  const orgs = items.filter((i) => i.kind === "organisation");
  const cursor = orgs.length === (compact ? 500 : 100) ? orgs.at(-1)?.id : null;
  if (research) {
    const checks = await query(
      "select org,jsonb_object_agg(stream,jsonb_build_object('status',status,'checked',checked)) work from director.bi_work where org=any($1::uuid[]) and stream not in ('Gmail','LinkedIn') group by org",
      [orgs.map((o) => o.id)],
    );
    const hidden = new Set(
      items.filter((i) => privateEvidence(i) || i.blocked).map((i) => i.id),
    );
    const queue = orgs
      .filter((x) => !x.blocked && !hidden.has(x.id))
      .map((org) => {
        const children = items.filter((i) => i.org === org.id && !i.blocked);
        const o = analyse(org, children, config);
        return {
          id: org.id,
          work: checks.find((x) => x.org === org.id)?.work,
          priority: o.priority,
          gaps: o.gaps,
          records: [
            org,
            ...children.filter(
              (i) =>
                publicKinds.includes(i.kind) &&
                !hidden.has(i.id) &&
                !(i.person && hidden.has(i.person)),
            ),
          ].map(
            ({ id, kind, org, person, data, revision, updated, evidence }) => ({
              id,
              kind,
              org,
              person,
              data:
                kind === "report"
                  ? Object.fromEntries(
                      Object.entries(data).filter(([k]) =>
                        fields.report.split(" ").includes(k),
                      ),
                    )
                  : data,
              revision,
              updated,
              confidence: Object.fromEntries(
                Object.entries(evidence).map(([k, v]) => [k, v.confidence]),
              ),
            }),
          ),
        };
      })
      .sort(
        (a, b) =>
          config.priorities.indexOf(a.priority!) -
            config.priorities.indexOf(b.priority!) ||
          b.gaps.length - a.gaps.length,
      );
    return { cursor, priorities: config.priorities, queue };
  }
  const reports = items.filter((i) => i.kind === "report" && i.data.reportId);
  if (reports.length) {
    const rows = await query<{
      id: string;
      report_id: string;
      framework: string;
      status: string;
      score: number;
      design: Parameters<typeof reportTotal>[0];
    }>(
      `select v.id,v.report_id,v.framework,v.status,case when v.status='complete' and v.result#>>array['scores',v.framework,'provisional'] is distinct from 'true' then v.result#>array['scores',v.framework,'overall'] end score,${reportScoreProjection} design from director.reviews v where report_id=any($1::uuid[]) and framework in ('claims','excellence','report') order by v.updated_at`,
      [reports.map((x) => x.data.reportId)],
    );
    for (const r of reports)
      for (const row of rows.filter((x) => x.report_id === r.data.reportId)) {
        const score =
          row.design?.scores.report?.overall != null
            ? reportTotal(row.design)
            : row.score;
        r.data[row.framework] =
          row.status + (score != null ? " · " + score : "");
        if (row.status === "complete") {
          r.data.reviewStatus = "Reviewed";
          r.data.reviewId = row.id;
        }
      }
  }
  return { config, cursor, items };
}
export async function current(c: PoolClient, draft: Item) {
  const org = await byId(c, draft.org!),
    person = await byId(c, draft.person!);
  const children = (
    await c.query(
      "select * from director.bi_records where org=$1 order by created desc",
      [org.id],
    )
  ).rows;
  await mark(c, [org, person, ...children]);
  const o = analyse(org, JSON.parse(JSON.stringify(children)));
  if (
    (draft.data.triggerId &&
      !o.active.some(
        (t) =>
          t.id === draft.data.triggerId &&
          t.data.opener &&
          draft.data.body.includes(t.data.opener),
      )) ||
    !o.ready ||
    (o.policy.subscriber === "Individual" &&
      o.policy.consentEmail?.toLowerCase() !== person.data.email) ||
    !usable(person) ||
    draft.data.recipient !== person.data.email ||
    !draft.data.body.includes("Marcus Warry") ||
    !/(no further|opt out|unsubscribe)/i.test(draft.data.body)
  )
    bad(
      "Check suppression, subscriber permission, verified recipient, sender identity and opt-out wording",
    );
  return { o, person };
}
