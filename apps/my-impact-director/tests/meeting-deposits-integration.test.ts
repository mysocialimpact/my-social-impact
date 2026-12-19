import {
  consultationCodes,
  saveConsultationCode,
} from "../src/lib/consultation-promotions";
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { query, database } from "../src/lib/db";
import {
  quoteAssessmentOrder,
  openAssessmentOrder,
  assessmentOrderStatus,
  assessmentLevel,
} from "../src/lib/assessment-orders";
import { completeMeeting, syncMeetingBooks } from "../src/lib/meeting-books";
import { purchasedReports } from "../src/lib/paid-assessments";
import { defaultCommercialPolicy } from "../src/lib/commercial-policy-types";
import { customerHumanReview } from "../src/lib/human-review";
import { requireAssessmentStripe } from "../src/lib/assessment-stripe";
import { shedMerchant } from "../src/lib/shed-service";
test(
  "meeting deposit, founding discount, duplicate checkout, paid confirmation, Ultimate access and post-meeting MooBooks handoff",
  { skip: process.env.RUN_DATABASE_TESTS !== "1" },
  async () => {
    assert.equal(
      new URL(process.env.DATABASE_URL!).pathname,
      "/my_impact_director_validation",
    );
    Object.assign(process.env, {
      VERCEL_ENV: "production",
      VERCEL_TARGET_ENV: "production",
      ASSESSMENT_CHECKOUT_SANDBOX: "false",
      ASSESSMENT_CHECKOUT_ENABLED: "true",
      REVIEWS_ENABLED: "true",
      OPENAI_API_KEY: "test",
      CRON_SECRET: "test",
      MID_SHED_SERVICE_KEY: "test".repeat(16),
      ASSESSMENT_STRIPE_PUBLISHABLE_KEY: "pk_live_test",
    });
    const id = randomUUID(),
      review = randomUUID(),
      report = randomUUID(),
      user = {
        id,
        email: id + "@example.invalid",
        name: "Test",
        emailVerified: true,
        founder: false,
      },
      slot = new Date(Date.now() + 172800000);
    slot.setUTCMinutes(0, 0, 0);
    const input = {
      review,
      tier: "human" as const,
      promotion: "FOUNDING50",
      slot: slot.toISOString(),
    };
    const adminCode = "QA_" + id.replaceAll("-", "").slice(0, 12).toUpperCase();
    const oldFetch = globalThis.fetch;
    const [originalPolicy] = await query<{ settings: unknown }>(
      "SELECT settings FROM director.commercial_policy WHERE singleton",
    );
    const bundleReview = randomUUID(),
      paidReport = randomUUID(),
      bundleReport = randomUUID();
    let session: Record<string, any> = {},
      confirmations = 0,
      sends = 0,
      opens = 0;
    globalThis.fetch = async (url, init) => {
      assert.equal(
        String(url),
        "https://www.theideasshed.com/api/impact-director",
      );
      const d = JSON.parse(String(init?.body));
      switch (d.action) {
        case "merchant":
          return Response.json({ id: shedMerchant, charges_enabled: true });
        case "create": {
          opens++;
          assert.equal(d.amount, "5000");
          assert.equal(d.balance, opens === 3 ? "7100" : "4900");
          if (opens === 2) assert.equal(d.scope, "bundle");
          session = {
            id: "cs_live_" + d.order.replaceAll("-", ""),
            status: "open",
            mode: "payment",
            currency: "gbp",
            livemode: true,
            payment_status: "unpaid",
            metadata: {
              assessment_order: d.order,
              payment_type: "mid_assessment",
            },
            amount_total: 5000,
            total_details: { amount_discount: 0, amount_tax: 0 },
            client_secret: "fixture-secret",
          };
          return Response.json(session);
        }
        case "session":
          return Response.json(session);
        case "confirm":
          confirmations++;
          return Response.json({
            state: "confirmed",
            meet: "https://meet.google.com/test",
          });
        case "books":
          sends++;
          return Response.json({ accepted: true, event: d.event });
        default:
          throw Error("Unexpected " + d.action);
      }
    };
    try {
      await query(
        "INSERT INTO director.users(id,email,name,email_verified_at) VALUES($1,$2,'QA',now())",
        [id, user.email],
      );
      await query(
        "INSERT INTO director.reports(id,owner_id,title,sha256,file_bytes,consent_version,pages) VALUES($1,$2,'Test',$3,$4,'qa',$5)",
        [
          report,
          id,
          report,
          Buffer.from("fixture"),
          JSON.stringify([
            {
              readable: true,
              text: "A synthetic impact report with cited evidence.",
            },
          ]),
        ],
      );
      await query(
        "INSERT INTO director.reviews(id,report_id,framework,version,status,result) VALUES($1,$2,'claims','qa','complete',$3)",
        [review, report, JSON.stringify({ scores: { claims: {} } })],
      );
      const custom = {
        code: adminCode,
        audience: null,
        discount: 3500,
        limit: 2,
        active: true,
        starts: new Date(Date.now() - 3600000).toISOString(),
        ends: null,
        eligibility: "any" as const,
        create: true,
      };
      const community = await quoteAssessmentOrder(user, {
        ...input,
        promotion: "BCORP",
      });
      assert.equal(community.quote?.due, 9900);
      await saveConsultationCode(id, custom);
      await assert.rejects(saveConsultationCode(id, custom), /already exists/);
      assert.equal(
        (await quoteAssessmentOrder(user, { ...input, promotion: adminCode }))
          .quote?.due,
        11400,
      );
      await saveConsultationCode(id, {
        ...custom,
        create: false,
        active: false,
      });
      await assert.rejects(
        quoteAssessmentOrder(user, { ...input, promotion: adminCode }),
        /unavailable/,
      );
      await saveConsultationCode(id, {
        ...custom,
        create: false,
        active: true,
        discount: 5000,
      });
      assert.equal(
        (await consultationCodes(adminCode))[0].discount_pence,
        5000,
      );
      // Legacy reservations count toward the editable live cap.
      const [founding] = await consultationCodes(input.promotion);
      assert.ok(founding.max_redemptions);
      const places =
        founding.max_redemptions - founding.redeemed - founding.reserved;
      assert.ok(places > 0);
      const holds = await query<{ id: string }>(
        `INSERT INTO director.assessment_orders
         (report_id,review_id,framework,tier,stripe_account,livemode,state,list_pence,amount_pence,discount_pence,credit_pence,meeting_promo_code,expires_at)
         SELECT gen_random_uuid(),$1,'claims','human',$2,true,'creating',5000,5000,0,0,$3,now()+interval '1 hour'
         FROM generate_series(1,$4::int) RETURNING id`,
        [review, shedMerchant, input.promotion, places],
      );
      await assert.rejects(
        quoteAssessmentOrder(user, input),
        /promotion is unavailable/,
      );
      await query(
        "UPDATE director.assessment_orders SET state='expired' WHERE id=$1",
        [holds[0].id],
      );
      const offer = await quoteAssessmentOrder(user, input);
      assert.equal(offer.quote?.due, 9900);
      const [a, b] = await Promise.all([
        openAssessmentOrder(user, { ...input, due: 9900 }),
        openAssessmentOrder(user, { ...input, due: 9900 }),
      ]);
      assert.ok(a.id && b.id);
      assert.equal(a.id, b.id);
      assert.equal(opens, 1);
      assert.ok((await consultationCodes("FOUNDING50"))[0].reserved >= 1);
      const ref = a.id;
      assert.equal((await assessmentOrderStatus(user, ref)).state, "open");
      session.status = "complete";
      session.payment_status = "paid";
      session.payment_intent = {
        id: "pi_" + id.replaceAll("-", ""),
        currency: "gbp",
        status: "succeeded",
        amount_received: 5000,
        metadata: session.metadata,
        latest_charge: {
          id: "ch_fixture",
          paid: true,
          captured: true,
          amount_captured: 5000,
          amount_refunded: 0,
          created: Math.floor(Date.now() / 1000),
          disputed: false,
          balance_transaction: { currency: "gbp", fee: 100 },
        },
      };
      assert.equal(
        (await assessmentOrderStatus(user, ref)).meetingState,
        "confirmed",
      );
      assert.equal(confirmations, 1);
      assert.equal(await assessmentLevel(user, review), "human");
      assert.equal(
        (await purchasedReports(user, review, requireAssessmentStripe()))[0]
          .tier,
        "ultimate",
      );
      await assert.rejects(completeMeeting(ref));
      await query(
        "UPDATE director.assessment_orders SET meeting_at=now()-interval '1 hour' WHERE id=$1",
        [ref],
      );
      await Promise.all([completeMeeting(ref), completeMeeting(ref)]);
      await syncMeetingBooks();
      await syncMeetingBooks();
      assert.equal(sends, 3);

      // A new Human bundle only becomes available once its labour costs and capacity are supplied.
      await query(
        "INSERT INTO director.reports(id,owner_id,title,sha256,file_bytes,consent_version,pages,commercial_model,free_perspective) SELECT $1,owner_id,title,$1::uuid::text,file_bytes,consent_version,pages,'snapshot_v1','claims' FROM director.reports WHERE id=$2",
        [bundleReport, report],
      );
      await query(
        "INSERT INTO director.reviews(id,report_id,framework,version,status,result) SELECT $1,$2,framework,version,status,result FROM director.reviews WHERE id=$3",
        [bundleReview, bundleReport, review],
      );
      const bundleInput = {
        review: bundleReview,
        tier: "human" as const,
        slot: input.slot,
        due: 9900,
      };
      await assert.rejects(
        quoteAssessmentOrder(user, bundleInput),
        /unavailable/,
      );
      const policy = structuredClone(defaultCommercialPolicy);
      Object.assign(policy, {
        humanCapacity: 1,
        paymentFixedPence: 20,
        paymentFeeBps: 150,
        taxBps: 0,
      });
      Object.assign(policy.tiers.human, {
        labour: 4000,
        ai: 100,
        overhead: 50,
        basis: "Synthetic integration assumptions.",
      });
      await query(
        "UPDATE director.commercial_policy SET settings=$1 WHERE singleton",
        [JSON.stringify(policy)],
      );
      const humanBundle = await openAssessmentOrder(user, bundleInput);
      assert.ok(humanBundle.id);
      assert.equal(await customerHumanReview(id, bundleReview), null);
      assert.deepEqual(
        await purchasedReports(user, bundleReview, requireAssessmentStripe()),
        [],
      );
      const bundleIntent = {
        id: "pi_" + humanBundle.id.replaceAll("-", ""),
        currency: "gbp",
        status: "succeeded",
        amount_received: 5000,
        metadata: session.metadata,
        latest_charge: {
          id: "ch_bundle",
          paid: true,
          captured: true,
          amount_captured: 5000,
          amount_refunded: 0,
          created: Math.floor(Date.now() / 1000),
          disputed: false,
          balance_transaction: { currency: "gbp", fee: 100 },
        },
      };
      Object.assign(session, {
        status: "complete",
        payment_status: "paid",
        payment_intent: bundleIntent,
      });
      await Promise.all([
        assessmentOrderStatus(user, humanBundle.id),
        assessmentOrderStatus(user, humanBundle.id),
      ]);
      assert.equal(
        (await customerHumanReview(id, bundleReview))?.status,
        "booked",
      );
      assert.equal(
        (await customerHumanReview(id, bundleReview))?.judgement,
        null,
      );
      const bundleRows = await purchasedReports(
        user,
        bundleReview,
        requireAssessmentStripe(),
      );
      assert.deepEqual(
        bundleRows.map((row) => row.framework),
        ["claims", "excellence", "report"],
      );
      assert.equal(confirmations, 2);
      assert.equal(
        (
          await query(
            "SELECT order_id FROM director.human_reviews WHERE order_id=$1",
            [humanBundle.id],
          )
        ).length,
        1,
      );
      // The completed results offer must honour previous payments and reject
      // bookings before release or where an included review is available.
      const paidReview = randomUUID(),
        ultimate = randomUUID();
      await query(
        "INSERT INTO director.reports(id,owner_id,title,sha256,file_bytes,consent_version,pages,commercial_model,free_perspective) SELECT $1,owner_id,title,$1::uuid::text,file_bytes,consent_version,pages,'snapshot_v1','claims' FROM director.reports WHERE id=$2",
        [paidReport, report],
      );
      await query(
        "INSERT INTO director.reviews(id,report_id,framework,version,status,result) SELECT $1,$2,framework,version,status,result FROM director.reviews WHERE id=$3",
        [paidReview, paidReport, review],
      );
      await query(
        `INSERT INTO director.assessment_orders(id,owner_id,report_id,review_id,framework,tier,stripe_account,livemode,bundle,state,list_pence,
        discount_pence,credit_pence,amount_pence,paid_pence,stripe_intent_id,expires_at,paid_at)
        VALUES($1,$2,$3,$4,'claims','ultimate',$5,true,true,'paid',2900,0,0,2900,2900,$6,now()+interval '1 hour',now())`,
        [ultimate, id, paidReport, paidReview, shedMerchant, "pi_" + ultimate],
      );
      const professional = {
        ...bundleInput,
        review: paidReview,
        chosenPence: 15000,
        due: 12100,
      };
      await assert.rejects(
        quoteAssessmentOrder(user, professional, true),
        /completed Ultimate/,
      );
      await query(
        `INSERT INTO director.paid_perspectives(order_id,report_id,framework,requested_model,result)
        SELECT $1,$2,f,$3,'{"quality":{"version":"evidence-v1"}}'::jsonb FROM unnest(ARRAY['claims','report','excellence']) f`,
        [ultimate, paidReport, policy.ultimateModel],
      );
      await assert.rejects(
        quoteAssessmentOrder(user, professional, true),
        /paused/,
      );
      // A fixed-price appointment is available with a positive cap even
      // when the flexible package lacks a documented cost basis.
      policy.tiers.human = structuredClone(defaultCommercialPolicy.tiers.human);
      policy.humanCapacity = 2;
      await query(
        "UPDATE director.commercial_policy SET settings=$1 WHERE singleton",
        [JSON.stringify(policy)],
      );
      await query(
        "INSERT INTO director.founding_50_places(organisation_key,order_id,place) VALUES($1,$2,1)",
        [id, ultimate],
      );
      try {
        await assert.rejects(
          openAssessmentOrder(user, professional, true),
          /completed Ultimate/,
        );
      } finally {
        await query(
          "DELETE FROM director.founding_50_places WHERE order_id=$1",
          [ultimate],
        );
      }
      const { quote } = await quoteAssessmentOrder(user, professional, true);
      assert.equal(quote?.list, 15000);
      assert.equal(quote?.credit, 2900);
      assert.equal(quote?.due, 12100);
      await assert.rejects(
        openAssessmentOrder(user, { ...professional, due: 5000 }, true),
        /price has changed/,
      );
      const booking = await openAssessmentOrder(user, professional, true);
      assert.equal(
        (await openAssessmentOrder(user, professional, true)).id,
        booking.id,
      );
      assert.equal(opens, 3);
      Object.assign(session, {
        status: "complete",
        payment_status: "paid",
        payment_intent: {
          ...bundleIntent,
          id: "pi_" + randomUUID().replaceAll("-", ""),
          metadata: session.metadata,
        },
      });
      assert.equal(
        (await assessmentOrderStatus(user, booking.id!)).meetingState,
        "confirmed",
      );
      assert.equal(confirmations, 3);
      const reused = await query(
        "SELECT 1 FROM director.paid_perspectives WHERE order_id=$1 AND reused_order_id=$2 AND result IS NOT NULL",
        [booking.id, ultimate],
      );
      assert.equal(reused.length, 3);
    } finally {
      globalThis.fetch = oldFetch;
      await query(
        "UPDATE director.commercial_policy SET settings=$1 WHERE singleton",
        [JSON.stringify(originalPolicy.settings)],
      );
      await query(
        "DELETE FROM director.assessment_orders WHERE review_id=$1 AND owner_id IS NULL",
        [review],
      );
      await query(
        "DELETE FROM director.assessment_payment_events WHERE order_id IN (SELECT id FROM director.assessment_orders WHERE owner_id=$1)",
        [id],
      );
      await query(
        "DELETE FROM director.assessment_project_credits WHERE owner_id=$1",
        [id],
      );
      await query("DELETE FROM director.assessment_orders WHERE owner_id=$1", [
        id,
      ]);
      await query("DELETE FROM director.reports WHERE id=ANY($1::uuid[])", [
        [report, bundleReport, paidReport],
      ]);
      await query("DELETE FROM director.users WHERE id=$1", [id]);
      await query(
        "DELETE FROM director.consultation_promotions WHERE code=$1",
        [adminCode],
      );
      await database().end();
    }
  },
);
