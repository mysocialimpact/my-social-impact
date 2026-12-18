import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { transaction } from "../src/lib/db";
import { awardFounding50 } from "../src/lib/founding-50";

test(
  "Founding 50 counts settled organisations once and never allocates a 51st place",
  { skip: process.env.RUN_DATABASE_TESTS !== "1" },
  async () => {
    assert.equal(
      new URL(process.env.DATABASE_URL!).pathname,
      "/my_impact_director_validation",
    );
    const rollback = new Error("Roll back Founding 50 fixtures.");
    const prefix = "journey-" + randomUUID();
    await assert.rejects(
      transaction(async (client) => {
        await client.query("DELETE FROM director.founding_50_places");
        async function buy(
          organisation: string,
          { live = true, account = "customer", amount = 2900, refund = 0 } = {},
        ) {
          const owner = randomUUID();
          await client.query(
            "INSERT INTO director.users(id,email,name,account_class,email_verified_at) VALUES($1,$2,'Founding fixture',$3,now())",
            [owner, owner + "@example.invalid", account],
          );
          const {
            rows: [report],
          } = await client.query<{ id: string }>(
            "INSERT INTO director.reports(owner_id,title,organisation,sha256,file_bytes,consent_version) VALUES($1,'test.pdf',$2,$1,'','test') RETURNING id",
            [owner, organisation],
          );
          const {
            rows: [review],
          } = await client.query<{ id: string }>(
            "INSERT INTO director.reviews(report_id,framework,version,status) VALUES($1,'claims','snapshot-test','complete') RETURNING id",
            [report.id],
          );
          const {
            rows: [order],
          } = await client.query<{ id: string }>(
            `INSERT INTO director.assessment_orders(owner_id,report_id,review_id,framework,tier,stripe_account,livemode,bundle,state,list_pence,
            stripe_price_id,stripe_product_id,discount_pence,credit_pence,amount_pence,paid_pence,stripe_intent_id,expires_at,paid_at,refunded_pence)
            VALUES($1,$2,$3,'claims','ultimate','acct_foundingsimulation',$4,true,'paid',2900,'price_fixture','prod_fixture',0,2900-$6,$6,$6,$5,now()+interval '1 hour',now(),$7) RETURNING id`,
            [owner, report.id, review.id, live, "pi_" + owner, amount, refund],
          );
          await awardFounding50(client, order.id);
          return order.id;
        }
        await buy(prefix + " Sandbox", { live: false });
        await buy(prefix + " Founder", { account: "founder" });
        await buy(prefix + " Test", { account: "test" });
        await buy(prefix + " Credit", { amount: 900 });
        await buy(prefix + " Refunded", { refund: 100 });
        const first = await buy(prefix + " Arts & Skills");
        await awardFounding50(client, first);
        const duplicate = await buy(prefix.toUpperCase() + " Arts and Skills!");
        for (let i = 2; i <= 50; i++) await buy(prefix + " Organisation " + i);
        const tooLate = await buy(prefix + " Organisation 51");
        const { rows } = await client.query<{
          place: number;
          order_id: string;
        }>(
          "SELECT place,order_id FROM director.founding_50_places ORDER BY place",
        );
        assert.deepEqual(
          rows.map((row) => row.place),
          Array.from({ length: 50 }, (_, i) => i + 1),
        );
        assert.equal(rows[0].order_id, first);
        assert.ok(
          rows.every(
            (row) => row.order_id !== duplicate && row.order_id !== tooLate,
          ),
        );
        throw rollback;
      }),
      (error) => error === rollback,
    );
  },
);
