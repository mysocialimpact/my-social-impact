import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID, createHmac } from "node:crypto";
import { query, database } from "../src/lib/db";
import { shedMerchant } from "../src/lib/shed-service";
import {
  openContribution,
  ownedContribution,
  supportSummary,
} from "../src/lib/contributions";
import { POST as webhook } from "../src/app/api/contributions/webhook/route";

test(
  "the shared merchant confirms optional support from a signed event without issuing assessment access",
  { skip: process.env.RUN_DATABASE_TESTS !== "1" },
  async (t) => {
    const target = new URL(process.env.DATABASE_URL!);
    assert.equal(target.hostname, "127.0.0.1");
    assert.equal(target.pathname, "/my_impact_director_validation");
    const settings = {
      VERCEL_ENV: "production",
      CONTRIBUTIONS_ENABLED: "true",
      STRIPE_SECRET_KEY: "",
      ASSESSMENT_STRIPE_PUBLISHABLE_KEY: "pk_live_synthetic",
      MID_SHED_SERVICE_KEY: "synthetic-shared-merchant-local-test-credential",
    };
    const old = Object.fromEntries(
      Object.keys(settings).map((k) => [k, process.env[k]]),
    );
    Object.assign(process.env, settings);
    const owner = randomUUID(),
      review = randomUUID(),
      report = randomUUID();
    const user = {
      id: owner,
      name: "Fixture",
      email: owner + "@unit.invalid",
      emailVerified: true,
      anonymous: false,
      founder: false,
    };
    t.after(async () => {
      for (const [key, value] of Object.entries(old))
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
      await query("DELETE FROM director.contributions WHERE owner_id=$1", [
        owner,
      ]);
      await query("DELETE FROM director.reports WHERE id=$1", [report]);
      await query("DELETE FROM director.users WHERE id=$1", [owner]);
      await database().end();
    });
    await query(
      "INSERT INTO director.users(id,email,name) VALUES($1,$2,'Fixture')",
      [owner, user.email],
    );
    await query(
      "INSERT INTO director.reports(id,owner_id,title,sha256,file_bytes,consent_version) VALUES($1,$2,'Fixture',$3,'','qa')",
      [report, owner, randomUUID()],
    );
    await query(
      "INSERT INTO director.reviews(id,report_id,status,framework,version,result) VALUES($1,$2,'complete','claims','snapshot-v1-claims','{}')",
      [review, report],
    );
    let paid = false;
    let created = 0;
    let contributionId = "";
    function session() {
      return {
        id: "cs_live_fixture",
        client_secret: "fixture_checkout",
        livemode: true,
        metadata: {
          product: "my-impact-director",
          payment_type: "voluntary_support",
          contribution_id: contributionId,
        },
        status: paid ? "complete" : "open",
        payment_status: paid ? "paid" : "unpaid",
        amount_total: 200,
        currency: "gbp",
        payment_intent: paid
          ? {
              id: "pi_fixture",
              status: "succeeded",
              latest_charge: { amount_refunded: 0 },
            }
          : null,
      };
    }
    t.mock.method(
      globalThis,
      "fetch",
      async (url: RequestInfo | URL, opts?: RequestInit) => {
        assert.equal(
          String(url),
          "https://www.theideasshed.com/api/impact-director",
        );
        assert.equal(
          new Headers(opts?.headers).get("authorization"),
          "Bearer " + settings.MID_SHED_SERVICE_KEY,
        );
        const input = JSON.parse(String(opts?.body));
        if (input.action === "merchant")
          return Response.json({
            id: shedMerchant,
            legalName: "The Ideas Shed Limited",
            publishableKey: settings.ASSESSMENT_STRIPE_PUBLISHABLE_KEY,
            charges_enabled: true,
            live: true,
          });
        if (input.action === "support-create") {
          contributionId = input.contribution;
          assert.equal(input.amount, "200");
          created++;
        } else {
          assert.equal(input.action, "support-session");
          assert.equal(input.contribution, contributionId);
        }
        return Response.json(session());
      },
    );
    const initial = await supportSummary(user, review);
    assert.deepEqual(initial.options, [200, 500, 1000, 2000]);
    assert.equal(initial.legalName, "The Ideas Shed Limited");
    const attempt = randomUUID();
    assert.equal(
      (await openContribution(user, { review, amount: "2", attempt }))
        .clientSecret,
      "fixture_checkout",
    );
    await openContribution(user, { review, amount: "2", attempt });
    assert.equal(created, 1);
    paid = true;
    const raw = JSON.stringify({
      id: "evt_" + randomUUID().replaceAll("-", ""),
      type: "checkout.session.completed",
      livemode: true,
      data: { object: session() },
    });
    const timestamp = Math.floor(Date.now() / 1000);
    const sig = createHmac("sha256", settings.MID_SHED_SERVICE_KEY)
      .update(timestamp + "." + raw)
      .digest("hex");
    const deliver = () =>
      webhook(
        new Request("https://local.invalid/api/contributions/webhook", {
          method: "POST",
          headers: { "stripe-signature": "t=" + timestamp + ",v1=" + sig },
          body: raw,
        }),
      );
    assert.equal((await deliver()).status, 200);
    assert.equal((await deliver()).status, 200);
    assert.equal(
      (await ownedContribution(user, contributionId)).status,
      "succeeded",
    );
    assert.equal((await supportSummary(user, review)).supported, true);
    assert.equal(
      (
        await query(
          "SELECT id FROM director.assessment_orders WHERE owner_id=$1",
          [owner],
        )
      ).length,
      0,
    );
  },
);
