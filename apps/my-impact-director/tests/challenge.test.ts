import assert from "node:assert/strict";
import test from "node:test";
import {
  pillars,
  percentages,
  invitation,
  challengeUrl,
  groupOf,
  audiences,
  offer,
} from "../src/lib/challenge";
import {
  challengeConsent,
  completeChallenge,
} from "../src/lib/challenge-store";
import { founding50Offer } from "../src/lib/founding-50-copy";
import { festiveChallenge } from "../src/lib/challenge-season";
import { transaction } from "../src/lib/db";
import { campaignAction } from "../src/lib/bi/challenge";
import { randomUUID } from "node:crypto";
const score = {
  overall: 50,
  provisional: false,
  principles: pillars
    .map((name, i) => ({ name, score: 5 * i, maximum: 20 }))
    .reverse(),
};
test("Excellence comparison follows rubric order, includes zero and rejects incomplete or provisional scores", () => {
  assert.deepEqual(percentages(score), [50, 0, 25, 50, 75, 100]);
  assert.equal(percentages({ ...score, provisional: true }), null);
  assert.equal(
    percentages({ ...score, principles: score.principles.slice(1) }),
    null,
  );
  assert.equal(percentages({ ...score, overall: null }), null);
});
test("the Christmas gift covers three audiences with a single consultation offer", () => {
  assert.deepEqual(Object.values(audiences), [
    "B Corps",
    "Social enterprises",
    "NGOs & charities",
  ]);
  assert.equal(offer, founding50Offer);
  assert.match(
    offer,
    /first 50 eligible organisations to buy Ultimate AI for £29.*30-minute.*£150/,
  );
  assert.match(invitation, /NGOs and charities/);
  assert.ok(!invitation.includes("first 50 UK B Corps"));
});
test("challenge requires affirmative consent and one canonical business domain", () => {
  assert.equal(
    challengeConsent.parse({
      domain: " https://Www.Fixture.test/ ",
      ukBCorp: true,
    }).domain,
    "fixture.test",
  );
  assert.ok(
    !challengeConsent.safeParse({ domain: "fixture.test", ukBCorp: false })
      .success,
  );
  assert.ok(
    !challengeConsent.safeParse({ domain: "fixture.test/path", ukBCorp: true })
      .success,
  );
  assert.ok(
    invitation.includes(challengeUrl) &&
      invitation.includes(founding50Offer) &&
      !invitation.includes("No purchase needed"),
  );
});
test("each invited group requires matching consent and unknown links default to UK B Corp", () => {
  for (const group of ["charity", "enterprise"]) {
    const data = { domain: "fixture.test", group };
    assert.equal(groupOf(group), group);
    assert.equal(
      challengeConsent.parse({ ...data, contribute: true }).group,
      group,
    );
    assert.equal(
      challengeConsent.safeParse({ ...data, ukBCorp: true }).success,
      false,
    );
  }
  assert.equal(groupOf("other"), "bcorp");
  assert.equal(
    challengeConsent.safeParse({
      domain: "fixture.test",
      group: "bcorp",
      contribute: true,
    }).success,
    false,
  );
  assert.equal(festiveChallenge(Date.parse("2027-01-06T00:00:00Z")), false);
});
test(
  "free submissions build separate group benchmarks and cannot grant a booking",
  { skip: !process.env.DATABASE_URL?.endsWith("/mid_browser_synthetic") },
  async () => {
    const rollback = new Error("rollback");
    await assert.rejects(
      transaction(async (c) => {
        await c.query("delete from director.audit where action like 'gbic-%'");
        const user = randomUUID();
        await c.query(
          "insert into director.users(id,name,email) values($1,'Local','test@example.invalid')",
          [user],
        );
        const ids: string[] = [];
        const book = (i: number) =>
          campaignAction(c, user, {
            type: "booking",
            id: ids[i - 1],
            slot: new Date().toISOString(),
          });
        const counts = { charity: 0, enterprise: 0, bcorp: 0 };
        for (let i = 1; i <= 61; i++) {
          const group = (["bcorp", "charity", "enterprise"] as const)[i % 3];
          const id = randomUUID(),
            domain = id + ".test";
          ids.push(id);
          const {
            rows: [r],
          } = await c.query(
            "insert into director.reports(owner_id,sha256,title,file_bytes,consent_version,organisation) values($1,$2,'Fixture',$3,'test','Fixture') returning id",
            [user, id, Buffer.from("test")],
          );
          await c.query(
            "insert into director.reviews(id,report_id,version,framework,status,result) values($1,$2,'test','excellence','complete',$3)",
            [
              id,
              r.id,
              { scores: { excellence: { ...score, provisional: i === 1 } } },
            ],
          );
          await c.query(
            "insert into director.audit(actor_id,action,event_key,resource_id,metadata) values($1,'gbic-entry','gbic-entry:'||$2,$2,$3)",
            [user, id, group === "bcorp" ? { domain } : { domain, group }],
          );
          await completeChallenge(c, id);
          assert.equal(
            (
              await c.query(
                "select 1 from director.audit where action='gbic-place' and resource_id=$1",
                [id],
              )
            ).rowCount,
            0,
          );
          // Hold the first NGO and social enterprise for manual verification.
          if (i <= 2) continue;
          await completeChallenge(c, id, user);
          await completeChallenge(c, id, user);
          counts[group]++;
          const {
            rows: [row],
          } = await c.query(
            "select count(*)::int n from director.audit where action='gbic-place'",
          );
          assert.equal(row.n, i - 2);
          const {
            rows: [batch],
          } = await c.query(
            "select metadata from director.audit where action='gbic-batch' and metadata->>'group'=$1 order by id desc limit 1",
            [group],
          );
          assert.equal(
            batch?.metadata.sample ?? 0,
            Math.floor(counts[group] / 5) * 5,
          );
        }
        await campaignAction(c, user, { type: "verify", id: ids[0] });
        await campaignAction(c, user, { type: "verify", id: ids[1] });
        for (const i of [1, 2, 3, 50, 51])
          await assert.rejects(book(i), { name: "ZodError" });
        const {
          rows: [last],
        } = await c.query(
          "select metadata from director.audit where action='gbic-batch' and metadata->>'group'='charity' order by id desc limit 1",
        );
        assert.equal(last.metadata.sample, 20);
        throw rollback;
      }),
      (e) => e === rollback,
    );
  },
);

