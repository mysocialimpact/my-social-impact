import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { database, query, transaction } from "../src/lib/db";
import {
  customerHumanReview,
  enqueueHumanReview,
  humanQueue,
  humanReviewChange,
  specialistSource,
  updateHumanReview,
} from "../src/lib/human-review";

test(
  "a specialist privately drafts and personally delivers only a confirmed purchased review",
  { skip: process.env.RUN_DATABASE_TESTS !== "1" },
  async () => {
    assert.match(new URL(process.env.DATABASE_URL!).pathname, /validation$/);
    const id = randomUUID(),
      owner = "human-test-" + id,
      report = randomUUID(),
      review = randomUUID(),
      actor = { id: "specialist-fixture", name: "Fixture Specialist" };
    Object.assign(process.env, {
      VERCEL_ENV: "preview",
      VERCEL_TARGET_ENV: "preview",
      ASSESSMENT_CHECKOUT_SANDBOX: "true",
      ASSESSMENT_STRIPE_ACCOUNT: "acct_humanfixture",
      ASSESSMENT_STRIPE_SECRET_KEY: "sk_test_fixture",
      ASSESSMENT_STRIPE_PUBLISHABLE_KEY: "pk_test_fixture",
      ASSESSMENT_STRIPE_WEBHOOK_SECRET: "whsec_fixture",
    });
    try {
      await transaction(async (c) => {
        await c.query(
          "INSERT INTO director.users(id,email,name) VALUES($1,'specialist-task@example.invalid','Test')",
          [owner],
        );
        await c.query(
          "INSERT INTO director.reports(id,owner_id,title,sha256,file_bytes,consent_version) VALUES($1,$2,'Fixture',$1::uuid::text,$3,'v1')",
          [report, owner, Buffer.from("fixture PDF")],
        );
        await c.query(
          "INSERT INTO director.reviews(id,report_id,version) VALUES($1,$2,'claims-fixture')",
          [review, report],
        );
        await c.query(
          `INSERT INTO director.assessment_orders(id,owner_id,report_id,review_id,framework,tier,stripe_account,state,list_pence,discount_pence,credit_pence,amount_pence,paid_pence,paid_at,expires_at,stripe_intent_id,bundle,meeting_at,livemode)
        VALUES($1,$2,$3,$4,'claims','human','acct_humanfixture','paid',5000,0,0,5000,5000,now(),now()+interval '1 day',$5,true,now(),false)`,
          [id, owner, report, review, "pi_fixture" + id],
        );
        await enqueueHumanReview(c, id);
        assert.equal(
          (
            await c.query(
              "SELECT * FROM director.human_reviews WHERE order_id=$1",
              [id],
            )
          ).rowCount,
          0,
        );
        await c.query(
          "UPDATE director.assessment_orders SET meeting_state='confirmed' WHERE id=$1",
          [id],
        );
        await enqueueHumanReview(c, id);
        await enqueueHumanReview(c, id);
      });
      assert.equal(
        (await customerHumanReview(owner, review))?.status,
        "booked",
      );
      assert.equal(await customerHumanReview("other", review), null);
      await assert.rejects(specialistSource(actor.id, id));
      const change = (action: string, revision: number, options: object = {}) =>
        humanReviewChange.parse({ id, revision, action, ...options });
      await updateHumanReview(actor, change("start", 0));
      assert.equal(
        (await specialistSource(actor.id, id)).toString(),
        "fixture PDF",
      );
      await assert.rejects(specialistSource("another reviewer", id));
      const content = {
        judgement:
          "I reviewed the source and found one limitation in the evidence.",
        actions: "Compare follow-up outcomes.",
        minutes: 35,
        costPence: 1400,
      };
      await updateHumanReview(actor, change("save", 1, content));
      assert.equal((await customerHumanReview(owner, review))?.judgement, null);
      await assert.rejects(
        updateHumanReview(actor, change("save", 1, content)),
      );
      await assert.rejects(
        updateHumanReview(
          actor,
          change("deliver", 2, { ...content, attest: true }),
        ),
      );
      await query(
        `INSERT INTO director.paid_perspectives(order_id,report_id,framework,result) SELECT $1,$2,f,'{}'::jsonb FROM unnest(ARRAY['claims','excellence','report']) f`,
        [id, report],
      );
      await assert.rejects(
        updateHumanReview(actor, change("deliver", 2, content)),
      );
      await assert.rejects(
        updateHumanReview(
          actor,
          change("deliver", 2, { ...content, attest: true }),
        ),
        { status: 409 },
      );
      await query(
        `UPDATE director.paid_perspectives SET result='{"quality":{"version":"evidence-v1"}}' WHERE order_id=$1`,
        [id],
      );
      await updateHumanReview(
        actor,
        change("deliver", 2, { ...content, attest: true }),
      );
      assert.equal(
        (await customerHumanReview(owner, review))?.judgement,
        content.judgement,
      );
      assert.ok(
        (await humanQueue(actor.id, 0)).some(
          (t) => t.order_id === id && t.status === "delivered",
        ),
      );
      await assert.rejects(specialistSource(actor.id, id));
      await query(
        "UPDATE director.assessment_orders SET refunded_pence=5000 WHERE id=$1",
        [id],
      );
      assert.equal(await customerHumanReview(owner, review), null);
    } finally {
      await query("DELETE FROM director.assessment_orders WHERE id=$1", [id]);
      await query("DELETE FROM director.reports WHERE id=$1", [report]);
      await query("DELETE FROM director.users WHERE id=$1", [owner]);
      await database().end();
    }
  },
);
