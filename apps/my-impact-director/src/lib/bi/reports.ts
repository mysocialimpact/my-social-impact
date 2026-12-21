import { MAX_FILE, MAX_PAGES } from "../file-limits";
import type { Data, Item } from "./model";

export const reportTypes = [
  "Dedicated impact report",
  "Integrated annual and impact report",
  "Trustees' annual report",
  "Other annual or sustainability report",
  "Impact webpage or article",
  "Unverified potential impact report",
] as const;
export const reportFormats = [
  "PDF",
  "Structured digital or HTML report",
  "Embedded report images",
  "Interactive online report",
  "Other document format",
] as const;
export const reportVerification = ["Verified", "Unverified"];
export const reportAccess = [
  "Accessible",
  "Inaccessible",
  "Incomplete",
  "Unknown",
];

export const reportType = (d: Data) =>
  reportTypes.find((type) => type === d.type) || reportTypes[5];
export function reportYear(d: Data) {
  const shortRange = d.period?.match(
    /((?:19|20)\d{2})\s*[–/-]\s*(\d{2})(?!\d)/,
  );
  if (shortRange && !/^\d{4}-\d{2}-\d{2}$/.test(d.period)) {
    const first = Number(shortRange[1]);
    const end = Math.floor(first / 100) * 100 + Number(shortRange[2]);
    if (end >= first && end <= first + 20) return String(end);
  }
  return (
    d.period?.match(/(?:19|20)\d{2}/g)?.at(-1) || d.published?.slice(0, 4) || ""
  );
}
export const reportSource = (d: Data) => d.originalUrl || d.url;
export const verifiedReport = (d: Data) =>
  d.verification === "Verified" &&
  !!d.verified &&
  reportType(d) !== reportTypes[5];
export const genuineImpactReport = (d: Data) =>
  verifiedReport(d) &&
  (reportType(d) === reportTypes[0] || reportType(d) === reportTypes[1]);
export const accessibleImpactReport = (d: Data) =>
  genuineImpactReport(d) && d.accessibility === "Accessible";
export const digitalReport = (d: Data) =>
  accessibleImpactReport(d) &&
  reportFormats.slice(1, 4).some((format) => format === d.format);
const overReviewLimit = (d: Data) =>
  Number(d.pageCount) > MAX_PAGES || Number(d.fileBytes) > MAX_FILE;
export const readyReport = (d: Data) =>
  verifiedReport(d) &&
  d.accessibility === "Accessible" &&
  d.format === "PDF" &&
  !!d.originalUrl &&
  !d.reportId &&
  !d.duplicateOf &&
  !overReviewLimit(d) &&
  [reportTypes[0], reportTypes[1], reportTypes[3]].some(
    (type) => type === reportType(d),
  );
export function reviewReadiness(d: Data) {
  if (d.reviewStatus === "Reviewed") return "Already reviewed";
  if (d.reportId) return d.reviewStatus || "Review linked";
  if (!verifiedReport(d)) return "Investigate source";
  if (readyReport(d)) return "Ready for review";
  if (overReviewLimit(d)) return "Needs smaller review copy";
  if (reportType(d) === reportTypes[4]) return "Article";
  if (reportType(d) === reportTypes[2] && d.accessibility === "Accessible")
    return "Statutory review needed";
  return "Requires original document";
}

function canonicalSource(d: Data) {
  try {
    const url = new URL(reportSource(d));
    if (d.format === "PDF" || /\.pdf$/i.test(url.pathname)) url.hash = "";
    for (const name of [...url.searchParams.keys()]) {
      if (/^(utm_.+|fbclid|gclid)$/i.test(name)) url.searchParams.delete(name);
    }
    url.searchParams.sort();
    return (
      url.hostname.toLowerCase() +
      url.pathname.replace(/\/$/, "") +
      url.search +
      url.hash
    );
  } catch {
    return "";
  }
}

export function samePublication(a: Data, b: Data) {
  const source = canonicalSource(a);
  return !!(
    (a.fingerprint && a.fingerprint === b.fingerprint) ||
    (source && source === canonicalSource(b))
  );
}

export function uniqueReports(records: Item[]) {
  const preference = (d: Data) =>
    Number(!!d.reportId) * 4 +
    Number(verifiedReport(d)) * 2 +
    Number(d.accessibility === "Accessible");
  const ids = new Set(records.map((r) => r.id));
  const unique: Item[] = [];
  const ranked = [...records].sort(
    (a, b) =>
      preference(b.data) - preference(a.data) || a.id.localeCompare(b.id),
  );
  for (const r of ranked) {
    if (
      r.data.duplicateOf &&
      r.data.duplicateOf !== r.id &&
      ids.has(r.data.duplicateOf)
    )
      continue;
    if (!unique.some((existing) => samePublication(existing.data, r.data)))
      unique.push(r);
  }
  return unique.sort(
    (a, b) =>
      reportYear(b.data).localeCompare(reportYear(a.data)) ||
      (b.data.published || "").localeCompare(a.data.published || "") ||
      a.data.name.localeCompare(b.data.name),
  );
}
