import { randomUUID } from "node:crypto";
import { test } from "node:test";
import assert from "node:assert/strict";
import { PDFDocument } from "pdf-lib";
import { query, database } from "../src/lib/db";
import {
  processAssessmentQueue,
  retryPaidAssessment,
  purchasedReports,
} from "../src/lib/paid-assessments";
import { workspaces } from "../src/lib/workspace";
import { reserveRequest } from "../src/lib/assessment-limits";

test(
  "a lost Ultimate response preserves the unknown charge and stops scheduled and manual repeats",
  { skip: process.env.RUN_DATABASE_TESTS !== "1" },
  async (t) => {
    const url = new URL(process.env.DATABASE_URL!);
    assert.equal(url.pathname, "/my_impact_director_validation");
    assert.ok(["localhost", "127.0.0.1", "[::1]"].includes(url.hostname));
    const key = process.env.OPENAI_API_KEY,
      enabled = process.env.REVIEWS_ENABLED;
    process.env.OPENAI_API_KEY = "fixture-only";
    process.env.REVIEWS_ENABLED = "true";
    const user = {
      id: randomUUID(),
      email: "timeout-" + randomUUID() + "@example.invalid",
      name: "Fixture",
      founder: true,
      emailVerified: true,
    };
    const order = randomUUID(),
      report = randomUUID(),
      review = randomUUID();
    t.after(async () => {
      if (key === undefined) delete process.env.OPENAI_API_KEY;
      else process.env.OPENAI_API_KEY = key;
      if (enabled === undefined) delete process.env.REVIEWS_ENABLED;
      else process.env.REVIEWS_ENABLED = enabled;
      await query(
        "delete from director.assessment_reservations where scope=$1",
        ["order:" + order],
      );
      await query("delete from director.report_ai_costs where order_id=$1", [
        order,
      ]);
      await query("delete from director.assessment_orders where id=$1", [
        order,
      ]);
      await query("delete from director.reports where id=$1", [report]);
      await query("delete from director.users where id=$1", [user.id]);
      await database().end();
    });
    const calls = t.mock.method(globalThis, "fetch", async () => {
      throw new DOMException("test", "TimeoutError");
    });
    await query(
      "insert into director.users(id,email,name,email_verified_at) values($1,$2,$3,now())",
      [user.id, user.email, user.name],
    );
    const pages = [
      {
        page: 1,
        text: "The project recorded attendance at each meeting.",
        readable: true,
        extraction: "text",
      },
    ];
    const pdf = await PDFDocument.create();
    pdf.addPage().drawText(pages[0].text);
    await query(
      `insert into director.reports(id,owner_id,title,organisation,sha256,file_bytes,consent_version,entry_platform,commercial_model,free_perspective,origin,pages)
  values($1,$2,'test.pdf','Demo',$2,$4,'test','mid','snapshot_v1','excellence','test',$3)`,
      [report, user.id, JSON.stringify(pages), Buffer.from(await pdf.save())],
    );
    await query(
      `insert into director.reviews(id,report_id,framework,version,status,result,origin) values($1,$2,'excellence','snapshot-test','complete','{"snapshot":true}','test')`,
      [review, report],
    );
    await query(
      `insert into director.assessment_orders(id,owner_id,report_id,review_id,framework,tier,stripe_account,state,list_pence,discount_pence,credit_pence,amount_pence,paid_at,expires_at,bundle,compact_engine)
  values($1,$2,$3,$4,'excellence','ultimate','founder-test','paid',2900,2900,0,0,now(),now()+interval '1 hour',true,true)`,
      [order, user.id, report, review],
    );
    await query(
      "insert into director.paid_perspectives(order_id,report_id,framework) values($1,$2,'excellence')",
      [order, report],
    );
    assert.equal(await processAssessmentQueue(order), 1);
    const [record] = await query(
      "select duration_ms,model,cost_usd,incomplete,error_code from director.report_ai_costs where order_id=$1",
      [order],
    );
    assert.equal(record.error_code, "AI_TIMEOUT");
    assert.equal(record.incomplete, true);
    assert.equal(record.cost_usd, null);
    assert.equal(typeof record.duration_ms, "number");
    assert.match(String(record.model), /gpt-6\.1-sol/);
    const [status] = await purchasedReports(user, review, null);
    assert.equal(status.generation, "interrupted");
    assert.equal(status.status, "needs_help");
    assert.equal(status.stopReason, "timeout");
    const [workspace] = await workspaces(user, review);
    assert.equal(workspace.paid_assessments[0].stopReason, "timeout");
    assert.equal(status.result, null);
    await assert.rejects(retryPaidAssessment(user, order, "excellence"), {
      status: 409,
    });
    assert.equal(await processAssessmentQueue(order), 0);
    const reservation = await reserveRequest(
      { kind: "ultimate", id: order, step: "excellence" },
      0.1,
    );
    assert.equal(reservation.error, "AI_STREAM_INTERRUPTED");
    // Previous releases replaced a timeout with a budget error on the next
    // worker pass. Customers must see both parts of that historical failure.
    await query(
      "UPDATE director.paid_perspectives SET last_error='ASSESSMENT_COST_LIMIT' WHERE order_id=$1",
      [order],
    );
    const [historical] = await purchasedReports(user, review, null);
    assert.equal(historical.stopReason, "afterTimeout");
    const [updated] = await workspaces(user, review);
    assert.equal(updated.paid_assessments[0].stopReason, "afterTimeout");
    assert.equal(calls.mock.callCount(), 1);
  },
);
