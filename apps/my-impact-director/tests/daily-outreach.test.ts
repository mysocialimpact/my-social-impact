import assert from "node:assert/strict";
import test from "node:test";
import {
  commercialActivity,
  dailyQueue,
  datedAfter,
} from "../src/lib/bi/daily";
import { analyse, type Data, type Item } from "../src/lib/bi/model";

const today = "2026-12-21";
const old = "2026-12-01";
function record(
  kind: string,
  id: string,
  data: Data,
  person?: string,
  created = old,
): Item {
  return {
    kind,
    id,
    data,
    person,
    created,
    updated: created,
    evidence: {},
    revision: 1,
  };
}
function org(
  id: string,
  contact: Data = {},
  evidence: Data = {},
  extra: Item[] = [],
) {
  const person = record("person", id + "-person", { name: id, ...contact });
  const event = record(
    "relationship",
    id + "-evidence",
    {
      type: "Mutual correspondence",
      lastContact: old,
      thread: "https://mail.google.com/mail/u/0/#all/example",
      ...evidence,
    },
    person.id,
  );
  return analyse(
    record("organisation", id, { name: id }),
    [person, event, ...extra],
    undefined,
    Date.parse(today),
  );
}
const queue = (rows: ReturnType<typeof org>[]) =>
  dailyQueue(rows, [], new Map(), today);

test("daily queue ranks replies, due follow-ups and real warm evidence, with at most five suggestions", () => {
  const result = queue([
    org("Zoe"),
    org("First", {}, { stage: "Replied" }),
    org("Due", {}, { followUp: today }),
    org("Bob"),
    org("Cam"),
    org("Dina"),
    org("Cold", {}, { type: "Email" }),
  ]);
  assert.deepEqual(
    result.actions.slice(0, 2).map((x) => x.o.org.id),
    ["First", "Due"],
  );
  assert.equal(result.actions.length, 5);
  assert.equal(result.eligible, 6);
});

test("the queue prefers prior correspondence and needs current evidence for a connection-only suggestion", () => {
  const linked = { linkedin: "https://www.linkedin.com/in/alex" };
  const email = org("Email", linked, { linkedinStatus: "Connected" });
  const current = org("Current", linked, {
    type: "",
    thread: "",
    linkedinStatus: "Connected",
  });
  const history = org("History", linked, {
    type: "",
    thread: "",
    linkedinStatus: "Historical",
  });
  assert.equal(queue([email]).actions[0].method, "Email");
  assert.equal(queue([current]).actions[0].method, "LinkedIn");
  assert.equal(queue([history]).actions.length, 0);
  assert.equal(queue([current, email]).actions.length, 1);
});

test("holds, snoozes, unverified routes and new outbound activity suppress suggestions without adding capital", () => {
  const touch = record(
    "relationship",
    "sent",
    {
      type: "Founder email sent",
      stage: "Contacted",
      lastContact: today,
      followUp: datedAfter(today, 7),
    },
    "Sent-person",
    today,
  );
  const sent = org("Sent", {}, {}, [touch]);
  const later = org("Snoozed", {}, {}, [
    record("policy", "policy", { snoozeUntil: datedAfter(today, 2) }),
  ]);
  const held = org("Hold", {}, { hold: "Yes" });
  const decline = org("Declined", {}, { stage: "Not currently interested" });
  const unverified = org(
    "Unverified",
    { email: "guess@example.org", emailStatus: "Inferred" },
    { thread: "" },
  );
  const ready = org("After snooze", {}, {}, [
    record("policy", "expired", { snoozeUntil: today }),
  ]);
  assert.equal(sent.capitalScore, org("Sent").capitalScore);
  const result = queue([sent, later, held, decline, unverified, ready]);
  assert.deepEqual(
    result.actions.map((x) => x.o.org.id),
    ["After snooze"],
  );
  assert.equal(result.touches.length, 1);
});

test("conversion uses qualifying paid places linked to organisations contacted in the period", () => {
  const touch = record(
    "relationship",
    "touch",
    {
      type: "Founder email sent",
      lastContact: "2026-12-12",
      stage: "Contacted",
    },
    "Warm-person",
    "2026-12-12",
  );
  const reply = record(
    "relationship",
    "reply",
    {
      stage: "Replied",
      lastContact: "2026-12-15",
    },
    "Warm-person",
    "2026-12-15",
  );
  const warm = org("Warm", {}, {}, [touch, reply]);
  const paid = {
    organisation: "Warm",
    paid: "2026-12-20",
    pence: 2900,
    booked: false,
    ready: false,
    slot: null,
    held: null,
    person: null,
    report: null,
    revision: 1,
  };
  assert.deepEqual(
    commercialActivity(
      [warm],
      [
        { ...paid, place: 1, org: "Warm" },
        { ...paid, place: 2, org: null },
      ],
      today,
    ),
    { contacted: 1, replied: 1, converted: 1, warmConverted: 1 },
  );
  assert.equal(
    commercialActivity(
      [warm],
      [{ ...paid, place: 1, org: "Warm", paid: "2026-12-11" }],
      today,
    ).converted,
    0,
  );
});
