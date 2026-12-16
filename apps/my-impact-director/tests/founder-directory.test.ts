import {
  engagementRecord,
  engagementList,
  engagementFeedback,
  engagementNotices,
  relationship,
} from "../src/lib/founder-engagement";
import { founderDrilldown } from "../src/lib/founder-data";
import { POST as saveFollowup } from "../src/app/api/founder/followup/[id]/route";
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { readdir, readFile, mkdir } from "node:fs/promises";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { Client } from "pg";
import { PDFDocument } from "pdf-lib";
import { chromium } from "@playwright/test";
import { database, query, transaction } from "../src/lib/db";
import {
  founderAccounts,
  founderOverview,
  founderCosts,
  founderProfile,
} from "../src/lib/founder-data";
import { resolveVerifiedAccount } from "../src/lib/verified-account";
import { FOUNDER_OWNER, FOUNDER_EMAILS } from "../src/lib/founder-policy";
import { tokenHash } from "../src/lib/access";
import { identity } from "../src/lib/auth";
import { createReview, startFramework } from "../src/lib/reviews";
import { GET as source } from "../src/app/api/founder/source/[id]/route";
import { POST as consent } from "../src/app/api/reviews/[id]/founder-source/route";
import { POST as inspect } from "../src/app/api/admin/[id]/route";
import {
  GET as inbox,
  POST as editFeedback,
} from "../src/app/api/admin/feedback/route";
import {
  GET as profile,
  POST as note,
} from "../src/app/api/founder/people/[id]/route";

