import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { historicalTiming, reviewStage } from "../src/lib/review-timing";
import { database, query } from "../src/lib/db";

test("stage 14 distinguishes snapshot assessment from legacy synthesis", () => {
  assert.match(reviewStage("claims", 14, true), /claims/);
  assert.match(reviewStage("excellence", 14, true), /impact practice/);
  assert.match(reviewStage("claims", 14, false), /findings together/);
  assert.match(reviewStage("report", 16, false), /pages/);
  assert.match(reviewStage("report", 25, false), /design findings/);
});

test(
  "elapsed duration history uses only completed comparable reviews",
  { skip: process.env.RUN_DATABASE_TESTS !== "1" },
  async () => {
    assert.equal(
      new URL(process.env.DATABASE_URL!).pathname,
      "/my_impact_director_validation",
    );
    const owner = randomUUID();
    const version = "timing-" + owner;
    await query(
      "INSERT INTO director.users(id,email,name) VALUES($1,$2,'Timing fixture')",
      [owner, owner + "@example.test"],
    );
    try {
      for (const [index, seconds] of [60, 120, 180, 900, 1000].entries()) {
        const [r] = await query<{ id: string }>(
          "INSERT INTO director.reports(owner_id,title,sha256,file_bytes,consent_version) VALUES($1,'Timing fixture',$2,'x','1') RETURNING id",
          [owner, String(index)],
        );
        await query(
          `INSERT INTO director.reviews(report_id,version,framework,status,result,origin,created_at,updated_at)
      VALUES($1,$2,'claims',$3,'{}',$4,now()-make_interval(secs=>$5),now())`,
          [
            r.id,
            version,
            index === 3 ? "failed" : "complete",
            index === 4 ? "test" : "customer",
            seconds,
          ],
        );
      }
      assert.deepEqual(await historicalTiming("claims", { version }), {
        typical: 120,
        usualUpper: 168,
      });
      assert.equal(await historicalTiming("excellence", { version }), null);
    } finally {
      await query("DELETE FROM director.reports WHERE owner_id=$1", [owner]);
      await query("DELETE FROM director.users WHERE id=$1", [owner]);
      await database().end();
    }
  },
);
