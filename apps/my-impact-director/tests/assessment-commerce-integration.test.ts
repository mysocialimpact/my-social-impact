import { reserveRequest } from "../src/lib/assessment-limits";
import { compactFixture } from "./compact-fixture";
import { createHmac, randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { test } from "node:test";
import { PDFDocument } from "pdf-lib";
import {
  purchasedReports,
  processPaidAssessment,
  type PaidReport,
  retryPaidAssessment,
} from "../src/lib/paid-assessments";
import { includedFounding50Session } from "../src/lib/founding-50";
import { requireAssessmentStripe } from "../src/lib/assessment-stripe";
import { criteria } from "../src/lib/rubric";
import { processOne } from "../src/lib/pipeline";
import { createReview, getReview, startFramework } from "../src/lib/reviews";
import { workspaces } from "../src/lib/workspace";
import { database, query } from "../src/lib/db";
import type { Identity } from "../src/lib/auth";
import {
  managePublication,
  readPublication,
} from "../src/lib/publication-sharing";
import {
  assessmentAccess,
  assessmentLevel,
  assessmentOrderStatus,
  openAssessmentOrder,
  quoteAssessmentOrder,
} from "../src/lib/assessment-orders";
import {
  assessmentCommerceOverview,
  customerProjectCredits,
  manageAssessmentCommerce,
} from "../src/lib/assessment-commerce-admin";
import {
  assessmentPrices,
  type AssessmentTier,
} from "../src/lib/assessment-pricing";
import { POST as webhook } from "../src/app/api/assessment-checkout/webhook/route";

import { firstOpinion } from "./fixtures/art-director";
import {
  stream,
  designFindings,
  designAudit,
} from "./fixtures/calibrated-design";

type StripeSession = {
  id: string;
  client_secret: string;
  currency: string;
  livemode: boolean;
  mode: string;
  amount_total: number;
  total_details: { amount_discount: number; amount_tax: number };
  status: string;
  payment_status: string;
  metadata: { payment_type: string; assessment_order: string };
  payment_intent: null | {
    id: string;
    status: string;
    currency: string;
    amount_received: number;
    metadata: StripeSession["metadata"];
    latest_charge: {
      id: string;
      paid: boolean;
      captured: boolean;
      amount_captured: number;
      amount_refunded: number;
      created: number;
      disputed: boolean;
      balance_transaction: { currency: string; fee: number };
    };
  };
};

test(
  "persisted checkout and project credits reconcile signed Stripe events, promotion limits and concurrent retries",
  {
    skip: process.env.RUN_DATABASE_TESTS !== "1",
    timeout: 45000,
  },
  async () => {
    const url = new URL(process.env.DATABASE_URL!);
    assert.equal(url.pathname, "/my_impact_director_validation");
    const tag = "assessment-qa-" + randomUUID();
    const env = {
      REVIEWS_ENABLED: "true",
      OPENAI_API_KEY: "synthetic-contract-only",
      CRON_SECRET: "synthetic-contract-only",
      VERCEL_ENV: "preview",
      VERCEL_TARGET_ENV: "preview",
      ASSESSMENT_CHECKOUT_SANDBOX: "true",
      ASSESSMENT_STRIPE_ACCOUNT: "acct_assessmentfixture",
      ASSESSMENT_STRIPE_SECRET_KEY: "sk_test_contract_only",
      ASSESSMENT_STRIPE_PUBLISHABLE_KEY: "pk_test_contract_only",
      ASSESSMENT_STRIPE_WEBHOOK_SECRET: "whsec_contract_only",
      ASSESSMENT_STRIPE_ADVANCED_PRICE: "price_advanced",
      ASSESSMENT_STRIPE_ULTIMATE_PRICE: "price_ultimate",
      ASSESSMENT_STRIPE_HUMAN_PRICE: "price_human",
    };
    const before = Object.fromEntries(
      Object.keys(env).map((key) => [key, process.env[key]]),
    );
    Object.assign(process.env, env);
    const sessions = new Map<string, StripeSession>();
    const attempts = new Map<string, string>();
    const creating = new Set<string>();
    const disputes = new Map<string, object[]>();
    const activeCodes = new Map([
      ["promo_first", { code: "QA50", max: 2 }],
      ["promo_last", { code: "QALAST", max: 1 }],
    ]);
    let stripeCreates = 0;
    let stripeRequests = 0;
    let live = false;
    const models: string[] = [];
    let compactCalls = 0;
    const designSteps: string[] = [];
    let bundleModelCalls = 0;
    const paidPrefixes = new Map<string, string>();
    let corruptCitation = true;
    let challengeOnce = true;
    const originalFetch = globalThis.fetch;

    globalThis.fetch = async (input, options) => {
      const endpoint = new URL(String(input));
      if (endpoint.origin === "https://api.openai.com") {
        const { model, response_format, messages } = JSON.parse(
          String(options?.body),
        );
        if (
          response_format.json_schema.schema.properties.observationEvidenceIds
        ) {
          const input = JSON.parse(messages[1].content[0].text);
          assert.match(input.passages[0].quote, /attendance/);
          return Response.json({
            id: "synthetic",
            model,
            usage: { prompt_tokens: 200, completion_tokens: 100 },
            choices: [
              {
                finish_reason: "stop",
                message: {
                  content: JSON.stringify({
                    organisation: "Test Community Group",
                    reportTitle: "Test report",
                    reportingPeriod: null,
                    observation:
                      "The report documents attendance at local workshops.",
                    observationEvidenceIds: [input.passages[0].id],
                    criteria: Object.fromEntries(
                      criteria("claims").map(({ id }) => [
                        id,
                        {
                          status: "assessed",
                          score: 2,
                          reason: "The text supplies partial support.",
                          evidenceIds: [input.passages[0].id],
                        },
                      ]),
                    ),
                  }),
                },
              },
            ],
          });
        }
        const body = JSON.parse(String(options?.body));
        if (body.stream) {
          const message = JSON.parse(messages.at(-1).content[0].text);
          if (message.coverage) {
            designSteps.push("survey");
            return stream(model, firstOpinion(message.physicalPages));
          }
          if (message.survey) {
            designSteps.push("director");
            const { observations, ...opinion } = firstOpinion([1]);
            assert.equal(message.survey.length, observations.length);
            return stream(model, opinion);
          }
          if (message.initialFindings) {
            designSteps.push("audit");
            return designAudit(model);
          }
          if (message.independentEditorialReview) {
            designSteps.push("score");
            assert.equal(model, "gpt-6.1-sol");
            compactCalls++;
            return stream(model, { findings: designFindings() });
          }
        }
        if (response_format.json_schema.schema.properties.findings) {
          compactCalls++;
          return compactFixture(JSON.parse(String(options?.body)));
        }
        if (!response_format.json_schema.schema.properties.sections) {
          bundleModelCalls++;
          const task = messages.at(-1).content;
          const input = JSON.parse(task[0].text);
          assert.equal(
            messages.length === 3,
            !!input.principles || !!input.tests,
          );
          const tier = model === "gpt-6-astra" ? "high" : "medium";
          const request = JSON.parse(String(options?.body));
          assert.equal(request.reasoning_effort, tier);
          if (input.principles || input.tests) {
            assert.match(
              JSON.parse(messages[1].content).passages[0].quote,
              /attendance/,
            );
            assert.match(request.prompt_cache_key, /^[a-f0-9]{64}$/);
            const prefix = JSON.stringify([
              messages[0],
              messages[1],
              response_format,
            ]);
            const prior = paidPrefixes.get(request.prompt_cache_key);
            if (prior) assert.equal(prefix, prior);
            paidPrefixes.set(request.prompt_cache_key, prefix);
          }
          const criterion = (id: string, pages: number[]) => ({
            id,
            score: 2,
            rationale:
              "Attendance is documented with its measurement limitations.",
            status: "assessed",
            limitation: null,
            evidenceIds:
              corruptCitation && id === "claims.1.1" ? [1, 9999] : [1],
            visualPages: pages,
          });
          let result;
          if (input.pages) {
            assert.equal(
              task.filter((p: { type: string }) => p.type === "image_url")
                .length,
              input.pages.length,
            );
            result = {
              observations: input.pages.map((page: number) => ({
                page,
                readable: true,
                description: "An attendance table appears on this page.",
              })),
            };
          } else if (input.principles) {
            result = {
              principles: input.principles.map(
                ({
                  principle,
                  tests,
                  inspectedPages,
                }: {
                  principle: string;
                  tests: { id: string }[];
                  inspectedPages: number[];
                }) => ({
                  principle,
                  finding: "The report states what the programme recorded.",
                  uncertainty: "The outcomes cannot be independently checked.",
                  action:
                    "Support the next report with comparative outcome data for " +
                    tests[0].id +
                    ".",
                  recoveredPages: [],
                  ...(response_format.json_schema.schema.properties.principles
                    .items.properties.challenge
                    ? {
                        challenge:
                          "Attendance alone does not demonstrate programme effectiveness.",
                        example:
                          "Show before and after outcomes alongside the attendance measure.",
                      }
                    : {}),
                  criteria: tests.map((t) => criterion(t.id, inspectedPages)),
                }),
              ),
            };
            if (input.framework === "Social Impact Claims Code")
              corruptCitation = false;
          } else if (input.tests) {
            assert.equal(input.tests.length, 1);
            assert.ok(["claims.1.1", "claims.2.1"].includes(input.tests[0].id));
            result = {
              criteria: input.tests.map((t: { id: string }) =>
                criterion(t.id, input.inspectedPages),
              ),
              recoveredPages: [],
            };
          } else {
            const design = input.framework === "The Impact Design Review";
            if (design) {
              assert.ok(input.visualObservations.length > 0);
              assert.ok(
                task.some((p: { type: string }) => p.type === "image_url"),
              );
            }
            const dispute =
              challengeOnce && input.framework === "Social Impact Claims Code";
            if (dispute) challengeOnce = false;
            result = {
              summary:
                "Begin with the most practical opportunities in the source.",
              headline: "The report establishes attendance.",
              strength: "Clear participation counts.",
              weakness: "The outcome changes are unclear.",
              amendments: [],
              disputes: dispute
                ? [
                    {
                      id: "claims.2.1",
                      reason: "Recheck proportionality against the source.",
                    },
                  ]
                : [],
              priorities: input.sections.map(
                (s: { principle: string }) => s.principle,
              ),
              ...(design
                ? {
                    editorial: {
                      verdict:
                        "The table is easy to find but comparisons are unclear.",
                      attention: "A strong heading introduces a busy page.",
                      scoreConsistency: "consistent",
                      scoreExplanation:
                        "The partial evidence matches the observed weaknesses.",
                      readerTest: Object.fromEntries(
                        ["outcomes", "scale", "limitations", "nextSteps"].map(
                          (k) => [
                            k,
                            {
                              finding:
                                "The table identifies an attendance measure.",
                              page: 1,
                              access: "effortful",
                            },
                          ],
                        ),
                      ),
                    },
                  }
                : {}),
            };
          }
          return Response.json({
            id: "synthetic",
            model,
            choices: [
              {
                finish_reason: "stop",
                message: { content: JSON.stringify(result) },
              },
            ],
            usage: {
              prompt_tokens: 150,
              completion_tokens: 50,
              prompt_tokens_details: { cached_tokens: 16 },
              completion_tokens_details: { reasoning_tokens: 20 },
            },
          });
        }
        assert.deepEqual(
          response_format.json_schema.schema.properties.sections.items
            .properties.sourceIds.items.enum,
          ["P1.1"],
        );
        models.push(model);
        const result = {
          summary:
            "This is a synthetic evidence-grounded report for the test fixture.",
          sections: [
            ...new Set(criteria("claims").map((c) => c.principle)),
          ].map((principle) => ({
            principle,
            finding:
              "The supplied report records a specific observation about its programme.",
            uncertainty: "Independent corroboration is unavailable.",
            action: "Record corroborating evidence in the next report.",
            sourceIds: ["P1.1"],
          })),
        };
        return Response.json({
          id: "synthetic",
          model,
          choices: [
            {
              finish_reason: "stop",
              message: { content: JSON.stringify(result) },
            },
          ],
          usage: { prompt_tokens: 10, completion_tokens: 10 },
        });
      }
      assert.equal(endpoint.origin, "https://api.stripe.com");
      stripeRequests++;
      assert.equal(
        new Headers(options?.headers).get("authorization"),
        "Bearer " + process.env.ASSESSMENT_STRIPE_SECRET_KEY,
      );
      const path = endpoint.pathname.replace("/v1/", "");
      if (path === "account")
        return Response.json({
          id: env.ASSESSMENT_STRIPE_ACCOUNT,
          charges_enabled: true,
        });
      if (path.startsWith("prices/price_")) {
        const tier = path.slice("prices/price_".length) as AssessmentTier;
        return Response.json({
          id: "price_" + tier,
          currency: "gbp",
          active: true,
          type: "one_time",
          livemode: false,
          unit_amount: assessmentPrices[tier],
          product: {
            id: "prod_" + tier,
            active: true,
            metadata: { mid_assessment_tier: tier },
          },
        });
      }
      if (path.startsWith("promotion_codes/")) {
        const id = path.split("/").at(-1)!;
        const promo = activeCodes.get(id)!;
        return Response.json({
          id,
          active: true,
          livemode: false,
          code: promo.code,
          max_redemptions: promo.max,
          times_redeemed: 0,
          coupon: {
            valid: true,
            duration: "once",
            currency: "gbp",
            amount_off: 5000,
            applies_to: { products: ["prod_human"] },
          },
        });
      }
      if (path === "checkout/sessions") {
        const key = new Headers(options?.headers).get("idempotency-key")!;
        const prior = attempts.get(key);
        if (prior) return Response.json(sessions.get(prior));
        if (creating.has(key))
          return Response.json(
            { error: { code: "idempotency_key_in_use" } },
            { status: 409 },
          );
        creating.add(key);
        await new Promise((resolve) => setTimeout(resolve, 80));
        creating.delete(key);
        const id = (live ? "cs_live_" : "cs_test_") + ++stripeCreates;
        const params = options?.body as URLSearchParams;
        const amount =
          Number(params.get("line_items[0][price_data][unit_amount]")) ||
          assessmentPrices[
            params
              .get("line_items[0][price]")!
              .replace("price_", "") as AssessmentTier
          ];
        const discount = params.has("discounts[0][promotion_code]") ? 5000 : 0;
        const metadata = {
          payment_type: params.get("metadata[payment_type]")!,
          assessment_order: params.get("metadata[assessment_order]")!,
        };
        for (const [field, expected] of Object.entries({
          business_line: "MSI",
          product: "my-impact-director",
          income_stream: "report_sale",
          assessment_tier: live
            ? params.get("metadata[assessment_tier]")
            : (params.get("line_items[0][price]") ||
                params.get("line_items[0][price_data][product]"))!
                .split("_")
                .at(-1),
          assessment_order: params.get("client_reference_id"),
          assessment_framework: params.get("metadata[assessment_framework]"),
        })) {
          assert.ok(expected);
          assert.equal(params.get(`metadata[${field}]`), expected);
          assert.equal(
            params.get(`payment_intent_data[metadata][${field}]`),
            expected,
          );
        }
        assert.match(
          params.get("payment_intent_data[description]")!,
          /^MSI · My Impact Director · (Advanced AI|Ultimate AI|Human Intelligence)$/,
        );
        assert.equal(params.get("adaptive_pricing[enabled]"), "false");
        assert.equal(params.get("ui_mode"), "embedded");
        assert.equal(params.get("redirect_on_completion"), "never");
        const session = {
          id,
          metadata,
          client_secret: id + "_secret_fixture",
          currency: "gbp",
          livemode: live,
          mode: "payment",
          status: "open",
          payment_status: "unpaid",
          payment_intent: null,
          amount_total: amount - discount,
          total_details: { amount_discount: discount, amount_tax: 0 },
        };
        attempts.set(key, id);
        sessions.set(id, session);
        return Response.json(session);
      }
      if (path.startsWith("checkout/sessions/")) {
        return Response.json(sessions.get(path.split("/").at(-1)!));
      }
      if (path === "disputes") {
        return Response.json({
          has_more: false,
          data:
            disputes.get(endpoint.searchParams.get("payment_intent")!) || [],
        });
      }
      throw new Error("Unexpected Stripe path " + path);
    };

    async function reviewer(
      suffix: string,
      framework = "claims",
      existingUser?: Identity,
    ) {
      const user = existingUser ?? {
        id: tag + "-" + suffix,
        email: suffix + "@example.invalid",
        emailVerified: true,
        name: "QA",
        founder: false,
      };
      const report = randomUUID();
      const review = randomUUID();
      if (!existingUser) {
        await query(
          "INSERT INTO director.users(id,email,name,email_verified_at) VALUES($1,$2,'QA',now())",
          [user.id, user.email],
        );
      }
      await query(
        "INSERT INTO director.reports(id,owner_id,title,sha256,file_bytes,consent_version) VALUES($1::uuid,$2,'Commerce fixture',$1::uuid::text,$3,'qa')",
        [report, user.id, Buffer.from("fixture")],
      );
      await query(
        "INSERT INTO director.reviews(id,report_id,version,framework,status,result) VALUES($1,$2,'qa',$3,'complete',$4)",
        [
          review,
          report,
          framework,
          JSON.stringify({ scores: { [framework]: {} } }),
        ],
      );
      return { user, review, report };
    }

    async function signedEvent(
      type: string,
      object: object,
      eventId = "evt_" + randomUUID().replaceAll("-", ""),
      valid = true,
    ) {
      const body = JSON.stringify({
        id: eventId,
        type,
        livemode: live,
        data: { object },
      });
      const seconds = Math.floor(Date.now() / 1000);
      const signature = createHmac(
        "sha256",
        valid ? env.ASSESSMENT_STRIPE_WEBHOOK_SECRET : "other",
      )
        .update(seconds + "." + body)
        .digest("hex");
      return webhook(
        new Request("http://localhost/api/assessment-checkout/webhook", {
          method: "POST",
          headers: { "stripe-signature": "t=" + seconds + ",v1=" + signature },
          body,
        }),
      );
    }

    type Order = Awaited<ReturnType<typeof openAssessmentOrder>>;
    function processorSession(order: Order) {
      assert.ok("id" in order);
      const session = [...sessions.values()].find(
        (entry) => entry.metadata.assessment_order === order.id,
      );
      assert.ok(session);
      return session;
    }
    async function capture(order: Order) {
      const session = processorSession(order);
      const id = "pi_" + session.id.slice("cs_test_".length);
      session.status = "complete";
      session.payment_status = "paid";
      session.payment_intent = {
        id,
        status: "succeeded",
        currency: "gbp",
        amount_received: session.amount_total,
        metadata: session.metadata,
        latest_charge: {
          id: "ch_" + id.slice(3),
          paid: true,
          captured: true,
          amount_captured: session.amount_total,
          amount_refunded: 0,
          created: Math.floor(Date.now() / 1000),
          disputed: false,
          balance_transaction: { currency: "gbp", fee: 40 },
        },
      };
      const object = { id: session.id, metadata: session.metadata };
      assert.equal(
        (
          await signedEvent(
            "checkout.session.completed",
            object,
            undefined,
            false,
          )
        ).status,
        400,
      );
      const eventId = "evt_" + randomUUID().replaceAll("-", "");
      const [first, duplicate] = await Promise.all([
        signedEvent("checkout.session.completed", object, eventId),
        signedEvent("checkout.session.completed", object, eventId),
      ]);
      for (const result of [first, duplicate])
        assert.equal(result.status, 200, await result.text());
      return session.payment_intent;
    }

    try {
      const fixture = await reviewer("main");
      await query(
        "INSERT INTO director.completed_reports(report_id,owner_id) VALUES($1,$2)",
        [fixture.report, fixture.user.id],
      );
      const document = await PDFDocument.create();
      document.addPage();
      const upload = Buffer.from(await document.save());
      await assert.rejects(
        createReview(
          fixture.user,
          upload,
          "Second assessment.pdf",
          true,
          false,
          null,
          true,
        ),
        {
          code: "REVIEW_ALLOWANCE",
        },
      );
      for (let i = 0; i < 2; i++) {
        await query(
          "INSERT INTO director.completed_reports(report_id,owner_id) VALUES($1,$2)",
          [randomUUID(), fixture.user.id],
        );
      }
      assert.ok(
        (
          await createReview(
            { ...fixture.user, founder: true },
            upload,
            "Internal assessment.pdf",
            true,
            false,
            null,
            true,
          )
        ).id,
      );
      const otherFramework = await reviewer(
        "same-owner",
        "excellence",
        fixture.user,
      );
      const otherOwner = await reviewer("foreign");
      const internal = { ...fixture.user, founder: true };
      await assert.rejects(
        quoteAssessmentOrder(otherOwner.user, {
          review: fixture.review,
          tier: "advanced",
        }),
        { status: 404 },
      );
      await assert.rejects(
        openAssessmentOrder(fixture.user, {
          review: fixture.review,
          tier: "advanced",
          due: 1,
        }),
        { status: 409 },
      );
      await assert.rejects(
        manageAssessmentCommerce(fixture.user, {
          action: "redeem",
          id: randomUUID(),
          projectRef: "INV-100",
          projectFee: 100000,
          commissionedAt: new Date().toISOString(),
        }),
        { status: 403 },
      );

      for (const [code, stripeCodeId, limit] of [
        ["QA50", "promo_first", 2],
        ["QALAST", "promo_last", 1],
      ] as const) {
        await manageAssessmentCommerce(internal, {
          action: "promotion",
          code,
          stripeCodeId,
          limit,
          discount: 5000,
          starts: new Date(Date.now() - 60_000).toISOString(),
          ends: null,
          eligibility: "first_human_purchase",
          active: true,
        });
      }

      const [advanced, retry] = await Promise.all([
        openAssessmentOrder(fixture.user, {
          review: fixture.review,
          tier: "advanced",
          due: 1900,
        }),
        openAssessmentOrder(fixture.user, {
          review: fixture.review,
          tier: "advanced",
          due: 1900,
        }),
      ]);
      assert.ok("id" in advanced && "id" in retry);
      assert.equal(advanced.id, retry.id);
      assert.equal(stripeCreates, 1);
      assert.equal(
        await assessmentLevel(fixture.user, fixture.review),
        "everyday",
      );
      assert.equal(
        (await assessmentOrderStatus(fixture.user, advanced.id!)).state,
        "open",
      );
      await assert.rejects(
        assessmentOrderStatus(otherOwner.user, advanced.id!),
        { status: 404 },
      );
      await assert.rejects(
        openAssessmentOrder(fixture.user, {
          review: fixture.review,
          tier: "ultimate",
          due: 2900,
        }),
        { status: 409 },
      );
      await capture(advanced);
      assert.equal(
        (await assessmentOrderStatus(fixture.user, advanced.id!)).state,
        "paid",
      );
      assert.equal(
        (
          await quoteAssessmentOrder(otherFramework.user, {
            review: otherFramework.review,
            tier: "ultimate",
          })
        ).quote?.due,
        2900,
      );

      const ultimate = await openAssessmentOrder(fixture.user, {
        review: fixture.review,
        tier: "ultimate",
        due: 1000,
      });
      await capture(ultimate);
      const humanQuote = await quoteAssessmentOrder(fixture.user, {
        review: fixture.review,
        tier: "human",
        promotion: "QA50",
      });
      assert.equal(humanQuote.quote?.due, 7000);
      const human = await openAssessmentOrder(fixture.user, {
        review: fixture.review,
        tier: "human",
        due: 7000,
        promotion: "QA50",
      });
      const humanIntent = await capture(human);
      assert.equal(
        await assessmentLevel(fixture.user, fixture.review),
        "human",
      );
      const [credit] = (await customerProjectCredits(fixture.user)) as {
        id: string;
        available_pence: number;
        status: string;
      }[];
      assert.equal(credit.available_pence, 9900);
      assert.equal(credit.status, "available");
      assert.deepEqual(await customerProjectCredits(otherOwner.user), []);
      await assert.rejects(
        quoteAssessmentOrder(otherFramework.user, {
          review: otherFramework.review,
          tier: "human",
          promotion: "QA50",
        }),
        { status: 409 },
      );

      const redemption = {
        action: "redeem",
        id: credit.id,
        projectRef: "INV-100",
        commissionedAt: new Date().toISOString(),
        projectFee: 100000,
      } as const;
      const [redeemed, duplicate] = await Promise.allSettled([
        manageAssessmentCommerce(internal, redemption),
        manageAssessmentCommerce(internal, redemption),
      ]);
      const success = [redeemed, duplicate].find(
        (item) => item.status === "fulfilled",
      );
      assert.deepEqual(success?.value, { applied: 9900, remaining: 90100 });
      assert.equal(
        [redeemed, duplicate].filter((item) => item.status === "rejected")
          .length,
        1,
      );

      humanIntent.latest_charge.disputed = true;
      disputes.set(humanIntent.id, [
        { status: "needs_response", currency: "gbp", amount: 7000 },
      ]);
      assert.equal(
        (
          await signedEvent("charge.dispute.created", {
            payment_intent: humanIntent.id,
          })
        ).status,
        200,
      );
      assert.equal(
        (await customerProjectCredits(fixture.user))[0].status,
        "reconcile",
      );
      assert.equal(
        await assessmentLevel(fixture.user, fixture.review),
        "ultimate",
      );
      disputes.set(humanIntent.id, [
        { status: "lost", currency: "gbp", amount: 7000 },
      ]);
      assert.equal(
        (
          await signedEvent("charge.dispute.closed", {
            payment_intent: humanIntent.id,
          })
        ).status,
        200,
      );
      assert.equal(
        await assessmentLevel(fixture.user, fixture.review),
        "ultimate",
      );

      disputes.set(humanIntent.id, [
        { status: "won", currency: "gbp", amount: 7000 },
      ]);
      assert.equal(
        (
          await signedEvent("charge.dispute.closed", {
            payment_intent: humanIntent.id,
          })
        ).status,
        200,
      );
      assert.equal(
        (await customerProjectCredits(fixture.user))[0].status,
        "redeemed",
      );
      humanIntent.latest_charge.amount_refunded = 7000;
      assert.equal(
        (
          await signedEvent("charge.refunded", {
            payment_intent: humanIntent.id,
          })
        ).status,
        200,
      );
      assert.equal(
        (await customerProjectCredits(fixture.user))[0].status,
        "reconcile",
      );
      assert.equal(
        await assessmentLevel(fixture.user, fixture.review),
        "ultimate",
      );

      const directUltimate = await reviewer("ultimate-direct");
      const directUltimateOrder = await openAssessmentOrder(
        directUltimate.user,
        {
          review: directUltimate.review,
          tier: "ultimate",
          due: 2900,
        },
      );
      await capture(directUltimateOrder);
      assert.equal(
        await assessmentLevel(directUltimate.user, directUltimate.review),
        "ultimate",
      );

      const advancedOnly = await reviewer("advanced-to-human");
      const advancedOnlyOrder = await openAssessmentOrder(advancedOnly.user, {
        review: advancedOnly.review,
        tier: "advanced",
        due: 1900,
      });
      await capture(advancedOnlyOrder);
      const humanFromAdvanced = await openAssessmentOrder(advancedOnly.user, {
        review: advancedOnly.review,
        tier: "human",
        promotion: "QA50",
        due: 8000,
      });
      await capture(humanFromAdvanced);
      assert.equal(
        (await customerProjectCredits(advancedOnly.user))[0].available_pence,
        9900,
      );
      const upgrade = await assessmentCommerceOverview();
      assert.equal(
        upgrade.promotions.find((row) => row.code === "QA50")?.redeemed,
        2,
      );

      const direct = await openAssessmentOrder(otherOwner.user, {
        review: otherOwner.review,
        tier: "human",
        due: 14900,
      });
      await capture(direct);
      assert.equal(
        (await customerProjectCredits(otherOwner.user))[0].available_pence,
        14900,
      );
      const one = (await customerProjectCredits(advancedOnly.user))[0];
      const two = (await customerProjectCredits(otherOwner.user))[0];
      const project = {
        action: "redeem",
        projectRef: "INV-CAPPED",
        projectFee: 10000,
        commissionedAt: new Date().toISOString(),
      } as const;
      assert.deepEqual(
        await manageAssessmentCommerce(internal, {
          ...project,
          id: String(one.id),
        }),
        { applied: 9900, remaining: 100 },
      );
      assert.deepEqual(
        await manageAssessmentCommerce(internal, {
          ...project,
          id: String(two.id),
          projectRef: "inv-capped",
        }),
        { applied: 100, remaining: 0 },
      );

      const candidates = await Promise.all([
        reviewer("last-a"),
        reviewer("last-b"),
      ]);
      const finalOffers = await Promise.allSettled(
        candidates.map((candidate) =>
          openAssessmentOrder(candidate.user, {
            review: candidate.review,
            tier: "human",
            due: 9900,
            promotion: "QALAST",
          }),
        ),
      );
      assert.equal(
        finalOffers.filter((entry) => entry.status === "fulfilled").length,
        1,
      );
      const overview = await assessmentCommerceOverview();
      const active = overview.promotions.find((row) => row.code === "QALAST");
      assert.equal(active?.reserved, 1);
      const seeded = overview.promotions.find(
        (row) => row.code === "FOUNDING50",
      );
      assert.equal(seeded?.max_redemptions, 50);
      assert.equal(seeded?.active, false);
      // Run production-mode branches against local transports only. A test
      // purchase in the same scope must never pay for a live entitlement.
      live = true;
      Object.assign(process.env, {
        VERCEL_ENV: "production",
        VERCEL_TARGET_ENV: "production",
        ASSESSMENT_CHECKOUT_SANDBOX: "false",
        ASSESSMENT_STRIPE_SECRET_KEY: "rk_live_contract_only",
        ASSESSMENT_STRIPE_PUBLISHABLE_KEY: "pk_live_contract_only",
      });
      const config = requireAssessmentStripe();
      const sampleText =
        "The programme recorded attendance at all twelve workshops.";
      await query("UPDATE director.reports SET pages=$2 WHERE id=$1", [
        fixture.report,
        JSON.stringify([
          { page: 1, readable: true, extraction: "text", text: sampleText },
        ]),
      ]);
      assert.equal(
        await assessmentLevel(fixture.user, fixture.review),
        "everyday",
      );
      await assert.rejects(
        quoteAssessmentOrder(fixture.user, {
          review: fixture.review,
          tier: "human",
        }),
        { status: 409 },
      );
      for (const [tier, due] of [
        ["advanced", 1900],
        ["ultimate", 1000],
      ] as const) {
        const order = await openAssessmentOrder(fixture.user, {
          review: fixture.review,
          tier,
          due,
        });
        const intent = await capture(order);
        assert.equal(intent.amount_received, due);
        const [before] = await purchasedReports(
          fixture.user,
          fixture.review,
          config,
        );
        assert.equal(before.status, "preparing");
        assert.ok(
          before.processing &&
            Number.isFinite(new Date(before.processing.startedAt).getTime()),
        );
        assert.deepEqual(
          (
            await Promise.all([
              processPaidAssessment(),
              processPaidAssessment(),
            ])
          ).sort(),
          [false, true],
        );
        const [ready] = await purchasedReports(
          fixture.user,
          fixture.review,
          config,
        );
        assert.equal(ready.status, "ready");
        assert.equal(ready.tier, tier);
        assert.equal(ready.model, models.at(-1));
        assert.equal(ready.result?.sections[0].evidence[0].quote, sampleText);
        assert.deepEqual(
          await purchasedReports(candidates[0].user, fixture.review, config),
          [],
        );
        if (tier === "ultimate") {
          intent.latest_charge.amount_refunded = due;
          assert.equal(
            (
              await signedEvent("charge.refunded", {
                payment_intent: intent.id,
              })
            ).status,
            200,
          );
          assert.deepEqual(
            (await purchasedReports(fixture.user, fixture.review, config)).map(
              (r) => r.tier,
            ),
            ["advanced"],
          );
        }
      }
      assert.deepEqual(models, ["gpt-6.1-sol", "gpt-6-astra"]);
      // Exercise the same stored PDF and owner from free ingestion through both paid tiers.
      const { user: buyer } = await reviewer("bundle");
      const displayOnly = await reviewer("other-bundle-reader");
      const source = await PDFDocument.create();
      source.addPage().drawText(sampleText, { x: 40, y: 650, size: 11 });
      const uploaded = await createReview(
        buyer,
        Buffer.from(await source.save()),
        "Review sample.pdf",
        true,
        false,
        null,
        true,
        "snapshot_v1",
      );
      assert.ok(await processOne(uploaded.id));
      // Simulate a Claims snapshot reserved before the Excellence-only launch.
      await query(
        "INSERT INTO director.free_snapshot_choices(owner_id,sha256,perspective) SELECT $1,r.sha256,'claims' FROM director.reports r JOIN director.reviews v ON v.report_id=r.id WHERE v.id=$2",
        [buyer.id, uploaded.id],
      );
      const child = await startFramework(buyer, uploaded.id, "claims");
      assert.ok(await processOne(child.id));
      assert.ok(await processOne(child.id));
      const snapshot = await getReview(buyer, child.id);
      assert.equal(snapshot.status, "complete");
      const bundle = {
        user: buyer,
        review: child.id,
        report: snapshot.report_id as string,
      };
      const secondReview = randomUUID();
      await query(
        "INSERT INTO director.reviews(id,report_id,version,framework,status,result) VALUES($1,$2,'qa-bundle','excellence','complete',$3)",
        [
          secondReview,
          bundle.report,
          JSON.stringify({ scores: { excellence: {} } }),
        ],
      );
      await query(
        "INSERT INTO director.review_grants(review_id,owner_id) VALUES($1,$2)",
        [bundle.review, displayOnly.user.id],
      );
      const initial = await openAssessmentOrder(bundle.user, {
        review: bundle.review,
        tier: "advanced",
        chosenPence: 2000,
        due: 2000,
      });
      assert.deepEqual(
        await purchasedReports(bundle.user, bundle.review, config),
        [],
      );
      const intent = await capture(initial);
      const pending = await purchasedReports(bundle.user, secondReview, config);
      assert.equal(pending.length, 3);
      for (const perspective of pending) {
        assert.equal(
          perspective.processing?.message,
          "Waiting for the assessment to start",
        );
      }
      const [started] = await workspaces(bundle.user, secondReview);
      assert.deepEqual(
        started.paid_assessments.map(
          (p: { generation: string }) => p.generation,
        ),
        ["queued", "queued", "queued"],
      );
      assert.ok(await processPaidAssessment());
      const [partial] = await query<{
        sections: PaidReport["sections"];
        last_error: string | null;
        result: unknown;
      }>(
        "SELECT sections,last_error,result FROM director.paid_perspectives WHERE order_id=$1 AND framework='claims'",
        [initial.id],
      );
      assert.equal(partial.last_error, null);
      assert.equal(partial.result, null);
      assert.equal(partial.sections[0].criteria?.length, 3);
      assert.equal(partial.sections[1].criteria?.length, 4);
      assert.equal(
        partial.sections[0].repairReasons?.["claims.1.1"],
        "QA_CITATION_claims.1.1",
      );
      const checkpoint = (
        await purchasedReports(bundle.user, secondReview, config)
      ).find((p) => p.framework === "claims")!;
      assert.ok(checkpoint);
      assert.equal(checkpoint.generation, "reviewing");
      assert.equal(
        checkpoint.processing?.message,
        "1 of 5 principles reviewed",
      );
      await query(
        "UPDATE director.paid_perspectives SET attempts=5,last_error='TEST_INTERRUPTED',next_attempt_at=now() WHERE order_id=$1 AND framework=$2",
        [checkpoint.orderId, checkpoint.framework],
      );
      const [interrupted] = await workspaces(bundle.user, secondReview);
      assert.equal(
        interrupted.paid_assessments.find(
          (p: { framework: string }) => p.framework === checkpoint.framework,
        )?.generation,
        "interrupted",
      );
      await assert.rejects(
        retryPaidAssessment(
          displayOnly.user,
          checkpoint.orderId!,
          checkpoint.framework!,
        ),
        { status: 404 },
      );
      await retryPaidAssessment(
        bundle.user,
        checkpoint.orderId!,
        checkpoint.framework!,
      );
      const resumed = (
        await purchasedReports(bundle.user, secondReview, config)
      ).find((p) => p.framework === checkpoint.framework);
      assert.equal(resumed?.completedSections, 1);
      assert.equal(resumed?.generation, "reviewing");
      // Two principles per request with unchanged evidence coverage, plus synthesis.
      for (let i = 0; i < 14; i++)
        assert.equal(await processPaidAssessment(), true);
      const waiting = await purchasedReports(bundle.user, secondReview, config);
      assert.equal(
        waiting.filter((p) => p.status === "ready" && p.result).length,
        2,
      );
      assert.equal(await processPaidAssessment(), true);
      const ready = await purchasedReports(bundle.user, secondReview, config);
      assert.deepEqual(
        ready.map((r) => [
          r.framework,
          r.status,
          r.result?.sections.reduce((n, s) => n + (s.criteria?.length ?? 0), 0),
        ]),
        [
          ["claims", "ready", 20],
          ["excellence", "ready", 20],
          ["report", "ready", 25],
        ],
      );
      assert.deepEqual(
        ready.map((r) => [r.scores?.overall, r.scores?.principles.length]),
        [
          [50, 5],
          [50, 5],
          [50, 5],
        ],
      );
      assert.equal(bundleModelCalls, 16);
      const logs = await query<{
        stage: string;
        work_items: string[];
        response_id: string;
        cached_input_tokens: number;
        reasoning_tokens: number;
        validation_issues: string[] | null;
        retry_reason: string | null;
      }>(
        "SELECT stage,work_items,response_id,cached_input_tokens,reasoning_tokens,validation_issues,retry_reason FROM director.report_ai_costs WHERE order_id=$1",
        [initial.id],
      );
      assert.equal(
        logs.filter((l) => l.stage === "criterion_repair").length,
        2,
      );
      assert.ok(
        logs.some((l) =>
          l.validation_issues?.includes("QA_CITATION_claims.1.1"),
        ),
      );
      assert.ok(
        logs.every(
          (l) =>
            l.response_id === "synthetic" &&
            l.cached_input_tokens === 16 &&
            l.reasoning_tokens === 20,
        ),
      );
      assert.ok(
        logs.some(
          (l) =>
            l.stage === "criterion_repair" &&
            l.retry_reason === "QA_CITATION_claims.1.1",
        ),
      );
      assert.ok(
        logs.some(
          (l) => l.stage === "visual_evidence" && l.work_items.includes("1"),
        ),
      );
      assert.ok(
        ready
          .find((r) => r.framework === "claims")!
          .result!.sections.some((s) =>
            s.repairedCriteria?.includes("claims.2.1"),
          ),
      );
      const [unvalidated] = await query(
        "UPDATE director.paid_perspectives SET result=result-'quality' WHERE framework='report' AND order_id=$1 RETURNING result",
        [initial.id],
      );
      assert.ok(unvalidated.result);
      const withheld = await purchasedReports(
        bundle.user,
        secondReview,
        config,
      );
      assert.ok(
        withheld.filter((r) => r.result && r.generation === "completed")
          .length === 2,
      );
      assert.ok(withheld.find((r) => r.framework === "report")!.qualityHold);
      await query(
        "UPDATE director.paid_perspectives SET result=$2 WHERE framework='report' AND order_id=$1",
        [
          initial.id,
          JSON.stringify(ready.find((r) => r.framework === "report")!.result),
        ],
      );
      assert.equal(await processPaidAssessment(), false);
      assert.deepEqual(
        await purchasedReports(displayOnly.user, bundle.review, config),
        [],
      );
      assert.equal(
        await assessmentLevel(displayOnly.user, bundle.review),
        "everyday",
      );
      const next = await quoteAssessmentOrder(
        bundle.user,
        {
          review: secondReview,
          tier: "ultimate",
        },
        true,
      );
      assert.equal(next.quote?.list, 2900);
      assert.equal(next.quote?.credit, 2000);
      assert.equal(next.quote?.due, 900);
      const chosenUltimate = await openAssessmentOrder(
        bundle.user,
        {
          review: secondReview,
          tier: "ultimate",
          due: 900,
        },
        true,
      );
      const [linkedOrder] = await query(
        "SELECT report_id,list_pence FROM director.assessment_orders WHERE id=$1",
        [chosenUltimate.id],
      );
      assert.deepEqual(linkedOrder, {
        report_id: bundle.report,
        list_pence: 2900,
      });
      await query("UPDATE director.reports SET organisation=$2 WHERE id=$1", [
        bundle.report,
        tag + " founding",
      ]);
      const paidUltimate = await capture(chosenUltimate);
      assert.equal(
        await includedFounding50Session(bundle.user.id, bundle.review),
        null,
      );
      assert.equal(
        await includedFounding50Session(displayOnly.user.id, bundle.review),
        null,
      );
      for (let i = 0; i < 6; i++)
        assert.equal(await processPaidAssessment(chosenUltimate.id), true);
      assert.deepEqual(designSteps, ["survey", "director", "score", "audit"]);
      assert.equal(compactCalls, 3);
      assert.equal(await processPaidAssessment(chosenUltimate.id), false);
      const ultimateRows = (
        await purchasedReports(bundle.user, bundle.review, config)
      ).filter((r) => r.tier === "ultimate");
      assert.equal(ultimateRows.length, 3);
      for (const row of ultimateRows) {
        assert.ok(
          row.result?.sections.every(
            (s) => s.challenge && s.example && s.priority,
          ),
        );
        assert.equal(
          row.model,
          row.framework === "report" ? "gpt-6.1-terra" : "gpt-6.1-sol",
        );
      }
      assert.equal(
        await includedFounding50Session(bundle.user.id, bundle.review),
        null,
      );
      const author = { ...bundle.user, emailVerified: true };
      const invited = { ...candidates[0].user, emailVerified: true };
      const link = await managePublication(author, bundle.review, "POST", {
        email: invited.email,
        ultimate: true,
      });
      const invitation = link.recipients.find(
        (r) => r.email === invited.email,
      )!;
      const token = invitation.path.slice("/shared#".length);
      assert.deepEqual(await readPublication(token, false), {
        signInRequired: true,
      });
      await assert.rejects(readPublication(token, false, author), {
        status: 404,
      });
      const shared = await readPublication(token, false, invited);
      assert.ok("ultimate" in shared && shared.ultimate?.length === 3);
      assert.equal("ownerId" in shared, false);
      assert.equal("sourceUrl" in shared, false);
      await managePublication(author, bundle.review, "DELETE", {
        email: invited.email,
      });
      await assert.rejects(readPublication(token, false, invited), {
        status: 404,
      });
      paidUltimate.latest_charge.amount_refunded = 900;
      assert.equal(
        (
          await signedEvent("charge.refunded", {
            payment_intent: paidUltimate.id,
          })
        ).status,
        200,
      );
      assert.deepEqual(
        (await purchasedReports(bundle.user, bundle.review, config)).map(
          (r) => r.tier,
        ),
        ["advanced", "advanced", "advanced"],
      );
      intent.latest_charge.amount_refunded = 2000;
      assert.equal(
        (await signedEvent("charge.refunded", { payment_intent: intent.id }))
          .status,
        200,
      );
      assert.deepEqual(
        await purchasedReports(bundle.user, bundle.review, config),
        [],
      );
      assert.equal(
        await assessmentLevel(bundle.user, secondReview),
        "everyday",
      );

      // A customer who already contributed the full Ultimate price can use their existing funds without another charge.
      const generous = await openAssessmentOrder(bundle.user, {
        review: bundle.review,
        tier: "advanced",
        chosenPence: 3000,
        due: 3000,
      });
      const generousCharge = await capture(generous);
      const stripeCalls = stripeCreates;
      const creditOnly = await openAssessmentOrder(bundle.user, {
        review: secondReview,
        tier: "ultimate",
        due: 0,
      });
      assert.ok(creditOnly.id);
      assert.equal(
        (await assessmentOrderStatus(bundle.user, creditOnly.id)).creditOnly,
        true,
      );
      assert.equal(stripeCreates, stripeCalls);
      assert.equal(
        await assessmentLevel(bundle.user, secondReview),
        "ultimate",
      );
      generousCharge.latest_charge.amount_refunded = 3000;
      assert.equal(
        (
          await signedEvent("charge.refunded", {
            payment_intent: generousCharge.id,
          })
        ).status,
        200,
      );
      assert.deepEqual(
        await purchasedReports(bundle.user, secondReview, config),
        [],
      );
      const founderFixture = await reviewer("founder");
      const founder = { ...founderFixture.user, founder: true };
      const userMode = {
        ...founderFixture.user,
        founderInUserMode: true as const,
      };
      await query("UPDATE director.reports SET pages=$2 WHERE id=$1", [
        founderFixture.report,
        JSON.stringify([
          { page: 1, readable: true, extraction: "text", text: sampleText },
        ]),
      ]);
      const stripeCallsBefore = stripeCreates;
      const stripeRequestsBefore = stripeRequests;
      for (const tier of ["advanced", "ultimate"] as const) {
        const input = { review: founderFixture.review, tier };
        const price = assessmentPrices[tier];
        const response = await quoteAssessmentOrder(founder, input);
        assert.deepEqual(response.quote, {
          tier,
          list: price,
          discount: price,
          credit: 0,
          packageTotal: 0,
          due: 0,
          founder: true,
        });
        const confirmation = { ...input, due: 0, founderDiscount: price };
        await assert.rejects(openAssessmentOrder(userMode, confirmation), {
          status: 403,
        });
        await assert.rejects(
          openAssessmentOrder(founder, { ...confirmation, founderDiscount: 1 }),
          { status: 409 },
        );
        const [first, second] = await Promise.all([
          openAssessmentOrder(founder, confirmation),
          openAssessmentOrder(founder, confirmation),
        ]);
        assert.ok("founderConfirmed" in first && first.founderConfirmed);
        assert.deepEqual(first, second);
        assert.equal(await assessmentLevel(founder, input.review), tier);
        assert.equal(await assessmentLevel(userMode, input.review), "everyday");
        assert.deepEqual(
          await purchasedReports(userMode, input.review, config),
          [],
        );
        assert.ok(await processPaidAssessment());
        const report = (
          await purchasedReports(founder, input.review, config)
        ).find((report) => report.tier === tier);
        assert.equal(report?.status, "ready");
        assert.equal(report.result?.sections.length, 5);
        assert.equal(report.result?.sections[0].evidence[0].quote, sampleText);
      }
      const testOrders = await query<{
        state: string;
        livemode: boolean;
        paid_pence: number;
        stripe_session_id: string | null;
      }>(
        "SELECT state,livemode,paid_pence,stripe_session_id FROM director.assessment_orders WHERE owner_id=$1",
        [founder.id],
      );
      assert.deepEqual(
        testOrders,
        Array.from({ length: 2 }, () => ({
          state: "paid",
          livemode: false,
          paid_pence: 0,
          stripe_session_id: null,
        })),
      );
      const [{ confirmed, fulfilled, customer, costs }] = await query(
        `SELECT
          (SELECT count(*)::int FROM director.audit WHERE actor_id=$1 AND action='founder-assessment-confirmed') AS confirmed,
          (SELECT count(*)::int FROM director.audit WHERE actor_id=$1 AND action='founder-assessment-fulfilled') AS fulfilled,
          (SELECT count(*)::int FROM director.audit WHERE actor_id=$1 AND action='commercial-fulfilled') AS customer,
          (SELECT count(*)::int FROM director.report_ai_costs WHERE owner_id=$1) AS costs`,
        [founder.id],
      );
      assert.deepEqual(
        { confirmed, fulfilled, customer, costs },
        { confirmed: 2, fulfilled: 2, customer: 0, costs: 2 },
      );
      const founderBundle = await reviewer("founder-bundle", "claims", founder);
      await query(
        "UPDATE director.reports SET commercial_model='snapshot_v1', free_perspective='claims', file_bytes=$2, pages=$3 WHERE id=$1",
        [
          founderBundle.report,
          upload,
          JSON.stringify([
            { page: 1, readable: true, extraction: "text", text: sampleText },
          ]),
        ],
      );
      const founderBooking = {
        review: founderBundle.review,
        tier: "human" as const,
      };
      const bookingQuote = (await quoteAssessmentOrder(founder, founderBooking))
        .quote;
      assert.equal(
        bookingQuote?.list,
        (await assessmentAccess(founder, founderBooking.review)).pricePolicy
          ?.suggested.human,
      );
      assert.equal(bookingQuote?.discount, bookingQuote?.list);
      assert.equal(bookingQuote?.due, 0);
      const booked = await openAssessmentOrder(founder, {
        ...founderBooking,
        slot: "2027-01-04T12:00:00.000Z",
        due: 0,
        founderDiscount: bookingQuote!.discount,
      });
      assert.ok("founderConfirmed" in booked && booked.founderConfirmed);
      assert.equal(
        await assessmentLevel(founder, founderBooking.review),
        "human",
      );
      for (let i = 0; i < 13; i++) assert.ok(await processPaidAssessment());
      const reports = await purchasedReports(
        founder,
        founderBooking.review,
        config,
      );
      assert.deepEqual(
        reports.map((report) => report.framework),
        ["claims", "excellence", "report"],
      );
      assert.ok(
        reports.every(
          (report) =>
            report.founder &&
            report.status === "ready" &&
            report.result?.sections.length === 5,
        ),
      );
      assert.deepEqual(
        await purchasedReports(userMode, founderBooking.review, config),
        [],
      );
      const [booking] = await query(
        "SELECT meeting_at, stripe_session_id, invoice_balance_pence FROM director.assessment_orders WHERE id=$1",
        [booked.id],
      );
      assert.deepEqual(booking, {
        meeting_at: null,
        stripe_session_id: null,
        invoice_balance_pence: 0,
      });
      const founderUltimate = await reviewer(
        "founder-fixed-ultimate",
        "excellence",
        founder,
      );
      await query(
        "UPDATE director.reports SET commercial_model='snapshot_v1', free_perspective='excellence', file_bytes=$2, pages=$3 WHERE id=$1",
        [
          founderUltimate.report,
          upload,
          JSON.stringify([
            { page: 1, readable: true, extraction: "text", text: sampleText },
          ]),
        ],
      );
      const founderUpgrade = {
        review: founderUltimate.review,
        tier: "ultimate" as const,
      };
      assert.deepEqual(
        (await quoteAssessmentOrder(founder, founderUpgrade)).quote,
        {
          tier: "ultimate",
          list: 2900,
          discount: 2900,
          credit: 0,
          packageTotal: 0,
          due: 0,
          founder: true,
        },
      );
      await assert.rejects(
        quoteAssessmentOrder(founder, { ...founderUpgrade, chosenPence: 3900 }),
        { status: 400 },
      );
      await assert.rejects(
        openAssessmentOrder(userMode, { ...founderUpgrade, due: 2900 }),
        { status: 403 },
      );
      const founderStarted = await openAssessmentOrder(
        founder,
        { ...founderUpgrade, chosenPence: 2900, due: 0, founderDiscount: 2900 },
        true,
      );
      assert.ok(
        "founderConfirmed" in founderStarted && founderStarted.founderConfirmed,
      );
      assert.deepEqual(
        await query(
          "SELECT framework FROM director.paid_perspectives WHERE order_id=$1 ORDER BY framework",
          [founderStarted.id],
        ),
        [
          { framework: "claims" },
          { framework: "excellence" },
          { framework: "report" },
        ],
      );
      assert.ok(chosenUltimate.id);
      const recovery = {
        kind: "ultimate" as const,
        id: founderStarted.id,
        step: "excellence",
      };
      const scope = "order:" + recovery.id;
      try {
        await query(
          "INSERT INTO director.assessment_reservations(scope,step,reserved_usd) VALUES($1,'excellence:closed-timeout',7.35)",
          [scope],
        );
        assert.deepEqual(await reserveRequest(recovery, 1), {
          error: "ASSESSMENT_COST_LIMIT",
        });
        await query(
          "UPDATE director.assessment_orders SET ai_budget_usd=12 WHERE id=ANY($1::uuid[])",
          [[recovery.id, chosenUltimate.id]],
        );
        assert.ok((await reserveRequest(recovery, 1)).id);
        assert.deepEqual(
          await reserveRequest({ ...recovery, step: "report" }, 3.66),
          { error: "ASSESSMENT_COST_LIMIT" },
        );
        assert.deepEqual(
          await reserveRequest(
            { ...recovery, id: chosenUltimate.id, step: "customer-ceiling" },
            8.01,
          ),
          { error: "ASSESSMENT_COST_LIMIT" },
        );
      } finally {
        await query(
          "DELETE FROM director.assessment_reservations WHERE scope=$1",
          [scope],
        );
      }
      assert.equal(stripeCreates, stripeCallsBefore);
      assert.equal(stripeRequests, stripeRequestsBefore);
    } finally {
      globalThis.fetch = originalFetch;
      await query(
        `DELETE FROM director.assessment_project_redemptions r USING director.assessment_project_credits c WHERE r.credit_id=c.id AND c.owner_id LIKE $1`,
        [tag + "%"],
      );
      await query(
        "DELETE FROM director.assessment_project_credits WHERE owner_id LIKE $1",
        [tag + "%"],
      );
      await query(
        `DELETE FROM director.assessment_payment_events e USING director.assessment_orders o WHERE e.order_id=o.id AND o.owner_id LIKE $1`,
        [tag + "%"],
      );
      await query(
        "DELETE FROM director.founding_50_places p USING director.assessment_orders o WHERE p.order_id=o.id AND o.owner_id LIKE $1",
        [tag + "%"],
      );
      await query(
        "DELETE FROM director.assessment_orders WHERE owner_id LIKE $1",
        [tag + "%"],
      );
      await query(
        "DELETE FROM director.assessment_promotions WHERE code IN ('QA50','QALAST')",
      );
      await query("DELETE FROM director.audit WHERE actor_id LIKE $1", [
        tag + "%",
      ]);
      await query("DELETE FROM director.reports WHERE owner_id LIKE $1", [
        tag + "%",
      ]);
      await query("DELETE FROM director.users WHERE id LIKE $1", [tag + "%"]);
      await database().end();
      for (const [key, value] of Object.entries(before)) {
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
      }
    }
  },
);