test("browser events cannot claim completion, supply scores or use cross-origin requests", async () => {
  const { POST } =
    await import("../src/app/api/great-british-impact-challenge/route");
  const base = process.env.APP_ORIGIN || "https://www.myimpactdirector.com";
  const send = (body: object, origin = base) =>
    POST(
      new Request(base + "/api/great-british-impact-challenge", {
        method: "POST",
        headers: { origin, "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
    );
  const page = { visit: randomUUID(), event: "landed", group: "charity" };
  assert.equal((await send({ ...page, event: "complete" })).status, 400);
  assert.equal((await send({ ...page, score: 80 })).status, 400);
  assert.equal((await send(page, "https://other.invalid")).status, 403);
});

test(
  "campaign performance counts one visit and one action per review despite repeats",
  { skip: !process.env.DATABASE_URL?.endsWith("/mid_browser_synthetic") },
  async () => {
    const { query } = await import("../src/lib/db");
    const { performanceReport } =
      await import("../src/lib/bi/challenge-performance");
    const visit = randomUUID(),
      review = randomUUID(),
      other = randomUUID();
    const before = await performanceReport(7);
    try {
      for (let i = 0; i < 2; i++) {
        await query(
          `insert into director.audit(actor_id,action,event_key,resource_id,reason,metadata) values
 ('gbic','gbic-page','gbic-page:'||$1||':landed',$1,'landed','{}'),
 ('gbic','gbic-page','gbic-page:'||$3||':landed',$3,'landed','{}'),
 ('gbic','gbic-entry','gbic-entry:'||$2,$2,null,$4),
 ('gbic','gbic-ready','gbic-ready:'||$2,$2,null,'{}'),
 ('gbic','gbic-use','gbic-use:'||$2||':opened',$2,'opened','{}'),
 ('gbic','gbic-use','gbic-use:'||$2||':pillar',$2,'pillar','{}')
 on conflict(event_key) do nothing`,
          [visit, review, other, { group: "charity", visit }],
        );
      }
      const after = await performanceReport(7);
      assert.equal(after.path.visits, before.path.visits + 2);
      for (const key of [
        "received",
        "completed",
        "opened",
        "explored",
      ] as const)
        assert.equal(after.path[key], before.path[key] + 1);
      assert.equal(after.all.upgrades, before.all.upgrades);
      assert.equal(after.all.places, before.all.places);
      assert.equal(after.all.bookings, before.all.bookings);
      assert.equal(after.all.pillar, before.all.pillar + 1);
      assert.equal(after.all.verified, before.all.verified);
      assert.equal(after.all.returned, before.all.returned);
    } finally {
      await query(
        "delete from director.audit where resource_id=any($1::text[]) and actor_id='gbic'",
        [[visit, review, other]],
      );
    }
  },
);
