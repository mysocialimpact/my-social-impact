import assert from "node:assert/strict";
import test from "node:test";
import {
  analyse,
  defaults,
  sizes,
  type Item,
  type Data,
  introduction,
} from "../src/lib/bi/model";
import { matches } from "../src/lib/bi/views";
import { tables } from "../src/lib/bi/sheets";
import { settings } from "../src/lib/bi/store";
const now = Date.parse("2026-11-01");
function record(kind: string, data: Data): Item {
  return {
    id: kind,
    kind,
    org: kind === "organisation" ? undefined : "organisation",
    data,
    created: "2026-11-01",
    updated: "2026-11-01",
    revision: 1,
    evidence: {},
  };
}
const org = record("organisation", {
  country: "United Kingdom",
  region: "South West",
  connection: "Supply chain",
  africaCountries: "Kenya",
  name: "Test fixture",
});
const person = record("person", {
  name: "Contact",
  email: "qa@example.invalid",
  emailSource: "https://example.invalid",
  emailStatus: "Verified public",
  verified: "2026-10-01",
  relevance: "Decision-maker",
});
test("employee and currency bands retain missing data and boundaries", () => {
  assert.deepEqual(sizes({}), { employees: "Unknown", turnover: "Unknown" });
  assert.deepEqual(sizes({ employees: "10", turnover: "0", currency: "GBP" }), {
    employees: "10–49",
    turnover: "Under £1m",
  });
  assert.equal(
    sizes({ turnover: "2000000", currency: "USD", rateToGBP: "0.5" }).turnover,
    "Unknown",
  );
  assert.equal(
    sizes({
      turnover: "2000000",
      currency: "USD",
      rateToGBP: "0.5",
      conversionDate: "2026-11-01",
    }).turnover,
    "£1–5m",
  );
});
test("warming a lead changes rank independently of verified contact and readiness", () => {
  const cold = analyse(org, [person]),
    warm = analyse(org, [
      person,
      {
        ...record("relationship", {
          type: "Existing",
          linkedinStatus: "Connected",
        }),
        person: person.id,
      },
    ]);
  assert(warm.score > cold.score && warm.linked && warm.email && !warm.ready);
  assert(
    matches(warm, {
      region: "South West",
      connections: "UK–Africa",
      africaCountries: "Kenya",
      email: "Decision-maker",
      linkedin: "Connected",
    }),
  );
  assert(!matches(warm, { region: "London" }));
  assert(
    !analyse(org, [
      record("person", { ...person.data, emailStatus: "Inferred" }),
    ]).email,
  );
  assert(
    !settings.safeParse({
      ...defaults,
      timing: 0,
      commercial: 0,
      relationship: 0,
    }).success,
  );
});
test("only current and unused triggers supply timely openers", () => {
  const t = record("trigger", {
    published: "2026-11-01",
    expires: "2026-11-30",
    name: "Test",
    urgency: "High",
    read: "Yes",
    opener: "Specific question",
  });
  const live = analyse(org, [t], defaults, now);
  assert.equal(live.timing, 100);
  assert(introduction(live, person).body.includes("Specific question"));
  assert.equal(analyse(org, [t], defaults, Date.parse("2026-12-01")).timing, 0);
  t.data.used = "Yes";
  assert.equal(analyse(org, [t], defaults, now).timing, 0);
});
test("private working projection omits correspondence and direct identifiers", () => {
  const view = tables([
    org,
    person,
    record("relationship", { thread: "private", type: "Existing" }),
    record("draft", { body: "private" }),
  ]);
  assert.equal(Object.keys(view).length, 8);
  assert(!JSON.stringify(view).match(/private|qa@example.invalid/));
});
