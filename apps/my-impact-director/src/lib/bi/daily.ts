import { accessibleImpactReport } from "./reports";
import { channel, linkedin, type Item, type Opportunity } from "./model";
import { lead, type Place } from "./mission";
import { profileKey } from "./network";
import { outreachTypes } from "./capital";

export const dailyLimit = 5;
const replyStages = ["Meeting arranged", "Opportunity", "Customer"];
const warmTypes = [
  "Existing",
  "Mutual correspondence",
  "Introduction",
  "Meeting",
  "Interest",
  "Collaboration",
  "Goodwill",
];

export function datedAfter(date: string, days: number) {
  const value = new Date(date + "T00:00:00Z");
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

function sourceLink(value: string | undefined, host: string) {
  if (!value || !URL.canParse(value)) return undefined;
  const url = new URL(value);
  if (url.origin === "https://" + host && !url.username && !url.password)
    return value;
}

export function dailyQueue(
  rows: Opportunity[],
  places: Place[],
  choices: Map<string, string>,
  today: string,
  matchesView: (o: Opportunity) => boolean = () => true,
) {
  const paid = new Set(places.map((p) => p.org));
  const touches = rows
    .flatMap((o) => o.rel)
    .filter(
      (event) =>
        outreachTypes.includes(event.data.type) &&
        event.data.lastContact === today,
    );
  const candidates = rows.flatMap((o) => {
    if (
      paid.has(o.org.id) ||
      choices.has(o.org.id) ||
      lead(o).paused ||
      (o.policy.snoozeUntil && o.policy.snoozeUntil > today) ||
      (o.policy.retainUntil && o.policy.retainUntil < today) ||
      !matchesView(o)
    )
      return [];

    const candidates = o.people.flatMap((person) => {
      const events = o.rel.filter((x) => x.person === person.id);
      const newest = events[0];
      const lastStage = events.find((x) => x.data.stage)?.data.stage;
      if (
        lastStage === "Do not contact" ||
        lastStage === "Not currently interested"
      )
        return [];
      const drafts = o.children.filter(
        (x) => x.kind === "draft" && x.person === person.id,
      );
      const draft = drafts.find(
        (x) =>
          !x.data.sent &&
          !x.data.campaign &&
          ["Draft prepared", "Approved"].includes(x.data.stage),
      );
      if (drafts.some((x) => !x.data.sent && x !== draft)) return [];
      const sent = drafts
        .filter((x) => x.data.sent)
        .sort((a, b) => b.data.sent.localeCompare(a.data.sent))[0];
      const priorSend =
        sent && (!newest || sent.data.sent > newest.created) ? sent : undefined;
      const dueDate = (priorSend || newest)?.data.followUp;
      const due = Boolean(dueDate && dueDate <= today);
      const inbound =
        lastStage === "Replied" ||
        (priorSend?.data.replied && !replyStages.includes(o.latest.stage));
      const reply =
        !!inbound &&
        !events.some(
          (x) =>
            outreachTypes.includes(x.data.type) &&
            x.data.lastContact >=
              (
                priorSend?.data.replied ||
                newest?.data.lastContact ||
                newest?.created?.slice(0, 10) ||
                today
              ).slice(0, 10),
        );
      if (touches.some((x) => x.org === o.org.id || x.person === person.id))
        return [];
      if (
        !reply &&
        !due &&
        (priorSend ||
          (newest && outreachTypes.includes(newest.data.type)) ||
          replyStages.includes(lastStage || ""))
      )
        return [];

      const evidence = events.find(
        (x) =>
          warmTypes.includes(x.data.type) ||
          x.data.stage === "Replied" ||
          x.data.linkedinStatus === "Connected",
      );
      if (!evidence && !reply) return [];
      const gmail = events
        .map((x) => sourceLink(x.data.thread, "mail.google.com"))
        .find(Boolean);
      const linkedinThread = events
        .map((x) => sourceLink(x.data.thread, "www.linkedin.com"))
        .find((x) => x && new URL(x).pathname.startsWith("/messaging/"));
      const linkedinProfile = profileKey(person.data.linkedin)
        ? person.data.linkedin
        : undefined;
      const connected = linkedin(events, person.id) === "Connected";
      const route = channel(o, person);
      const method =
        gmail || (route.direct && o.ready && !linkedinThread)
          ? "Email"
          : linkedinThread || (connected && linkedinProfile)
            ? "LinkedIn"
            : route.direct
              ? "Email"
              : "";
      if (!method) return [];
      const deal = lead(o);
      const candidate = deal.report;
      const report =
        candidate &&
        (accessibleImpactReport(candidate.data) ||
          candidate.data.reviewStatus === "Reviewed")
          ? candidate
          : undefined;
      const reason = reply
        ? "Reply to an existing conversation"
        : due
          ? "Follow-up due " + dueDate
          : draft
            ? "Personalised draft ready to review"
            : report?.data.reviewStatus === "Reviewed"
              ? "Private review available"
              : o.recentReport && report
                ? "Recent impact report"
                : o.recentlyCertified
                  ? "First B Corp certification"
                  : report
                    ? "Published report offers a reason to reconnect"
                    : "Reconnect through an existing relationship";
      const last = events.find((x) => x.data.lastContact)?.data.lastContact;
      const rank =
        (reply ? 5000 : due ? 4000 : draft ? 3000 : report ? 2000 : 1000) +
        (o.individual.find((x) => x.p.id === person.id)?.score || 0);
      return [
        {
          o,
          person,
          draft,
          evidence,
          gmail,
          linkedinThread,
          linkedinProfile,
          method,
          direct: route.direct ? route.email : undefined,
          reason,
          report,
          rank,
          last,
          next: events.find((x) => x.data.nextAction)?.data.nextAction,
          reply,
          due,
        },
      ];
    });
    return candidates.sort((a, b) => b.rank - a.rank).slice(0, 1);
  });
  const profiles = new Set<string>();
  const emails = new Set<string>();
  for (const touch of touches) {
    const person = rows
      .find((o) => o.org.id === touch.org)
      ?.people.find((p) => p.id === touch.person);
    const profile = profileKey(person?.data.linkedin);
    if (profile) profiles.add(profile);
    if (person?.data.email) emails.add(person.data.email.toLowerCase());
  }
  const actions = candidates
    .sort(
      (a, b) =>
        b.rank - a.rank || a.person.data.name.localeCompare(b.person.data.name),
    )
    .filter((x) => {
      const profile = profileKey(x.person.data.linkedin);
      const email = x.direct?.toLowerCase();
      if ((profile && profiles.has(profile)) || (email && emails.has(email)))
        return false;
      if (profile) profiles.add(profile);
      if (email) emails.add(email);
      return true;
    });
  return {
    actions: actions.slice(0, Math.max(0, dailyLimit - touches.length)),
    touches,
    eligible: actions.length,
  };
}

export type DailyAction = ReturnType<typeof dailyQueue>["actions"][number];

export function linkedinNote(action: DailyAction) {
  const first = action.person.data.name.trim().split(/\s+/)[0];
  if (action.draft) return action.draft.data.body;
  if (action.reply)
    return (
      "Hi " +
      first +
      ", thanks for getting back to me. I'd be happy to pick up our conversation."
    );
  if (action.report && accessibleImpactReport(action.report.data))
    return (
      "Hi " +
      first +
      ", good to reconnect. I came across " +
      action.report.data.name +
      (action.report.data.period
        ? " (" + action.report.data.period + ")"
        : "") +
      " and wondered if you'd be open to comparing notes on how you tell the impact story."
    );
  return (
    "Hi " +
    first +
    ", good to reconnect. How are things going with your impact work at " +
    action.o.org.data.name +
    "?"
  );
}

export function commercialActivity(
  rows: Opportunity[],
  places: Place[],
  today: string,
) {
  const from = datedAfter(today, -29);
  const engaged = new Map<
    string,
    { first: string; replied: boolean; warm: boolean }
  >();
  for (const o of rows) {
    const sent = [
      ...o.children
        .filter((x) => x.kind === "draft" && x.data.sent)
        .map((x) => x.data.sent.slice(0, 10)),
      ...o.rel
        .filter((x) => outreachTypes.includes(x.data.type))
        .map((x) => x.data.lastContact),
    ]
      .filter((date) => date && date >= from && date <= today)
      .sort();
    const first = sent[0];
    if (!first) continue;
    const replied =
      o.children.some(
        (x) => x.kind === "draft" && x.data.replied?.slice(0, 10) >= first,
      ) ||
      o.rel.some(
        (x) =>
          x.data.stage === "Replied" &&
          (x.data.lastContact || x.created.slice(0, 10)) >= first,
      );
    const warm = o.rel.some(
      (x) =>
        (x.data.lastContact || x.created.slice(0, 10)) < first &&
        (warmTypes.includes(x.data.type) ||
          x.data.linkedinStatus === "Connected"),
    );
    engaged.set(o.org.id, { first, replied, warm });
  }
  const converted = new Set(
    places.flatMap((p) => {
      const outreach = p.org && engaged.get(p.org);
      return p.org && outreach && p.paid.slice(0, 10) >= outreach.first
        ? [p.org]
        : [];
    }),
  );
  return {
    contacted: engaged.size,
    replied: [...engaged.values()].filter((x) => x.replied).length,
    converted: converted.size,
    warmConverted: [...converted].filter((id) => engaged.get(id)?.warm).length,
  };
}
