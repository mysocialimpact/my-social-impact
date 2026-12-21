import type { Item } from "./model";
export type Change = {
  id: string;
  person: string;
  score: number | null;
  dimensions: Record<string, number>;
  reason: string;
  record?: string;
  at: string;
};
const day = 86400000;
export const outreachTypes = [
  "Founder email sent",
  "Founder LinkedIn message sent",
];
export function capital(events: Item[], now = Date.now()) {
  const replies: Item[] = events
    .filter(
      (x) =>
        x.kind === "draft" &&
        x.data.sent &&
        x.data.replied > x.data.sent &&
        Date.parse(x.data.replied) <= now,
    )
    .map((x) => ({
      ...x,
      kind: "relationship",
      data: {
        type: "Email",
        stage: "Replied",
        lastContact: x.data.replied.slice(0, 10),
      },
    }));
  const facts = [...events, ...replies]
    .filter((x) => x.kind === "relationship")
    .sort((a, b) => Date.parse(b.created) - Date.parse(a.created));
  const types = new Set(facts.map((x) => x.data.type));
  const connected =
    facts.find(
      (x) => x.data.linkedinStatus && x.data.linkedinStatus !== "Unknown",
    )?.data.linkedinStatus === "Connected";
  if (facts.some((x) => x.data.introduction === "Confirmed"))
    types.add("Introduction");
  const reply = facts.some((x) => x.data.stage === "Replied");
  const mutual = types.has("Mutual correspondence");
  const correspondence = mutual || reply;
  const substantive =
    types.has("Meeting") ||
    types.has("Collaboration") ||
    types.has("Commitment kept") ||
    types.has("Introduction") ||
    types.has("Interest") ||
    types.has("Goodwill");
  const pastConnection = facts.some(
    (x) => x.data.linkedinStatus === "Historical",
  );
  const known =
    pastConnection ||
    connected ||
    reply ||
    substantive ||
    types.has("Existing") ||
    types.has("Commitment missed") ||
    types.has("Mutual correspondence") ||
    facts.some((x) => x.data.stage === "Customer");
  // A sent message, a mailbox match or a pending task alone is insufficient.
  const dates = facts
    .map((x) =>
      (!!x.data.type &&
        x.data.type !== "Commitment missed" &&
        !["Email", "Other", "Proposal", ...outreachTypes].includes(
          x.data.type,
        )) ||
      x.data.stage === "Replied"
        ? x.data.lastContact
        : "",
    )
    .map(Date.parse)
    .filter((t) => t <= now)
    .sort((a, b) => b - a);
  const age = dates.length ? Math.floor((now - dates[0]) / day) : null;
  const due = facts.find(
    (x) => x.data.followUp || x.data.type === "Commitment kept",
  )?.data.followUp;
  const overdue = !!due && due < new Date(now).toISOString().slice(0, 10);
  const strength = Math.min(
    40,
    (types.has("Existing") ? 18 : 0) +
      (connected ? 10 : pastConnection ? 8 : 0) +
      (mutual ? 28 : reply ? 22 : 0) +
      (types.has("Meeting") ? 14 : 0) +
      (types.has("Interest") ? 8 : 0) +
      (types.has("Goodwill") ? 8 : 0) +
      (types.has("Collaboration") ? 20 : 0) +
      (facts.some((x) => x.data.stage === "Customer") ? 20 : 0),
  );
  const momentum =
    age === null ? 0 : age < 15 ? 20 : age < 45 ? 14 : age < 90 ? 7 : 0;
  const context = Math.min(
    20,
    (correspondence ? 12 : 0) +
      (types.has("Introduction") ? 8 : 0) +
      (types.has("Collaboration") ? 12 : 0) +
      (types.has("Existing") ? 8 : 0) +
      (types.has("Meeting") ? 8 : 0) +
      (facts.some((x) => x.data.shared) ? 4 : 0),
  );
  const reliability =
    Math.min(
      20,
      10 *
        new Set(
          facts
            .filter(
              (x) =>
                x.data.type === "Commitment kept" &&
                x.data.lastContact &&
                Date.parse(x.data.lastContact) <= now,
            )
            .map((x) => x.data.lastContact),
        ).size,
    ) -
    (types.has("Commitment missed") ? 10 : 0) -
    (overdue ? 5 : 0);
  const inactivity =
    age === null ? 0 : age >= 365 ? -20 : age >= 180 ? -12 : age >= 90 ? -6 : 0;
  // Dormancy affects recency without erasing established shared history.
  const drift = Math.max(inactivity, -Math.floor(strength / 2));
  const dimensions = { strength, momentum, context, reliability, drift };
  return {
    score: known
      ? Math.max(
          0,
          Math.min(100, strength + momentum + context + reliability + drift),
        )
      : null,
    dimensions,
    age,
    overdue,
    attention: known && (overdue || drift < 0),
    reason: [
      ...new Set([
        ...types,
        connected
          ? "LinkedIn"
          : pastConnection
            ? "Historical LinkedIn connection"
            : "",
        reply ? "Reply" : "",
        overdue ? "Overdue follow-up" : "",
      ]),
    ]
      .filter(Boolean)
      .join(" · "),
  };
}
export function changes(history: Change[]) {
  const previous = new Map<string, Change>();
  let total = 0;
  return history.map((x) => {
    const prior = previous.get(x.person);
    const delta = (x.score || 0) - (prior?.score || 0);
    previous.set(x.person, x);
    total += delta;
    const reactivated =
      !!prior &&
      prior.dimensions.drift < 0 &&
      x.dimensions.momentum > 0 &&
      delta > 0 &&
      x.reason.startsWith("Added");
    return { ...x, total, delta, prior, reactivated };
  });
}
