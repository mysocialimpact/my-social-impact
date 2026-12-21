import { createHash, randomUUID } from "node:crypto";
import { load } from "cheerio";
import { query } from "../db";
import { publicFetch, publicUrl } from "../public-fetch";
import { AppError } from "../security";
import {
  reportSource,
  reportTypes,
  samePublication,
  uniqueReports,
  verifiedReport,
} from "./reports";
import { save } from "./store";
import type { Data, Item } from "./model";

const reportLink =
  /impact report|sustainability report|annual report|trustees.{0,3} report|esg report|impact-report|sustainability-report|annual-report/i;
const indexLink =
  /\/impact\b|\/sustainability\b|\/publications\b|\/news\b|\/reports\b/i;

async function inspect(url: string, signal: AbortSignal) {
  try {
    const result = await publicFetch(url, 12 * 1024 * 1024, 0, true, signal);
    return result.status === 200 ? result : null;
  } catch {
    return null;
  }
}

async function research(org: string, roots: string[]) {
  const signal = AbortSignal.timeout(52000);
  const records = uniqueReports(
    await query<Item>(
      "select * from director.bi_records where org=$1 and kind='report'",
      [org],
    ),
  );
  const visited = new Set<string>();
  const candidates = new Map<
    string,
    { url: string; title: string; source: string }
  >();
  const pages = new Set<string>();
  let accessible = 0;
  async function scan(url: string) {
    if (visited.has(url)) return;
    visited.add(url);
    const resource = await inspect(url, signal);
    if (!resource) return;
    accessible++;
    if (!resource.type.includes("html")) return;
    const $ = load(resource.bytes.toString());
    $("a[href]").each((_, anchor) => {
      try {
        const link = publicUrl(
          new URL($(anchor).attr("href")!, resource.url).href,
        );
        const title = $(anchor).text().replace(/\s+/g, " ").trim();
        if (reportLink.test(title + " " + link.pathname)) {
          candidates.set(link.href, {
            url: link.href,
            title,
            source: resource.url,
          });
        } else if (
          indexLink.test(link.pathname) &&
          link.hostname === new URL(resource.url).hostname
        ) {
          pages.add(link.href);
        }
      } catch {
        // Skip external schemes and malformed links.
      }
    });
  }
  await Promise.all(roots.map(scan));
  await Promise.all([...pages].slice(0, 4).map(scan));

  const outcomes = await Promise.all(
    [...candidates.values()].slice(0, 6).map(async (item) => {
      if (records.some((r) => samePublication(r.data, { url: item.url })))
        return "known";
      const result = await inspect(item.url, signal);
      if (!result) return "unavailable";
      const isPdf = result.bytes.subarray(0, 5).toString() === "%PDF-";
      const data: Data = {
        name:
          item.title.slice(0, 200) ||
          new URL(result.url).pathname.split("/").at(-1)?.slice(0, 200) ||
          "Report source",
        url: item.url,
        type: reportTypes[5],
        verification: "Unverified",
        accessibility: "Unknown",
        verified: new Date().toISOString().slice(0, 10),
        methodology:
          "Public source retrieved. Inspect the reporting period, publisher and contents before classifying this publication.",
      };
      if (isPdf) {
        data.originalUrl = result.url;
        data.format = "PDF";
        data.fingerprint = createHash("sha256")
          .update(result.bytes)
          .digest("hex");
      }
      try {
        await save("agent:scheduled-report-research", {
          kind: "report",
          org,
          data,
          source: item.source,
          confidence: 65,
          request: randomUUID(),
        });
        return "added";
      } catch (error) {
        if (error instanceof AppError && error.status === 409) return "known";
        throw error;
      }
    }),
  );
  const originalChecks = await Promise.all(
    records
      .filter((r) => r.data.originalUrl)
      .slice(0, 4)
      .map(async (r) => ({
        id: r.id,
        accessible: !!(await inspect(reportSource(r.data), signal)),
      })),
  );
  const found = records.some(
    (r) =>
      verifiedReport(r.data) &&
      r.data.accessibility === "Accessible" &&
      r.data.type !== reportTypes[4],
  );
  return {
    status: found
      ? "Found"
      : candidates.size || records.length
        ? "Partial"
        : accessible
          ? "Empty"
          : "Blocked",
    detail: {
      checkedSources: [...visited],
      additions: outcomes.filter((value) => value === "added").length,
      originalChecks,
      note: accessible
        ? "Bounded public website and directory search. Candidates need content verification. A no-result pass covers the checked sources."
        : "No public starting source was accessible. Check the website or directory manually.",
    },
  };
}

export async function runReportResearch() {
  // Claim work in one statement. A lease survives timeouts and permits retry.
  const jobs = await query<{
    org: string;
    website?: string;
    directory?: string;
    lease: string;
  }>(`
    with due as (
      select o.id as org, o.data->>'website' website, o.data->>'directory' directory
      from director.bi_records o
      left join director.bi_work w on w.org=o.id and w.stream='Reports'
      where o.kind='organisation'
        and coalesce(o.data->>'stage','') <> 'Do not contact'
        and (w.detail->>'reportLeaseUntil' is null or (w.detail->>'reportLeaseUntil')::timestamptz < now())
        and (w.detail->>'reportPass' is null or (w.detail->>'reportPass')::timestamptz < now() -
          case w.status when 'Blocked' then interval '30 days' when 'Partial' then interval '30 days' else interval '90 days' end)
      order by w.detail->>'reportPass' nulls first,
        case when w.status='Found' then 0 when o.data->>'region'='South West' then 1 else 2 end, o.id
      limit 4
    ), claim as (
      insert into director.bi_work(org,stream,detail)
      select org, 'Reports', jsonb_build_object('reportLeaseUntil',now() + interval '10 minutes') from due
      on conflict(org,stream) do update set detail=director.bi_work.detail||excluded.detail
      where director.bi_work.detail->>'reportLeaseUntil' is null
        or (director.bi_work.detail->>'reportLeaseUntil')::timestamptz < now()
      returning org, detail->>'reportLeaseUntil' as lease
    )
    select due.*,claim.lease from due join claim using(org)`);
  const results = await Promise.allSettled(
    jobs.map(async (job) => {
      const result = await research(job.org, [
        ...new Set(
          [job.website, job.directory].filter(
            (value): value is string => !!value,
          ),
        ),
      ]);
      await query(
        `update director.bi_work
      set status=case when status='Found' and $3 <> 'Found' and checked > now() - interval '3 minutes' then status else $3 end,
      checked=now(),detail=(detail-'reportLeaseUntil')||$4::jsonb||jsonb_build_object('reportPass',now())
      where org=$1 and stream='Reports' and detail->>'reportLeaseUntil'=$2`,
        [job.org, job.lease, result.status, JSON.stringify(result.detail)],
      );
    }),
  );
  return {
    checked: results.filter((job) => job.status === "fulfilled").length,
    retry: results.filter((job) => job.status === "rejected").length,
  };
}
