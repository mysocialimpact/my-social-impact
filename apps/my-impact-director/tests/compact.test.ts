import assert from "node:assert/strict";
import { test } from "node:test";
import { analyseBundleStep } from "../src/lib/bundle-analysis";
import { compactFixture } from "./compact-fixture";
import { reserveRequest, settleRequest } from "../src/lib/assessment-limits";
import { randomUUID } from "node:crypto";
import { query } from "../src/lib/db";

test("a single invalid source triggers one selective repair and locks valid judgements", async () => {
  const original = global.fetch;
  const key = process.env.OPENAI_API_KEY;
  process.env.OPENAI_API_KEY = "fixture-only";
  const calls: string[][] = [];
  try {
    global.fetch = async (_, init) => {
      const body = JSON.parse(String(init?.body));
      calls.push(
        JSON.parse(body.messages.at(-1).content[0].text).tests.map(
          (t: { id: string }) => t.id,
        ),
      );
      return compactFixture(body, calls.length === 1);
    };
    const job = {
      framework: "claims",
      tier: "ultimate",
      compact: true,
      requested_model: "openai/gpt-6-astra",
      sections: [],
      pages: [
        {
          page: 1,
          readable: true,
          extraction: "text",
          text: "The report recorded attendance at a weekly event.",
        },
      ],
    } satisfies Parameters<typeof analyseBundleStep>[0];
    const first = await analyseBundleStep(job, () => {});
    assert.equal(Object.keys(first.checkpoint!.approved).length, 19);
    assert.equal(first.result, undefined);
    const repaired = await analyseBundleStep(
      { ...job, checkpoint: first.checkpoint },
      () => {},
    );
    assert.equal(repaired.result?.quality?.coverage, 20);
    assert.deepEqual(calls[1], ["claims.1.1"]);
    assert.equal(calls.length, 2);
    assert.equal(
      repaired.result?.sections[0].criteria?.[0].evidence[0].quote,
      job.pages[0].text,
    );
  } finally {
    global.fetch = original;
    if (key === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = key;
  }
});
test(
  "concurrent calls reserve against a shared total and retry resets cannot reopen a step",
  { skip: process.env.RUN_DATABASE_TESTS !== "1" },
  async () => {
    assert.equal(
      new URL(process.env.DATABASE_URL!).pathname,
      "/my_impact_director_validation",
    );
    const id = randomUUID();
    await query(
      "INSERT INTO director.users(id,email,name,email_verified_at) VALUES($1,$2,'Test',now())",
      [id, id + "@example.invalid"],
    );
    const [report] = await query<{ id: string }>(
      "INSERT INTO director.reports(owner_id,title,organisation,sha256,file_bytes,consent_version,entry_platform,commercial_model,free_perspective,origin) VALUES($1,'test.pdf',$1,$1,'','test','mid','snapshot_v1','excellence','customer') RETURNING id",
      [id],
    );
    const [review] = await query<{ id: string }>(
      `INSERT INTO director.reviews(report_id,framework,version,status,result,origin) VALUES($1,'excellence','snapshot-test','complete','{"snapshot":true}','customer') RETURNING id`,
      [report.id],
    );
    const run = { kind: "snapshot" as const, id: review.id, step: id };
    try {
      const { claimSnapshotSession, includedFounding50Session } =
        await import("../src/lib/founding-50");
      assert.equal(await claimSnapshotSession(randomUUID(), review.id), null);
      const two = await Promise.all([
        claimSnapshotSession(id, review.id),
        claimSnapshotSession(id, review.id),
      ]);
      assert.deepEqual(two, [{ ready: true }, { ready: true }]);
      assert.deepEqual(await includedFounding50Session(id, review.id), {
        ready: true,
      });
      assert.equal(
        (
          await query(
            "SELECT place FROM director.founding_50_places WHERE snapshot_owner=$1",
            [id],
          )
        ).length,
        1,
      );
      const results = await Promise.all([
        reserveRequest(run, 0.7),
        reserveRequest(run, 0.7),
      ]);
      assert.equal(
        results.filter((x) => x.error === "ASSESSMENT_COST_LIMIT").length,
        1,
      );
      await settleRequest(results.find((x) => x.id)!.id!, 0.01);
      assert.ok((await reserveRequest(run, 0.3)).id);
      assert.equal(
        (await reserveRequest(run, 1)).error,
        "ASSESSMENT_RETRY_LIMIT",
      );
    } finally {
      await query(
        "DELETE FROM director.founding_50_places WHERE snapshot_owner=$1",
        [id],
      );
      await query("DELETE FROM director.reports WHERE owner_id=$1", [id]);
      await query("DELETE FROM director.users WHERE id=$1", [id]);
      await query(
        "DELETE FROM director.assessment_reservations WHERE step=$1",
        [id],
      );
    }
  },
);
