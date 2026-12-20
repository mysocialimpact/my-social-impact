import test from "node:test";
import assert from "node:assert/strict";
import { capital, changes } from "../src/lib/bi/capital";
import {
  analyse,
  certificationPrompt,
  type Item,
  type Data,
} from "../src/lib/bi/model";
import { matches } from "../src/lib/bi/views";
const now = Date.parse("2026-12-20");
function row(kind: string, data: Data): Item {
  return {
    kind,
    data,
    id: kind,
    created: "2026-12-20",
    updated: "2026-12-20",
    revision: 1,
    evidence: {},
  };
}
const rel = (data: Data) => row("relationship", data);
test("research and outbound activity never create relationship capital", () => {
  assert.equal(
    capital(
      [
        row("draft", { sent: "2026-12-19" }),
        row("progress", { status: "Complete" }),
        rel({ type: "Email", stage: "Contacted", lastContact: "2026-12-19" }),
        rel({ linkedinStatus: "Not connected" }),
      ],
      now,
    ).score,
    null,
  );
  assert.equal(capital([rel({ type: "Commitment missed" })], now).score, 0);
});
test("drift and reliability change with evidence and duplicate facts do not stack", () => {
  const met = rel({ type: "Meeting", lastContact: "2026-03-01" });
  const fulfilled = rel({ type: "Commitment kept", lastContact: "2026-12-18" });
  const drift = capital([met], now),
    reactivated = capital([met, fulfilled, fulfilled], now);
  assert(drift.attention && drift.dimensions.drift < 0);
  assert.equal(reactivated.dimensions.reliability, 10);
  const events = changes(
    [drift, reactivated].map((e, i) => ({
      id: String(i),
      person: "a",
      at: "2026-12-20",
      ...e,
      reason: "Added",
    })),
  );
  assert(events[1].reactivated && events[1].total === reactivated.score);
});
test("former and recent certification drive distinct, non-presumptive messages", () => {
  const first = row("organisation", {
    name: "Example",
    certifiedSince: "2026-12-11",
    certification: "Certified",
  });
  const recent = analyse(first, [], undefined, now);
  assert(matches(recent, { firstCertification: "Last 30 days" }));
  assert.match(certificationPrompt(recent), /Congratulations/);
  first.data.certification = "Former";
  const former = analyse(first, [], undefined, now);
  assert.equal(former.recentlyCertified, false);
  assert.match(certificationPrompt(former), /learned/);
  assert(!matches(former, { firstCertification: "Last 30 days" }));
});
