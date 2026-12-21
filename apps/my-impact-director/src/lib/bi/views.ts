import {
  accessibleImpactReport,
  digitalReport,
  readyReport,
  reportType,
  reportTypes,
  reportYear,
  reviewReadiness,
  verifiedReport,
} from "./reports";
import {
  channel,
  linkedin,
  type Opportunity as O,
  type Data,
  regions,
  bands,
  money,
  stages,
} from "./model";
export const filters: Record<string, string[]> = {
  country: [],
  region: regions.split("|"),
  county: [],
  town: [],
  industry: [],
  categories: [],
  size: [],
  employees: bands,
  turnover: money,
  certification: ["Certified", "Former", "Uncertain"],
  africaCountries: [],
  connections: ["UK–Africa"],
  relationship: ["Warm", "Unconfirmed", "Email"],
  linkedin: ["Connected", "Historical", "Not connected", "Unknown"],
  email: ["Correspondence", "Verified", "Decision-maker", "General", "Missing"],
  reports: ["Available", "Last 30 days", "Queued", "Reviewed", "Missing"],
  reportType: [...reportTypes],
  reportFormat: ["Digital impact reports"],
  reportVerification: ["Verified", "Unverified"],
  reportReadiness: [
    "Ready for review",
    "Needs smaller review copy",
    "Statutory review needed",
    "Requires original document",
    "Already reviewed",
    "Investigate source",
  ],
  latestReportingYear: [],
  news: ["Active", "Last 30 days"],
  minimumScore: [],
  stage: [...stages.split("|"), "Draft prepared", "Approved"],
  research: ["Incomplete", "Complete", "Blocked"],
  inactiveDays: [],
  capital: ["Unknown", "Developing", "Strong", "Needs attention"],
  readiness: ["Ready", "Needs work"],
  customers: ["Customers"],
  minCommercial: [],
  minResearch: [],
  contactRoute: ["Available", "Missing"],
  firstCertification: ["Last 30 days"],
};
export function matches(o: O, q: Data) {
  const d = o.org.data;
  return Object.entries(q).every(([key, value]) => {
    if (!value) return true;
    const contains = (s: string) =>
      s?.toLowerCase().includes(value.toLowerCase());
    switch (key) {
      case "capital":
        return value === "Unknown"
          ? o.capitalScore === null
          : value === "Needs attention"
            ? o.individual.some((x) => x.attention)
            : o.capitalScore !== null &&
              o.capitalScore >= 60 === (value === "Strong");
      case "readiness":
        return o.ready === (value === "Ready");
      case "customers":
        return o.customer;
      case "firstCertification":
        return o.recentlyCertified;
      case "minCommercial":
        return o.commercial >= +value;
      case "minResearch":
        return o.completeness >= +value;
      case "contactRoute":
        return (
          !!(
            o.email ||
            o.rel.some((x) => x.data.professionalEmail) ||
            d.businessEmail ||
            d.contactUrl ||
            o.people.some(
              (x) => x.data.phone || x.data.contactUrl || x.data.whatsapp,
            )
          ) ===
          (value === "Available")
        );
      case "county":
        return contains(d.county) || contains(d.headquarters);
      case "size":
        return contains(d.size) || contains(o.size.employees);
      case "search":
        return [o.org, ...o.children.filter((x) => x.kind !== "draft")].some(
          (x) => Object.values(x.data).some(contains),
        );
      case "connections":
        return o.africa;
      case "employees":
      case "turnover":
        return o.size[key] === value;
      case "relationship":
        return value === "Email"
          ? o.rel.some((x) =>
              ["Email", "Mutual correspondence"].includes(x.data.type),
            ) || o.replied
          : o.warm === (value === "Warm");
      case "linkedin":
        return (
          (!o.people.length && value === "Unknown") ||
          o.people.some((p) => linkedin(o.rel, p.id) === value)
        );
      case "email":
        return value === "Correspondence"
          ? o.rel.some((x) => !!x.data.professionalEmail)
          : value === "General"
            ? !!d.businessEmail
            : value === "Decision-maker"
              ? o.people.some(
                  (x) =>
                    x.data.relevance === "Decision-maker" &&
                    x.data.emailStatus === "Verified public" &&
                    x.data.email &&
                    x.data.verified &&
                    x.data.emailSource,
                )
              : value === "Verified"
                ? o.email
                : !o.email;
      case "reports":
        return value === "Available"
          ? !!o.reports.length
          : value === "Missing"
            ? !o.reports.length
            : value === "Last 30 days"
              ? o.recentReport
              : o.reports.some((x) => x.data.reviewStatus === value);
      case "reportType":
        return o.reports.some((r) => reportType(r.data) === value);
      case "reportFormat":
        return o.reports.some((r) => digitalReport(r.data));
      case "reportVerification":
        return o.reports.some(
          (r) => verifiedReport(r.data) === (value === "Verified"),
        );
      case "reportReadiness":
        return o.reports.some((r) => reviewReadiness(r.data) === value);
      case "latestReportingYear":
        return reportYear(o.reports[0]?.data || {}) === value.trim();
      case "news":
        return value === "Active"
          ? o.active.length > 0
          : o.active.some(
              (x) => Date.parse(x.data.published) > Date.now() - 2592000000,
            );
      case "minimumScore":
        return o.score >= Number(value);
      case "stage":
        return o.stage === value;
      case "research":
        return value === "Blocked"
          ? o.children.some((x) => x.data.status === "Blocked")
          : !!o.gaps.length === (value === "Incomplete");
      case "inactiveDays":
        return (
          !!o.latest.lastContact &&
          Date.parse(o.latest.lastContact) <
            Date.now() - 86400000 * Number(value)
        );
      case "certification":
        return (d.certification || "Uncertain") === value;
      default:
        return contains(d[key]);
    }
  });
}
export function metrics(rows: O[]) {
  const count = (fn: (o: O) => unknown) => rows.filter(fn).length;
  const certified = (o: O) => o.org.data.certification === "Certified";
  const reports = rows.flatMap((o) => o.reports);
  const counts: Record<string, number> = {
    Organisations: rows.length,
    "Certified B Corps": count(certified),
    "Warm relationships": count((o) => o.warm),
    "Ready for outreach": count((o) => o.ready),
    "East African B Corps": count((o) => o.ea && certified(o)),
    "South West B Corps": count((o) => o.sw && certified(o)),
    "UK–Africa": count((o) => o.africa),
    "Verified email": count((o) => o.email),
    "LinkedIn connections": count((o) => o.linked),
    "Unique publications and sources": reports.length,
    "Verified dedicated reports · organisations": count((o) =>
      o.reports.some(
        (r) =>
          accessibleImpactReport(r.data) &&
          reportType(r.data) === reportTypes[0],
      ),
    ),
    "Unique impact reports": reports.filter((r) =>
      accessibleImpactReport(r.data),
    ).length,
    "Digital impact reports": reports.filter((r) => digitalReport(r.data))
      .length,
    "Other impact-related publications": reports.filter(
      (r) => verifiedReport(r.data) && !accessibleImpactReport(r.data),
    ).length,
    "Ready for review": reports.filter((r) => readyReport(r.data)).length,
    "Sources to verify": reports.filter((r) => !verifiedReport(r.data)).length,
    "Qualified report opportunities": count(
      (o) =>
        !o.org.blocked &&
        o.reports.some((r) => accessibleImpactReport(r.data)) &&
        o.people.some(
          (p) => p.data.relevance === "Decision-maker" && channel(o, p).direct,
        ),
    ),
    Reviewed: reports.filter((x) => x.data.reviewStatus === "Reviewed").length,
    Contacted: count((o) => o.contacted),
    Replies: count((o) => o.replied),
    Meetings: count((o) => o.meeting),
    Customers: count((o) => o.customer),
  };
  for (const o of rows)
    for (const v of [
      o.org.data.country || "Country unknown",
      o.org.data.region,
    ].filter(Boolean))
      counts["Area · " + v] = (counts["Area · " + v] || 0) + 1;
  return counts;
}
export function analytics(rows: O[], dimension: string) {
  const groups = new Map<string, Set<O>>();
  for (const o of rows) {
    for (const draft of o.children.filter(
      (x) => x.kind === "draft" && x.data.sent,
    )) {
      const k = draft.data[dimension] || "Unknown";
      if (!groups.has(k)) groups.set(k, new Set());
      groups.get(k)!.add(o);
    }
  }
  return [...groups].map(([name, set]) => {
    const a = [...set],
      rate = (n: number) => Math.round((100 * n) / set.size) + "%";
    return {
      name,
      contacted: a.length,
      response: rate(a.filter((o) => o.replied).length),
      meetings: a.filter((o) => o.meeting).length,
      conversion: rate(a.filter((o) => o.customer).length),
    };
  });
}
