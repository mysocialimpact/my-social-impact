import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { test } from "node:test";
import { Client } from "pg";
import { commercialIntelligence } from "../src/lib/commercial-intelligence";
import { database, query } from "../src/lib/db";
import { founderReportCosts } from "../src/lib/founder-report-costs";

test(
  "real receipts, snapshot attribution, missing costs and separate paid perspectives",
  {
    skip: process.env.RUN_COMMERCIAL_SUSTAINABILITY_TESTS !== "1",
  },
  async (t) => {
    const url = new URL(process.env.DATABASE_URL!);
    assert.ok(["127.0.0.1", "localhost"].includes(url.hostname));
    const admin = new Client({ connectionString: url.href });
    await admin.connect();
    const name = "sustainability_qa_" + randomBytes(8).toString("hex");
    await admin.query("CREATE DATABASE " + name);
    url.pathname = "/" + name;
    process.env.DATABASE_URL = url.href;
    t.after(async () => {
      await database().end();
      await admin.query("DROP DATABASE " + name + " WITH (FORCE)");
      await admin.end();
    });
    for (const file of (await readdir("migrations"))
      .filter((f) => f.endsWith(".sql"))
      .sort())
      await database().query(await readFile("migrations/" + file, "utf8"));
    const report = randomUUID(),
      review = randomUUID(),
      order = randomUUID();
    await query(`INSERT INTO director.users(id,email,name,is_anonymous,email_verified_at,account_class,classification_reason)
    VALUES('buyer','buyer@fixture.local','Buyer',false,now(),'customer','Verified registration')`);
    await query(
      `INSERT INTO director.reports(id,owner_id,title,organisation,sha256,file_bytes,consent_version,commercial_model,origin,entry_platform)
    VALUES($1,'buyer','Annual report','Bains Trust','fixture','x','1','snapshot_v1','customer','sorp2026')`,
      [report],
    );
    await query(
      "UPDATE director.reports SET free_perspective='claims' WHERE id=$1",
      [report],
    );
    await query(
      `INSERT INTO director.reviews(id,report_id,version,framework,status,result)
    VALUES($1,$2,'claims-snapshot-v1-test','claims','complete','{"scores":{"claims":{}}}')`,
      [review, report],
    );
    await query(
      `INSERT INTO director.processing_events(review_id,stage,attempt,status,model,input_tokens,output_tokens,cost_usd)
    VALUES($1,1,1,'complete','fixture-model',10,10,0.008367)`,
      [review],
    );
    await query(
      `INSERT INTO director.audit(actor_id,action,resource_id,event_key,metadata) VALUES
    ('buyer','commercial-complete',$1,'commercial-complete:'||$1,jsonb_build_object('report',$2::text,'framework','claims','commercial_model','snapshot_v1'))`,
      [review, report],
    );
    await query(
      `INSERT INTO director.assessment_orders(id,owner_id,report_id,review_id,framework,tier,stripe_account,state,list_pence,discount_pence,credit_pence,amount_pence,paid_pence,refunded_pence,stripe_fee_pence,expires_at,paid_at,stripe_intent_id,livemode,bundle,suggested_pence)
    VALUES($1,'buyer',$2,$3,'claims','advanced','fixture','paid',1900,0,0,1900,1900,100,40,now(),now(),'pi_valid',true,true,2000)`,
      [order, report, review],
    );
    await query(
      `INSERT INTO director.paid_perspectives(order_id,report_id,framework,result,model)
    SELECT $1,$2,f,'{}','fixture-'||f FROM unnest(ARRAY['claims','excellence','report']) f`,
      [order, report],
    );
    await query(`INSERT INTO director.report_ai_costs(event_key,owner_id,report_id,order_id,perspective,model,occurred_at,cost_usd,incomplete)
    SELECT 'bundle:'||order_id||':'||framework||':1','buyer',report_id,order_id,framework,model,now(),CASE framework WHEN 'claims' THEN .01 WHEN 'report' THEN .03 ELSE .02 END,false FROM director.paid_perspectives`);
    await query(
      `INSERT INTO director.audit(actor_id,action,resource_id,event_key,metadata)
    VALUES('buyer','commercial-fulfilled',$1,'commercial-fulfilled:'||$2,'{}')`,
      [review, order],
    );
    await query(
      `INSERT INTO director.contributions(owner_id,report_id,review_id,attempt_key,amount_pence,stripe_account,merchant_name,livemode,status,paid_at)
    VALUES('buyer',$1,$2,gen_random_uuid(),100,'fixture','fixture',true,'succeeded',now()),
      ('buyer',$1,$2,gen_random_uuid(),400,'fixture','fixture',false,'succeeded',now())`,
      [report, review],
    );
    const { sustainability: metrics } = await commercialIntelligence(
      new URLSearchParams("period=today"),
    );
    assert.equal(metrics.totals.cash, 1900);
    assert.equal(metrics.totals.missing_fees, 1);
    assert.equal(metrics.totals.payers, 1);
    assert.equal(metrics.totals.uncovered_free, 0);
    assert.equal(metrics.acquisition.new_completers, 1);
    assert.equal(
      metrics.platforms.find((row) => row.platform === "sorp2026")?.uploads,
      1,
    );
    assert.equal(
      metrics.platforms.find((row) => row.platform === "mid")?.uploads,
      0,
    );
    const claims = metrics.perspectives.find((r) => r.framework === "claims")!;
    assert.deepEqual(
      [
        claims.people,
        claims.completed,
        claims.buyers,
        claims.contributors,
        claims.cash,
        claims.usd,
      ],
      [1, 1, 1, 1, 1900, 0.008367],
    );
    assert.equal(metrics.mix.find((r) => r.product === "advanced")?.unknown, 0);
    assert.equal(
      metrics.products.find((r) => r.product === "advanced")?.suggested,
      2000,
    );
    const jobs = await founderReportCosts(0, "Bains", 1, "all", false);
    const premium = jobs.reports.filter((j) => j.tier === "advanced");
    assert.equal(premium.length, 3);
    assert.deepEqual(premium.map((j) => j.cost).sort(), [0.01, 0.02, 0.03]);
    assert.ok(
      premium.every(
        (j) => j.calls.length === 1 && j.model === "fixture-" + j.framework,
      ),
    );
    const historical = await commercialIntelligence(
      new URLSearchParams("period=custom&start=2000-01-01&end=2000-01-02"),
    );
    assert.equal(historical.sustainability.totals.cash, 0);
    assert.equal(historical.sustainability.acquisition.selections, 0);
    // A review completed as a guest still enters the customer funnel on sign-in.
    await query(
      "INSERT INTO director.users(id,email,name,is_anonymous) VALUES('guest-view','guest@fixture.local','Guest',true)",
    );
    await query(
      `INSERT INTO director.audit(actor_id,action,resource_id,event_key,metadata) VALUES
      ('guest-view','commercial-complete','guest-review','commercial-complete:guest-review','{"report":"guest-report","framework":"claims"}'),
      ('buyer','commercial-view','guest-review','guest-view-1','{"visit":"visit-one"}'),
      ('buyer','commercial-view','guest-review','guest-view-2','{"visit":"visit-two"}'),
      ('buyer','commercial-offer','guest-review','guest-offer','{"visit":"visit-two"}'),
      ('buyer','commercial-select','guest-review','guest-click','{"visit":"visit-two","target":"advanced"}')`,
    );
    const { funnel, summary } = await commercialIntelligence(
      new URLSearchParams("period=today"),
    );
    assert.equal(summary.completed, 2);
    assert.equal(funnel.cohort_assessments, 2);
    assert.equal(funnel.visits, 2);
    assert.equal(funnel.viewed, 1);
    assert.equal(funnel.offered, 1);
    assert.equal(funnel.clicked, 1);
    await query("DELETE FROM director.reports WHERE id=$1", [report]);
    const expired = await commercialIntelligence(
      new URLSearchParams("period=today"),
    );
    const retained = expired.sustainability.perspectives.find(
      (row) => row.framework === "claims",
    );
    assert.equal(retained?.cash, 1900);
    assert.equal(retained?.completed, 1);
    assert.equal(retained?.usd, 0.008367);
    assert.equal(
      expired.sustainability.platforms.find(
        (row) => row.platform === "sorp2026",
      )?.uploads,
      1,
    );
  },
);
