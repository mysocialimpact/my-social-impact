import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { database, query } from "../src/lib/db";
import {
  addLibraryNote,
  inspectLibraryRun,
  libraryHistory,
  libraryNotes,
  listLibrary,
} from "../src/lib/founder-assessment-library";

test(
  "Founder Library finds historical runs and gates private evidence and quality notes",
  {
    skip: process.env.RUN_DATABASE_TESTS !== "1",
  },
  async () => {
    assert.equal(
      new URL(process.env.DATABASE_URL!).pathname,
      "/my_impact_director_validation",
    );
    const tag = randomUUID(),
      customer = "customer-" + tag,
      founder = "founder-" + tag;
    const reports = [randomUUID(), randomUUID()],
      reviews = [randomUUID(), randomUUID()];
    const order = randomUUID();
    const version = "2.1.0-report";
    try {
      await query(
        `INSERT INTO director.users(id,email,name,account_class,email_verified_at)
      VALUES($1,$1||'@example.invalid','Customer calibration fixture','customer',now()),
        ($2,$2||'@example.invalid','Founder calibration fixture','founder',now())`,
        [customer, founder],
      );
      for (const [index, id] of reports.entries()) {
        await query(
          `INSERT INTO director.reports(id,owner_id,organisation,title,sha256,file_bytes,consent_version,origin)
       VALUES($1,$2,$3,'A saved assessment',$3,'','test',$4)`,
          [
            id,
            index === 0 ? customer : founder,
            tag,
            index === 0 ? "customer" : "founder",
          ],
        );
        await query(
          `INSERT INTO director.reviews(id,report_id,version,framework,status,result)
       VALUES($1,$2,$3,'report','complete',$4)`,
          [
            reviews[index],
            id,
            version,
            {
              version,
              actions: { summary: "Saved fixture" },
              scores: {
                report: {
                  overall: index === 0 ? 48.5 : 66,
                  provisional: false,
                  principles: [],
                },
              },
            },
          ],
        );
      }
      await query(
        `INSERT INTO director.assessment_orders(id,owner_id,report_id,review_id,framework,tier,stripe_account,livemode,bundle,state,list_pence,
      paid_pence,amount_pence,discount_pence,credit_pence,stripe_intent_id,expires_at,paid_at)
      VALUES($1,$2,$3,$4,'report','ultimate','acct_founder_library_fixture',true,true,'paid',2900,2900,2900,0,0,$5,now()+interval '1 day',now())`,
        [order, customer, reports[0], reviews[0], "pi_" + tag],
      );
      await query(
        `INSERT INTO director.paid_perspectives(order_id,report_id,framework,result)
      VALUES($1,$2,'report','{"quality":{"version":"evidence-v1","overall":51},"sections":[],"summary":"Saved paid fixture"}')`,
        [order, reports[0]],
      );
      await query(
        `INSERT INTO director.report_ai_costs(event_key,owner_id,report_id,order_id,occurred_at,cost_usd,incomplete,perspective,model,duration_ms,reasoning_effort,error_code,stage)
        VALUES($1,$2,$3,$4,now()-interval '2 hours',NULL,true,'report','gpt-6-astra',NULL,'high','AI_TIMEOUT','scoring'),
              ($1||':complete',$2,$3,$4,now(),0.25,false,'report','gpt-6.1-sol',60000,'medium',NULL,'scoring')`,
        [tag, customer, reports[0], order],
      );
      const list = await listLibrary(founder, { q: tag, sort: "report" });
      assert.equal(list.rows.length, 3);
      assert.deepEqual(
        list.rows.map((r) => r.scores.report),
        [66, 51, 48.5],
      );
      const own = await listLibrary(founder, { q: tag, scope: "mine" });
      assert.equal(own.rows.length, 1);
      const customerRows = await listLibrary(founder, {
        q: customer + "@example.invalid",
        scope: "customer",
      });
      assert.equal(customerRows.rows.length, 2);
      const entries = await libraryHistory(founder, reviews[0]);
      const scored = entries.find((x) => x.run === order);
      assert.equal(scored?.scoring_reasoning, "medium");
      assert.deepEqual(scored?.reasoning?.toSorted(), ["high", "medium"]);
      assert.equal(Number(scored?.metered_span_ms), 60000);
      assert.equal(entries.length, 3);
      assert.equal(entries.find((x) => x.run === reviews[0])?.view, false);
      assert.equal(entries.find((x) => x.run === reviews[1])?.view, true);
      await query(
        "INSERT INTO director.review_founder_evidence(review_id,criteria) VALUES($1,$2)",
        [
          reviews[0],
          JSON.stringify([
            {
              id: "report.1.1",
              explanation: "Explicit privately retained fixture",
            },
          ]),
        ],
      );
      await assert.rejects(
        inspectLibraryRun(founder, reviews[0], "report", "Consent test"),
        { status: 403 },
      );
      await query(
        `INSERT INTO director.enquiries(owner_id,review_id,service,message,share_review)
      VALUES($1,$2,'discussion','Shared snapshot',true)`,
        [customer, reviews[0]],
      );
      const shared = await inspectLibraryRun(
        founder,
        reviews[0],
        "report",
        "Customer shared review",
      );
      assert.ok(shared.free);
      assert.equal(shared.privateFindings?.[0]?.id, "report.1.1");
      assert.equal(shared.definition?.version, "2.1.0");
      assert.equal("privateFindings" in shared.free, false);
      await assert.rejects(
        inspectLibraryRun(
          founder,
          order,
          "report",
          "Ordinary enquiry does not grant the paid result",
        ),
        { status: 403 },
      );
      await query(
        "UPDATE director.reports SET quality_consent=true WHERE id=$1",
        [reports[0]],
      );
      const permitted = await inspectLibraryRun(
        founder,
        order,
        "report",
        "Customer shared quality review",
      );
      assert.equal(permitted.paid?.quality?.overall, 51);
      await addLibraryNote(founder, order, "report", {
        score: 45,
        flag: "generous",
        criterion: "",
        note: "Check reader effort against the score.",
        reviewer: "Founder",
      });
      assert.equal(
        (await libraryNotes(reports[0], order, "report"))[0].score,
        45,
      );
      assert.equal(
        (
          await inspectLibraryRun(
            founder,
            order,
            "report",
            "Preserved AI score",
          )
        ).paid?.quality?.overall,
        51,
      );
      await query(
        "UPDATE director.reports SET quality_consent=false WHERE id=$1",
        [reports[0]],
      );
      await assert.rejects(
        inspectLibraryRun(founder, order, "report", "Permission was removed"),
        { status: 403 },
      );
    } finally {
      await query("DELETE FROM director.audit WHERE actor_id=$1", [founder]);
      await query("DELETE FROM director.enquiries WHERE owner_id=$1", [
        customer,
      ]);
      await query("DELETE FROM director.reports WHERE id=ANY($1::uuid[])", [
        reports,
      ]);
      await query("DELETE FROM director.users WHERE id IN ($1,$2)", [
        customer,
        founder,
      ]);
      await database().end();
    }
  },
);
