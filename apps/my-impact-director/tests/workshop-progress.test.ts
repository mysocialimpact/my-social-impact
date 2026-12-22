import { test } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { workshopOwner } from "../src/lib/workshop-owner";
import {
  projectStage,
  recommendation,
  type ProjectRecord,
} from "../src/components/workshop/progress";
import { GET } from "../src/app/api/we-build/[service]/[action]/route";
import { safeReturnPath } from "../src/lib/return-path";

test("derived ownership is stable, distinct, and never based on a client email", () => {
  const secret = "test-only";
  assert.match(workshopOwner("a", secret), /^[a-f0-9]{64}$/);
  assert.equal(workshopOwner("a", secret), workshopOwner("a", secret));
  assert.notEqual(workshopOwner("a", secret), workshopOwner("b", secret));
  assert.throws(() => workshopOwner("a", ""));
  assert.equal(
    safeReturnPath("/bespoke-solutions#conversation"),
    "/bespoke-solutions#conversation",
  );
});
test("a different account or a guessed project identifier cannot retrieve a guest history", async (t) => {
  const calls = t.mock.method(globalThis, "fetch", async () => {
    throw Error("No external requests expected");
  });
  const ctx = {
    params: Promise.resolve({ service: "projects", action: "progress" }),
  };
  const url =
    "https://www.myimpactdirector.com/api/we-build/projects/progress?ownerHash=" +
    "a".repeat(64);
  const result = await GET(new NextRequest(url), ctx);
  assert.deepEqual(await result.json(), { projects: [] });
  assert.match(result.headers.get("cache-control")!, /no-store/);
  assert.equal(
    (
      await GET(
        new NextRequest(url, { headers: { "x-workshop-account": "another" } }),
        ctx,
      )
    ).status,
    409,
  );
  assert.equal(
    (
      await GET(
        new NextRequest(url, { headers: { "sec-fetch-site": "cross-site" } }),
        ctx,
      )
    ).status,
    403,
  );
  assert.equal(calls.mock.calls.length, 0);
});
test("progress distinguishes a hold from a paid project, confirmed meeting and completion", () => {
  const p = { kind: "paid", status: "held" } as ProjectRecord;
  assert.match(projectStage(p), /resume checkout/);
  assert.match(
    projectStage({ ...p, status: "paid_pending_calendar" }),
    /confirming meeting/,
  );
  assert.doesNotMatch(projectStage({ ...p, status: "confirmed" }), /booked/);
  assert.equal(
    projectStage({
      ...p,
      status: "confirmed",
      meetUrl: "https://meet.google.com/example",
    }),
    "Kickoff booked",
  );
  assert.equal(
    projectStage({ ...p, status: "confirmed", completedAt: "2026-12-01" }),
    "Project complete",
  );
  assert.equal(projectStage({ ...p, status: "refunded" }), "Deposit refunded");
  assert.equal(recommendation("Charity", "")[0], "SORP 2026");
  assert.equal(recommendation("Charity", "people")[0], "Happy Five");
});
