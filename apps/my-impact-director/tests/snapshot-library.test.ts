import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { query } from "../src/lib/db";
import { snapshotHistory, workspaces } from "../src/lib/workspace";
import {
  snapshotAccess,
  paidAssessmentAccess,
  type Workspace,
} from "../src/components/workspace-types";

test("snapshot tracker offers Excellence, paid options or purchased results at the appropriate stage", () => {
  const w = {
    commercial_model: "snapshot_v1",
    root_id: "document",
    assessments: [],
  } as unknown as Workspace;
  assert.equal(snapshotAccess(w, "report")?.href, "/pricing#ai");
  assert.equal(snapshotAccess(w, "claims")?.label, "Premium");
  assert.equal(snapshotAccess(w, "excellence")?.href, "/reviews/document");
  w.free_perspective = "claims";
  w.assessments = [
    {
      id: "claims-id",
      framework: "claims",
      status: "complete",
      has_result: true,
    } as Workspace["assessments"][number],
  ];
  assert.equal(snapshotAccess(w, "claims"), null);
  assert.match(
    snapshotAccess(w, "report")!.href,
    /claims-id.*snapshot-upgrades/,
  );
  assert.equal(snapshotAccess(w, "excellence")?.explore, true);
  assert.equal(snapshotAccess(w, "report")?.explore, true);
  w.paid_assessments = [
    {
      orderId: "order",
      reviewId: "paid-id",
      framework: "claims",
      tier: "ultimate",
      generation: "reviewing",
      completedSections: 1,
    },
  ];
  assert.equal(paidAssessmentAccess(w, "claims")?.label, "Reviewing");
  assert.equal(
    paidAssessmentAccess(w, "claims")?.detail,
    "1 of 5 principles reviewed",
  );
  assert.match(
    paidAssessmentAccess(w, "claims")!.href,
    /paid-id.*paid-assessment-order-claims/,
  );
  assert.equal(paidAssessmentAccess(w, "excellence"), null);
  assert.equal(
    snapshotAccess({ ...w, commercial_model: "legacy" }, "report"),
    null,
  );
});

test(
  "completed includes a single snapshot; period history matches the account, model, scope and rubric",
  { skip: process.env.RUN_DATABASE_TESTS !== "1" },
  async () => {
    assert.equal(
      new URL(process.env.DATABASE_URL!).pathname,
      "/my_impact_director_validation",
    );
    const owner = { id: randomUUID(), email: "", name: "", founder: false };
    const other = { ...owner, id: randomUUID() };
    const owners = [owner.id, other.id];
    try {
      for (const id of owners)
        await query(
          "INSERT INTO director.users(id,email,name) VALUES ($1,$2,'Fixture')",
          [id, id + "@example.invalid"],
        );
      async function add(
        user: string,
        period: string,
        model: string,
        coverage = 20,
      ) {
        const id = randomUUID(),
          review = randomUUID();
        await query(
          "INSERT INTO director.reports(id,owner_id,title,organisation,reporting_period,sha256,file_bytes,consent_version,commercial_model,free_perspective) VALUES($1,$2,'Fixture','Example organisation',$3,($1::uuid)::text,'fixture','qa','snapshot_v1','claims')",
          [id, user, period],
        );
        await query(
          "INSERT INTO director.reviews(id,report_id,version,framework,status,result) VALUES($1,$2,'1-snapshot-v1-claims','claims','complete',$3)",
          [
            review,
            id,
            JSON.stringify({
              scores: {
                claims: {
                  overall: 70,
                  coverage,
                  provisional: false,
                  principles: [],
                },
              },
            }),
          ],
        );
        await query(
          "INSERT INTO director.processing_events(review_id,stage,attempt,status,model) VALUES($1,14,1,'complete',$2)",
          [review, model],
        );
        return id;
      }
      const current = await add(owner.id, "2025", "model-a");
      await add(owner.id, "2024", "model-a");
      await add(owner.id, "2023", "model-b");
      await add(owner.id, "2022", "model-a", 19);
      await add(other.id, "2021", "model-a");
      const rows = await workspaces(owner, undefined, {
        search: "",
        page: 1,
        filter: "completed",
      });
      assert.equal(rows.length, 4);
      assert.ok(rows.every((r) => r.commercial_model === "snapshot_v1"));
      const history = await snapshotHistory(owner, current);
      assert.deepEqual(
        history.map((r) => r.reporting_period),
        ["2025", "2024"],
      );
      assert.deepEqual(await snapshotHistory(other, current), []);
    } finally {
      await query(
        "DELETE FROM director.reports WHERE owner_id=ANY($1::text[])",
        [owners],
      );
      await query("DELETE FROM director.users WHERE id=ANY($1::text[])", [
        owners,
      ]);
    }
  },
);