test(
  "commercial attribution, 110 people, linked owners, report privacy and feedback workflow",
  {
    skip: process.env.RUN_FOUNDER_DIRECTORY_TESTS !== "1",
    timeout: 180000,
  },
  async (t) => {
    const url = new URL(process.env.DATABASE_URL!);
    assert.ok(
      ["127.0.0.1", "localhost"].includes(url.hostname),
      "Use a disposable local PostgreSQL server",
    );
    const admin = new Client({ connectionString: url.href });
    await admin.connect();
    const dbName = "founder_qa_" + randomBytes(8).toString("hex");
    await admin.query("CREATE DATABASE " + dbName);
    url.pathname = "/" + dbName;
    process.env.DATABASE_URL = url.href;
    const base = "http://localhost:3197";
    process.env.APP_ORIGIN = base;
    process.env.REVIEWS_ENABLED = "true";
    t.after(async () => {
      await database().end();
      await admin.query("DROP DATABASE " + dbName + " WITH (FORCE)");
      await admin.end();
    });
    for (const file of (await readdir("migrations"))
      .filter((n) => n.endsWith(".sql"))
      .sort())
      await database().query(await readFile("migrations/" + file, "utf8"));
    const founder = await transaction((c) =>
      resolveVerifiedAccount(c, FOUNDER_EMAILS[0], "Marcus Warry"),
    );
    assert.equal(founder, FOUNDER_OWNER);
    const knownTest = await transaction((c) =>
      resolveVerifiedAccount(c, "registered@example.invalid", "Test"),
    );
    const nadia = await transaction((c) =>
      resolveVerifiedAccount(
        c,
        "nadia@client-fixture.localdomain",
        "Nadia Okello",
      ),
    );
    await query(
      "UPDATE director.users SET organisation='River Arts Trust' WHERE id=$1",
      [nadia],
    );
    await query(`INSERT INTO director.users(id,name,email,email_verified_at,account_class,classification_reason)
 SELECT 'person-'||g,'Person '||g,'person'||g||'@client-fixture.localdomain',now(),'customer','Verified registration' FROM generate_series(1,109) g`);
    await query(
      "INSERT INTO director.users(id,name,email) VALUES('old','Legacy account',''),('alias','Linked method','alias@client-fixture.localdomain')",
    );
    await query(
      "UPDATE director.users SET canonical_owner_id=$1,retired_at=now() WHERE id='alias'",
      [nadia],
    );
    const pdf = await PDFDocument.create();
    pdf.addPage().drawText("Synthetic report for isolated verification");
    const bytes = Buffer.from(await pdf.save());
    await query(
      `INSERT INTO director.reports(owner_id,initiated_by,origin,title,sha256,file_bytes,consent_version,organisation,reporting_period)
 SELECT u.id,u.id,'customer',CASE WHEN u.id='person-109' THEN 'Distant title' ELSE 'Impact report' END||' '||n,n::text,$1,'qa','Report subject','2025–26' FROM director.users u CROSS JOIN generate_series(1,2) n WHERE account_class='customer'`,
      [bytes],
    );
    await query(
      "INSERT INTO director.reviews(report_id,initiated_by,origin,framework,version,status,result) SELECT id,initiated_by,origin,'claims','qa','complete',$1 FROM director.reports",
      [
        JSON.stringify({
          scores: { claims: { overall: 81 } },
          privateFinding: "restricted assessment",
        }),
      ],
    );
    const [report] = await query<{ id: string; review: string }>(
      "SELECT r.id,v.id AS review FROM director.reports r JOIN director.reviews v ON v.report_id=r.id WHERE r.owner_id=$1 ORDER BY r.id LIMIT 1",
      [nadia],
    );
    await query(
      "INSERT INTO director.reports(owner_id,initiated_by,origin,title,sha256,file_bytes,consent_version) VALUES($1,$2,'founder','Client demonstration','demo',$3,'qa'),($2,NULL,NULL,'Legacy upload','old',$3,'qa'),($4,$4,'test','Internal exercise','test',$3,'qa')",
      [nadia, founder, bytes, knownTest],
    );
    await query(
      "INSERT INTO director.enquiries(owner_id,service,message) VALUES('alias','consultation','Please discuss our impact report.')",
    );
    await query(`INSERT INTO director.contributions(owner_id,attempt_key,amount_pence,livemode,stripe_account,merchant_name,status,refunded_pence,paid_at)
 SELECT 'alias',gen_random_uuid(),1000,live,'fixture','fixture',state,refund,now() FROM (VALUES (true,'partially_refunded',200),(true,'succeeded',0),(false,'succeeded',0),(true,'pending',0)) t(live,state,refund)`);
    const fid = randomUUID();
    await query(
      "INSERT INTO director.feedback(id,owner_id,rating,comment,page) VALUES($1,$2,2,'I need help with the rating','/reviews')",
      [fid, nadia],
    );
    await query(
      "INSERT INTO director.processing_events(review_id,stage,attempt,status,cost_usd) VALUES($1,1,1,'complete',0.12)",
      [report.review],
    );
    await query(
      "INSERT INTO director.feedback_ai_usage(feedback_id,model,reserved_usd,cost_usd) VALUES($1,'fixture',0.01,0.01)",
      [fid],
    );
    const o = await founderOverview();
    for (const [key, value] of Object.entries({
      accounts: 110,
      uploads: 220,
      completed: 220,
      payments: 2,
      paying_people: 1,
      enquiries: 1,
      gross_pence: 2000,
      refunded_pence: 200,
      feedback_count: 1,
    }))
      assert.equal(Number(o.metrics[key]), value, key);
    assert.equal(Number((await founderOverview("founder")).metrics.uploads), 1);
    assert.equal(
      Number((await founderOverview("uncertain")).metrics.uploads),
      2,
    );
    assert.equal(Number((await founderOverview("all")).metrics.uploads), 223);
    assert.equal(
      Number((await founderCosts(30)).attribution[0].cost_usd),
      0.13,
    );
    const pages = await Promise.all(
      [1, 2, 3, 4].map((p) => founderAccounts("", p, "customer")),
    );
    assert.equal(new Set(pages.flat().map((r) => r.id)).size, 110);
    assert.equal(
      (await founderAccounts("Distant title", 1, "customer"))[0].id,
      "person-109",
    );
    for (const term of ["Nadia", "River Arts", "alias@"])
      assert.equal((await founderAccounts(term, 1, "customer"))[0].id, nadia);
    for (const filter of ["enquiries", "paid"])
      assert.equal(
        (await founderAccounts("", 1, "customer", filter))[0].id,
        nadia,
      );
    assert.equal(
      (await founderAccounts("", 1, "customer", "reports", "reports")).length,
      30,
    );
    const data = await founderProfile(nadia);
    assert.equal(data?.reports.length, 3);
    assert.equal(data?.enquiries.length, 1);
    assert.ok(data?.history.length);
    assert.ok(!JSON.stringify(data).includes("restricted assessment"));
    const session = async (id: string) => {
      const token = randomBytes(32).toString("base64url");
      await query(
        "INSERT INTO director.access_sessions(token_hash,owner_id,kind,expires_at) VALUES($1,$2,'email',now()+interval '1 hour')",
        [tokenHash(token), id],
      );
      return token;
    };
    const founderToken = await session(founder),
      customerToken = await session(nadia);
    const req = (token: string, body?: unknown) =>
      new Request(base + "/api/founder", {
        method: body ? "POST" : "GET",
        headers: {
          origin: base,
          cookie: "mid_saved=" + token,
          "content-type": "application/json",
        },
        body: body ? JSON.stringify(body) : undefined,
      });
    const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
    await t.test(
      "User mode reduces founder permissions without granting access or changing the owner",
      async () => {
        const { POST: switchMode } =
          await import("../src/app/api/account/workspace-mode/route");
        const { founder: requireFounder } = await import("../src/lib/auth");
        const switchRequest = (
          token: string,
          mode: string,
          customerMode = false,
        ) => {
          const request = req(token, { mode });
          if (customerMode)
            request.headers.append("cookie", "mid_workspace_mode=user");
          return request;
        };
        assert.equal(
          (await switchMode(switchRequest(customerToken, "founder"))).status,
          403,
        );
        const enabled = await switchMode(switchRequest(founderToken, "user"));
        assert.equal(enabled.status, 200);
        assert.match(
          enabled.headers.get("set-cookie") || "",
          /mid_workspace_mode=user;.*HttpOnly/,
        );
        const lowered = req(founderToken);
        lowered.headers.set(
          "cookie",
          "mid_saved=" + founderToken + "; mid_workspace_mode=user",
        );
        const actual = await identity(lowered);
        assert.equal(actual.id, founder);
        assert.equal(actual.founder, false);
        assert.equal(actual.founderInUserMode, true);
        await assert.rejects(requireFounder(lowered), /Founder access/);
        assert.equal(
          (
            await switchMode(
              new Request(base, {
                method: "POST",
                headers: lowered.headers,
                body: JSON.stringify({ mode: "founder" }),
              }),
            )
          ).status,
          200,
        );
        const ordinary = req(customerToken);
        ordinary.headers.set(
          "cookie",
          "mid_saved=" + customerToken + "; mid_workspace_mode=founder",
        );
        assert.equal((await identity(ordinary)).founder, false);
        assert.equal((await requireFounder(req(founderToken))).id, founder);
      },
    );
    assert.equal((await profile(req(""), ctx(nadia))).status, 401);
    assert.equal((await profile(req(customerToken), ctx(nadia))).status, 403);
    assert.equal(
      (
        await note(
          req(customerToken, { note: "forged", founder: true }),
          ctx(nadia),
        )
      ).status,
      403,
    );
    assert.equal(
      (
        await note(
          req(founderToken, { note: "Arrange follow-up next week" }),
          ctx(nadia),
        )
      ).status,
      200,
    );
    assert.equal((await source(req(founderToken), ctx(report.id))).status, 403);
    assert.equal(
      (
        await inspect(
          req(founderToken, { reason: "Review client enquiry" }),
          ctx(report.review),
        )
      ).status,
      403,
    );
    await query(
      "UPDATE director.reports SET quality_consent=true WHERE id=$1",
      [report.id],
    );
    assert.equal((await source(req(founderToken), ctx(report.id))).status, 403);
    const inspected = await inspect(
      req(founderToken, { reason: "Review client enquiry" }),
      ctx(report.review),
    );
    assert.equal(inspected.status, 200);
    assert.equal((await inspected.json()).pages, null);
    assert.equal(
      (await consent(req(founderToken, { allow: true }), ctx(report.review)))
        .status,
      403,
    );
    assert.equal(
      (await consent(req(customerToken, { allow: true }), ctx(report.review)))
        .status,
      200,
    );
    assert.equal(
      (await source(req(customerToken), ctx(report.id))).status,
      403,
    );
    assert.deepEqual(
      Buffer.from(
        await (await source(req(founderToken), ctx(report.id))).arrayBuffer(),
      ),
      bytes,
    );
    assert.equal(
      (await consent(req(customerToken, { allow: false }), ctx(report.review)))
        .status,
      200,
    );
    assert.equal((await source(req(founderToken), ctx(report.id))).status, 403);
    assert.equal(
      (
        await query(
          "SELECT id FROM director.audit WHERE action='inspect-source'",
        )
      ).length,
      1,
    );
    const feedback = await inbox(
      new Request(base + "/api/admin/feedback?id=" + fid, {
        headers: req(founderToken).headers,
      }),
    );
    assert.equal(feedback.status, 200);
    assert.equal((await feedback.json()).items[0].id, fid);
    const owner = await identity(req(customerToken));
    const review = await createReview(
      owner,
      bytes,
      "Original fixture.pdf",
      true,
      false,
      null,
      true,
    );
    const started = await startFramework(
      { ...owner, founder: true },
      review.id,
      "claims",
    );
    const [v] = await query(
      "SELECT origin,initiated_by FROM director.reviews WHERE id=$1",
      [started.id],
    );
    assert.equal(v.origin, "customer");
    assert.equal(v.initiated_by, nadia);
    const founderIdentity = await identity(req(founderToken));
    await query(
      "INSERT INTO director.review_grants(review_id,owner_id) VALUES($1,$2)",
      [review.id, founder],
    );
    const byFounder = await startFramework(
      founderIdentity,
      review.id,
      "excellence",
    );
    const [cross] = await query(
      "SELECT v.origin,v.initiated_by,r.owner_id FROM director.reviews v JOIN director.reports r ON r.id=v.report_id WHERE v.id=$1",
      [byFounder.id],
    );
    assert.deepEqual(cross, {
      origin: "founder",
      initiated_by: founder,
      owner_id: nadia,
    });
    await query(
      "UPDATE director.reports SET title='Historical model comparison',organisation='QA Client Trust' WHERE id=$1",
      [report.id],
    );
    await query("UPDATE director.reviews SET cost_usd=0.18 WHERE id=$1", [
      report.review,
    ]);
    await query(
      `INSERT INTO director.processing_events(review_id,stage,attempt,status,model,cost_usd)
       VALUES ($1,2,1,'failed','earlier-model',0.02),($1,2,2,'complete','later-model',0.04)`,
      [report.review],
    );
    await query(
      `WITH purchase AS (
        INSERT INTO director.assessment_orders(report_id,review_id,owner_id,framework,tier,stripe_account,state,list_pence,discount_pence,credit_pence,amount_pence,expires_at,processing_cost_usd)
        VALUES ($1,$2,$3,'claims','advanced','fixture','expired',1900,0,0,1900,now(),0.21) RETURNING id)
       INSERT INTO director.paid_assessments(order_id,review_id,model,result,attempts)
       SELECT id,$2,'upgrade-model','{}'::jsonb,1 FROM purchase`,
      [report.id, report.review, nadia],
    );
    await query(
      `INSERT INTO director.reviews(report_id,framework,version,status,cost_usd,initiated_by)
       VALUES ($1,'excellence','comparison','complete',0.008367,$2),
              ($1,'report','comparison-report','complete',0.01,NULL),
              ($1,'document','comparison-document','complete',0.11,$2)`,
      [report.id, founder],
    );
    const comparison = await founderCosts(30, "QA CLIENT TRUST");
    assert.equal(comparison.reports.length, 4);
    assert.equal(Number(comparison.matchedCost), 0.408367);
    assert.equal(
      comparison.reports.find((r) => r.tier === "advanced")?.model,
      "upgrade-model",
    );
    assert.ok(comparison.reports.every((r) => r.client === "QA Client Trust"));
    const mine = await founderCosts(
      30,
      "historical MODEL comparison",
      1,
      "mine",
    );
    assert.deepEqual(
      mine.reports.map((r) => r.framework),
      ["excellence"],
    );
    assert.equal(Number(mine.matchedCost), 0.008367);
    const others = await founderCosts(30, "QA Client Trust", 1, "others");
    assert.equal(others.matched, 2);
    assert.equal(
      others.reports.find((r) => r.framework === "report")?.owner_fallback,
      true,
    );
    assert.equal(
      Number(
        (await founderCosts(30, "QA Client Trust", 1, "mine", true))
          .matchedCost,
      ),
      0.11,
    );
    const baseJob = comparison.reports.find((j) => j.id === report.review)!;
    assert.equal(baseJob.calls.length, 3);
    assert.deepEqual(
      baseJob.calls.map((c) => c.model),
      ["later-model", "earlier-model", null],
    );
    assert.equal(baseJob.calls[1].status, "failed");
    const first = await founderCosts(0, "Impact report", 1),
      second = await founderCosts(0, "Impact report", 2);
    assert.ok(first.hasMore);
    assert.equal(
      new Set([...first.reports, ...second.reports].map((r) => r.id)).size,
      20,
    );
    assert.equal(first.reports[0].cost, null);
    await t.test(
      "source evidence, scoped drill-downs, permissions and follow-up concurrency",
      async () => {
        assert.ok((await engagementList({})).length);
        const record = await engagementRecord(report.review);
        assert.equal(record.source, "self");
        assert.equal(record.overall, "81");
        assert.equal(record.pdf_permission, false);
        assert.equal(record.assessment_permission, true);
        assert.equal(
          (await founderDrilldown("customer", "completed", "claims", 1))[0]
            .total,
          220,
        );
        await query(
          "UPDATE director.feedback SET review_id=$2,section='finding',report_stage='draft',report_score=81 WHERE id=$1",
          [fid, report.review],
        );
        const f = await engagementFeedback(nadia, report.review);
        assert.equal(f[0].report_stage, "draft");
        assert.equal(f[0].report_score, 81);
        assert.ok(
          (await engagementNotices()).some(
            (n) => n.person === nadia && n.review === report.review,
          ),
        );
        const form = {
          status: "To contact",
          note: "Discuss their evidence",
          source: "organic",
          next_followup: "2025-01-02",
          last_contact: "",
          revision: 0,
        };
        assert.equal(
          (await saveFollowup(req("", form), ctx(nadia))).status,
          401,
        );
        assert.equal(
          (await saveFollowup(req(customerToken, form), ctx(nadia))).status,
          403,
        );
        assert.deepEqual(
          (
            await Promise.all(
              [0, 1].map(() =>
                saveFollowup(req(founderToken, form), ctx(nadia)),
              ),
            )
          )
            .map((r) => r.status)
            .sort(),
          [200, 409],
        );
        assert.equal((await relationship(nadia)).note, form.note);
        assert.ok(
          (await engagementList({ filter: "due", source: "organic" })).some(
            (r) => r.review === report.review,
          ),
        );
        assert.ok(
          (await engagementList({ filter: "dispute", source: "organic" })).some(
            (r) => r.review === report.review,
          ),
        );
        assert.equal((await engagementRecord(byFounder.id)).source, "outreach");
        await query(
          "UPDATE director.reports SET consent_version='founder-invitation-v1' WHERE id=$1",
          [report.id],
        );
        assert.equal(
          (await engagementRecord(report.review)).source,
          "outreach",
        );
        await query(
          "UPDATE director.reports SET consent_version='qa' WHERE id=$1",
          [report.id],
        );
        assert.equal(
          (
            await saveFollowup(
              req(founderToken, { ...form, source: "existing", revision: 1 }),
              ctx(nadia),
            )
          ).status,
          200,
        );
        assert.equal(
          (await engagementRecord(report.review)).source,
          "existing",
        );
        assert.equal(
          (
            await saveFollowup(
              req(founderToken, { ...form, source: "test", revision: 2 }),
              ctx(nadia),
            )
          ).status,
          200,
        );
        assert.equal((await engagementRecord(report.review)).source, "test");
        assert.equal(Number((await founderOverview()).metrics.accounts), 109);
        assert.ok(!(await engagementNotices()).some((n) => n.person === nadia));
        await query(
          "DELETE FROM director.founder_followups WHERE owner_id=$1",
          [nadia],
        );
      },
    );
    await t.test(
      "paid report conversion counts people across linked accounts and follows live entitlements",
      async () => {
        assert.equal(Number(o.metrics.review_customers), 0);
        await query(
          "INSERT INTO director.completed_reports(report_id,owner_id) VALUES ($1,$2),(gen_random_uuid(),'alias'),(gen_random_uuid(),'person-1'),(gen_random_uuid(),$3)",
          [report.id, nadia, knownTest],
        );
        // A voluntary supporter with a completed review is still free-only.
        assert.equal(
          (await founderAccounts("Nadia", 1, "customer", "free")).length,
          1,
        );
        const [advanced] = await query<{ id: string }>(
          `INSERT INTO director.assessment_orders(report_id,review_id,owner_id,framework,tier,stripe_account,state,list_pence,discount_pence,credit_pence,amount_pence,expires_at,paid_at,paid_pence,stripe_intent_id,livemode)
         VALUES ($1,$2,'alias','claims','advanced','fixture','paid',1900,0,0,1900,now(),now(),1900,'pi_advanced',true) RETURNING id`,
          [report.id, report.review],
        );
        await query(
          `INSERT INTO director.assessment_orders(report_id,review_id,owner_id,framework,tier,stripe_account,state,list_pence,discount_pence,credit_pence,amount_pence,expires_at,paid_at,paid_pence,stripe_intent_id,livemode)
         VALUES ($1,$2,'alias','claims','ultimate','fixture','paid',2900,0,1900,1000,now(),now(),1000,'pi_ultimate',true),
                ($1,$2,'person-1','claims','advanced','fixture','paid',1900,0,0,1900,now(),now(),1900,'pi_sandbox',false)`,
          [report.id, report.review],
        );
        await query(
          `INSERT INTO director.audit(actor_id,action,resource_id,event_key,metadata,created_at)
          VALUES ($1,'upgrade-offer-seen',$2,'sample-seen','{}',now()-interval '5 minutes'),
          ('alias','upgrade-price-requested',$2,'sample-price','{}',now()-interval '4 minutes'),
          ($1,'upgrade-checkout-opened',$2,'sample-open',jsonb_build_object('order',$3::text),now()-interval '3 minutes'),
          ('person-1','upgrade-offer-seen',$2,'another-view','{}',now()-interval '1 minute')`,
          [nadia, report.review, advanced.id],
        );
        const { commercialIntelligence, commercialRange } =
          await import("../src/lib/commercial-intelligence");
        const { accountEvent } = await import("../src/lib/account-events");
        const visit = randomBytes(16).toString("hex");
        for (const action of [
          "view",
          "offer",
          "select",
          "checkout",
          "fulfilled",
        ]) {
          const key =
            action === "checkout"
              ? "commercial-order:" + advanced.id
              : action === "fulfilled"
                ? "commercial-fulfilled:" + advanced.id
                : action + visit;
          const record = () =>
            accountEvent(nadia, "commercial-" + action, report.review, key, {
              visit,
              target: "advanced",
              placement: "insight",
              entry: "email",
              order: advanced.id,
              framework: "claims",
            });
          await Promise.all([record(), record()]);
        }
        const commercial = await commercialIntelligence(
          new URLSearchParams("period=all"),
        );
        assert.equal(commercial.summary.gross, 2900);
        assert.equal(commercial.summary.buyers, 1);
        assert.equal(
          commercial.tiers.find((r) => r.tier === "ultimate")?.upgrades,
          1,
        );
        assert.equal(
          commercial.placements.find((r) => r.source === "insight")?.cash,
          1900,
        );
        assert.equal(
          commercial.entries.find((r) => r.source === "email")?.clicks,
          1,
        );
        assert.equal(commercial.funnel.visits, 1);
        assert.equal(commercial.funnel.fulfilled, 1);
        assert.equal(commercial.funnel.paid, 1);
        assert.equal(
          commercialRange(
            new URLSearchParams("period=today"),
            new Date("2026-12-02T22:30:00Z"),
          ).start,
          "2026-12-03",
        );
        assert.throws(() =>
          commercialRange(
            new URLSearchParams(
              "period=custom&start=2026-12-03&end=2026-12-02",
            ),
          ),
        );
        const overview = await founderOverview();
        assert.deepEqual(overview.upgrades.stages, {
          seen: 2,
          quoted: 1,
          opened: 1,
          paid: 1,
        });
        assert.equal(overview.upgrades.weeks.length, 1);
        const [week] = overview.upgrades.weeks;
        assert.equal(week.people, 2);
        assert.equal(week.mature, 0);
        assert.equal(week.buyers, 1);
        assert.equal(week.receipts_pence, 2900);
        assert.equal(week.advanced, 1);
        assert.equal(week.ultimate, 1);
        assert.ok(week.free_usd > 0);
        assert.equal(week.incomplete, true);
        await query(
          "UPDATE director.completed_reports SET completed_at=now()-interval '31 days' WHERE owner_id IN ($1,'alias')",
          [nadia],
        );
        const aged = (await founderOverview()).upgrades.weeks.find(
          (row) => row.mature === 1,
        );
        assert.equal(aged?.buyers, 0);
        assert.equal(aged?.receipts_pence, 0);
        assert.equal(Number(overview.metrics.review_customers), 2);
        assert.equal(Number(overview.metrics.upgraded_customers), 1);
        assert.deepEqual(
          (await founderAccounts("", 1, "customer", "upgraded")).map(
            (row) => row.id,
          ),
          [nadia],
        );
        assert.deepEqual(
          (await founderAccounts("", 1, "customer", "free")).map(
            (row) => row.id,
          ),
          ["person-1"],
        );
        for (const column of ["blocked_pence", "refunded_pence"]) {
          await query(
            `UPDATE director.assessment_orders SET ${column}=1900 WHERE id=$1`,
            [advanced.id],
          );
          assert.equal(
            Number((await founderOverview()).metrics.upgraded_customers),
            0,
          );
          await query(
            `UPDATE director.assessment_orders SET ${column}=0 WHERE id=$1`,
            [advanced.id],
          );
        }
      },
    );
    if (process.env.RUN_FOUNDER_BROWSER === "1")
      await t.test("Founder desktop and mobile workflows", async () => {
        const server = spawn(
          process.execPath,
          [
            "node_modules/next/dist/bin/next",
            "start",
            "-p",
            "3197",
            "-H",
            "127.0.0.1",
          ],
          {
            env: {
              ...process.env,
              VERCEL_ENV: "production",
              VERCEL_TARGET_ENV: "production",
              ASSESSMENT_CHECKOUT_SANDBOX: "false",
              ASSESSMENT_STRIPE_PUBLISHABLE_KEY: "pk_live_local_fixture",
              MID_SHED_SERVICE_KEY: "local-test-only".repeat(4),
              CRON_SECRET: "local-test",
              OPENAI_API_KEY: "local-test",
            },
            stdio: "ignore",
          },
        );
        let browser;
        try {
          for (let i = 0; i < 90; i++) {
            if (
              await fetch(base + "/founder", { redirect: "manual" })
                .then((r) => r.status === 307)
                .catch(() => false)
            )
              break;
            await delay(300);
          }
          const segment = "/founder/people?segment=funders";
          const fixture = "Synthetic portfolio fund";
          await query(
            `INSERT INTO director.founder_prospects
            (segment,organisation,geography,funder_type,priority,rationale,contact_url,source_url,next_step)
            VALUES ('funders',$1,'UK','Grantmaker',1,'Synthetic rationale','https://example.invalid/contact','https://example.invalid/source','Review a public report')`,
            [fixture],
          );
          const signedOut = await fetch(base + segment, { redirect: "manual" });
          assert.equal(signedOut.status, 307);
          assert.equal(
            new URL(signedOut.headers.get("location")!, base).searchParams.get(
              "next",
            ),
            segment,
          );
          const customer = await fetch(base + segment, {
            headers: { Cookie: "mid_saved=" + customerToken },
          });
          assert.equal(customer.status, 404);
          assert.ok(!(await customer.text()).includes(fixture));
          const publicPage = await fetch(base + "/for-funders");
          assert.equal(publicPage.status, 200);
          assert.ok(!(await publicPage.text()).includes(fixture));
          browser = await chromium.launch({
            executablePath: process.env.CHROMIUM_PATH || undefined,
            args: ["--no-sandbox"],
          });
          await mkdir("test-results/founder-directory", { recursive: true });
          const previewTitle = "Founder report offer fixture";
          const [previewReport] = await query<{ id: string }>(
            `INSERT INTO director.reports(owner_id,title,sha256,file_bytes,consent_version,pages)
            VALUES($1,$2,'founder-offer',$3,'qa',$4) RETURNING id`,
            [
              founder,
              previewTitle,
              bytes,
              JSON.stringify([
                {
                  page: 1,
                  readable: true,
                  text: "Evidence for the local report preview.",
                },
              ]),
            ],
          );
          const [preview] = await query<{ id: string }>(
            `INSERT INTO director.reviews(report_id,version,framework,status,result)
            VALUES($1,'qa-offer','claims','complete',$2) RETURNING id`,
            [
              previewReport.id,
              JSON.stringify({
                version: "qa-offer",
                framework: "claims",
                context: {
                  organisation: "Fixture charity",
                  title: previewTitle,
                },
                scores: { claims: { overall: 75, principles: [] } },
                claims: [],
                limitations: [],
                actions: {
                  summary: "Local review.",
                  strengths: [],
                  opportunities: ["Check the evidence."],
                  actions: [],
                },
              }),
            ],
          );
          for (const width of [1440, 390]) {
            const context = await browser.newContext({
              viewport: { width, height: 900 },
            });
            await context.addCookies([
              {
                name: "mid_saved",
                value: founderToken,
                url: base,
                httpOnly: true,
              },
            ]);
            const page = await context.newPage();
            const errors: string[] = [];
            page.on("pageerror", (e) => errors.push(e.message));
            for (const [path, label, ready] of [
              ["/founder", "overview", "What needs your attention?"],
              [
                "/founder?section=commercial",
                "commercial",
                "Growth & Conversion Roadmap",
              ],
              ["/founder/people", "directory", "110 matching accounts"],
              [segment, "funders", fixture],
              ["/founder/people/" + nadia, "profile", "Relationship history"],
            ]) {
              await page.goto(base + path);
              await page.getByText(ready, { exact: false }).first().waitFor();
              if (label === "profile")
                await page.locator(".crm-report summary").first().click();
              assert.equal(
                await page.evaluate(
                  () => document.documentElement.scrollWidth > innerWidth,
                ),
                false,
                label,
              );
              await page.screenshot({
                path:
                  "test-results/founder-directory/" +
                  label +
                  "-" +
                  width +
                  ".png",
                fullPage: true,
              });
            }
            await page.goto(base + "/founder");
            const conversion = page.getByRole("region", {
              name: "Free-to-paid report conversion",
            });
            await conversion.getByText("50%", { exact: true }).waitFor();
            await conversion
              .getByRole("link", { name: "Paid upgrade (1)" })
              .click();
            await page.getByText("1 matching accounts").waitFor();
            await page.getByRole("link", { name: /Nadia Okello/ }).waitFor();
            await page.goto(base + "/founder");
            if (width < 600)
              await page
                .getByRole("combobox", { name: /Dashboard section/ })
                .selectOption("costs");
            else await page.getByRole("button", { name: "AI Costs" }).click();
            await page
              .getByPlaceholder("Client or report title")
              .fill("QA Client Trust");
            await page.getByRole("button", { name: "Search →" }).click();
            const summary = page
              .locator(".founder-cost-report summary")
              .filter({ hasText: "earlier-model" });
            await summary.waitFor();
            assert.match(await summary.innerText(), /\$0\.18/);
            await summary.click();
            await page
              .locator(".founder-cost-report[open]")
              .getByRole("cell", { name: "earlier-model", exact: true })
              .waitFor();
            await page.getByLabel("Work by").selectOption("mine");
            await page
              .locator(".founder-cost-report summary")
              .filter({ hasText: "Social Impact Excellence" })
              .waitFor();
            assert.equal(
              await page.locator(".founder-cost-report summary").count(),
              1,
            );
            assert.match(
              await page.locator(".founder-cost-report summary").innerText(),
              /\$0\.01/,
            );
            await page.getByLabel("Work by").selectOption("others");
            await page
              .locator(".founder-cost-report summary")
              .filter({ hasText: "earlier-model" })
              .waitFor();
            assert.equal(
              await page.locator(".founder-cost-report summary").count(),
              2,
            );
            assert.equal(
              await page.evaluate(
                () => document.documentElement.scrollWidth > innerWidth,
              ),
              false,
            );
            await page.screenshot({
              path: "test-results/founder-directory/costs-" + width + ".png",
              fullPage: true,
            });
            await page.goto(base + "/admin?feedback=" + fid);
            await page
              .getByText("I need help with the rating", { exact: true })
              .last()
              .waitFor();
            const stamp = page.locator("header .founder-build-stamp");
            const builtAt = await stamp.getAttribute("datetime");
            assert.ok(builtAt && Number.isFinite(Date.parse(builtAt)));
            assert.match(
              await stamp.innerText(),
              new RegExp("Build " + Math.floor(Date.parse(builtAt) / 1000)),
            );
            assert.match(await stamp.innerText(), /\bEAT\b/);
            await page.goto(base + "/reviews");
            await page
              .locator(".lib-row")
              .filter({ hasText: previewTitle })
              .click();
            await page
              .locator(".lib-layout")
              .getByRole("link", { name: "View results →" })
              .click();
            await page.waitForURL(
              "**/reviews/" + preview.id + "?results=1&from=library",
            );
            const top = page.locator("#commercial-top");
            await top.getByText("Founder mode", { exact: false }).waitFor();
            assert.ok(
              await top.evaluate(
                (el) =>
                  el.getBoundingClientRect().top >= 0 &&
                  el.getBoundingClientRect().top < innerHeight,
              ),
            );
            assert.equal(await top.locator("button[data-tier]").count(), 3);
            assert.equal(await stamp.getAttribute("datetime"), builtAt);
            assert.equal(
              await page.evaluate(
                () => document.documentElement.scrollWidth > innerWidth,
              ),
              false,
            );
            await page.screenshot({
              path:
                "test-results/founder-directory/report-offer-" + width + ".png",
            });
            const requests: string[] = [];
            page.on("request", (req) => {
              if (
                /\/api\/assessment-checkout(?:$|\/engagement)/.test(
                  new URL(req.url()).pathname,
                )
              )
                requests.push(req.url());
            });
            for (const [tier, price] of [
              ["ultimate", "£29.00"],
              ["advanced", "£19.00"],
            ]) {
              await top.locator('[data-tier="' + tier + '"]').click();
              const panel = page.locator("#commercial-checkout");
              await panel.getByText("Founder discount (100%)").waitFor();
              assert.deepEqual(await panel.locator("dl dd").allTextContents(), [
                price,
                "−" + price,
                "£0.00",
              ]);
              assert.ok(
                await panel
                  .getByRole("button", { name: "Confirm upgrade — £0.00" })
                  .isEnabled(),
              );
            }
            assert.equal(requests.length, 2);
            assert.deepEqual(errors, []);
            await context.close();
          }
          const publicContext = await browser.newContext();
          const publicHeader = await publicContext.newPage();
          await publicHeader.goto(base + "/");
          await publicHeader
            .getByRole("link", { name: "Log in / Sign up" })
            .waitFor({ state: "attached" });
          assert.equal(
            await publicHeader.locator(".founder-build-stamp").count(),
            0,
          );
          await publicContext.addCookies([
            {
              name: "mid_saved",
              value: customerToken,
              url: base,
              httpOnly: true,
            },
          ]);
          await publicHeader.goto(base + "/reviews");
          await publicHeader
            .getByRole("link", { name: "My account", exact: true })
            .first()
            .waitFor();
          assert.equal(
            await publicHeader.locator(".founder-build-stamp").count(),
            0,
          );
          await publicContext.close();
        } finally {
          await browser?.close();
          server.kill();
          await new Promise((resolve) => server.once("exit", resolve));
        }
      });
    const resolved = await editFeedback(
      req(founderToken, {
        id: fid,
        revision: 0,
        status: "resolved",
        priority: "normal",
        decision: "Reviewed",
        draft: "",
        action: "save",
      }),
    );
    assert.equal(resolved.status, 200);
    assert.equal(Number((await founderOverview()).metrics.feedback_count), 0);
  },
);
