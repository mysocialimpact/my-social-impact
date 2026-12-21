import { accessibleImpactReport, verifiedReport } from "./reports";
import { channel, type Opportunity, type Item } from "./model";
export type Place = {
  place: number;
  organisation: string;
  paid: string;
  pence: number;
  booked: boolean;
  ready: boolean;
  slot: string | null;
  held: string | null;
  org: string | null;
  person: string | null;
  report: string | null;
  revision: number;
};
export type Library = {
  id: string;
  title: string;
  organisation: string;
  reporting_period: string;
  source_url: string;
};
export type Mission = {
  places: Place[];
  library: Library[];
  observations: { org: string; n: number }[];
};
export type Evidence = {
  observation: string;
  source: string;
  observed: string;
  category: string;
  confidence: number;
  facts: Record<string, string>;
};
export function totals(places: Place[]) {
  return {
    paid: places.length,
    revenue: places.reduce((n, p) => n + p.pence, 0) / 100,
    booked: places.filter((p) => p.booked).length,
    held: places.filter((p) => p.held).length,
  };
}
export function lead(o: Opportunity, place?: Place) {
  const paused =
    o.held ||
    o.org.blocked ||
    ["Do not contact", "Not currently interested"].includes(o.latest.stage);
  const pending = o.children.find((x) => x.kind === "draft" && !x.data.sent);
  const person =
    o.people.find((p) => p.id === (place?.person || pending?.person)) ||
    o.individual
      .filter((i) => o.people.includes(i.p) && i.score !== null)
      .sort(
        (a, b) =>
          Number(channel(o, b.p).direct) - Number(channel(o, a.p).direct) ||
          b.score! - a.score!,
      )[0]?.p ||
    o.person;
  const report =
    o.reports.find((x) => x.id === place?.report) ||
    o.reports.find((x) => x.data.reviewStatus === "Reviewed") ||
    o.reports.find((x) => accessibleImpactReport(x.data)) ||
    o.reports.find((x) => x.data.reviewStatus) ||
    o.reports[0];
  const reviewed = report?.data.reviewStatus === "Reviewed";
  const stage = place
    ? place.held
      ? "Met"
      : place.booked
        ? "Booked"
        : "Paid"
    : paused
      ? "On hold"
      : o.replied
        ? "Replied"
        : pending
          ? "Drafts"
          : o.contacted
            ? "Sent"
            : reviewed
              ? "Reviewed"
              : report
                ? "Reports"
                : "Discover";
  const action = place
    ? place.held
      ? "Review meeting"
      : place.booked
        ? "Confirm attendance"
        : place.ready
          ? "Await booking"
          : "Assessments pending"
    : paused
      ? "Monitor only"
      : pending
        ? pending.data.stage === "Draft prepared"
          ? "Review draft"
          : pending.data.stage
        : o.due
          ? "Follow up"
          : o.replied
            ? "Read reply"
            : o.contacted
              ? "Check thread"
              : !report
                ? "Find report"
                : !report.data.reviewStatus
                  ? "Inspect report"
                  : !reviewed
                    ? "Link review"
                    : !person
                      ? "Find contact"
                      : "Prepare draft";
  return {
    stage,
    paused,
    person,
    report,
    pending,
    reviewed,
    action,
    place,
    rank:
      (paused ? -100000 : 0) +
      (place ? 20000 : 0) +
      (o.warm ? 10000 : 0) +
      (o.linked ? 250 : 0) +
      (o.warm &&
      report &&
      accessibleImpactReport(report.data) &&
      person &&
      channel(o, person).direct
        ? 3500
        : 0) +
      (o.due ? 3000 : 0) +
      (o.replied ? 2000 : 0) +
      (pending ? 1000 : 0) +
      (reviewed
        ? 700
        : report && accessibleImpactReport(report.data)
          ? 400
          : 0) +
      (o.capitalScore || 0) +
      o.score,
  };
}
function reviewedOpener(data: Item["data"]) {
  return data.reviewStatus === "Reviewed" ? data.opener?.trim() : undefined;
}
export function missionNote(o: Opportunity, p: Item, report: Item) {
  const name = p.data.name.replace(/^Dr\.? /, "").split(" ")[0];
  const verified = verifiedReport(report.data);
  const line = reviewedOpener(report.data);
  if (!verified)
    return {
      subject: "Impact reporting at " + o.org.data.name,
      body:
        "Hi " +
        name +
        ",\n\nDo you have a current impact report you could share?\n\nThanks,\nMarcus",
    };
  return {
    subject: "A question about " + report.data.name,
    body:
      "Hi " +
      name +
      ",\n\n" +
      (line ||
        "I came across " +
          report.data.name +
          (report.data.period ? " (" + report.data.period + ")" : "") +
          ". Which part of the story would you most like readers to understand better?") +
      "\n\nWould a second perspective on the report be useful? My Impact Director’s £29 review covers the evidence, claims and design. For the first 50 eligible organisations it also includes 30 minutes with me to work through the findings.\n\nhttps://www.myimpactdirector.com/founding-50\n\nMarcus Warry\nThe Ideas Shed · My Impact Director\nIf you’d prefer no further messages, please reply to let me know.",
  };
}
