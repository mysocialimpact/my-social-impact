import assert from "node:assert/strict";
import test from "node:test";
import {
  pillars,
  percentages,
  invitation,
  challengeUrl,
  groupOf,
} from "../src/lib/challenge";
import {
  challengeConsent,
  completeChallenge,
} from "../src/lib/challenge-store";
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
      invitation.includes("No purchase needed"),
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
  "campaign allocation is unique, batches private, bookings separate and capped",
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
        for (let i = 1; i <= 61; i++) {
          const group = i <= 51 ? "bcorp" : i <= 56 ? "charity" : "enterprise";
          const id = randomUUID(),
            domain = id + ".test";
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
            [user, id, i <= 51 ? { domain } : { domain, group }],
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
          await completeChallenge(c, id, user);
          await completeChallenge(c, id, user);
          const {
            rows: [row],
          } = await c.query(
            "select count(*)::int n from director.audit where action='gbic-place'",
          );
          assert.equal(row.n, i);
          if (i > 51) {
            const {
              rows: [totals],
            } = await c.query(
              "select count(*)::int n from director.audit where action='gbic-place' and coalesce(metadata->>'group','bcorp')='bcorp'",
            );
            assert.equal(totals.n, 51);
            await assert.rejects(
              campaignAction(c, user, {
                type: "booking",
                id,
                slot: new Date().toISOString(),
              }),
              /Outside/,
            );
            const {
              rows: [batch],
            } = await c.query(
              "select metadata from director.audit where action='gbic-batch' and metadata->>'group'=$1 order by id desc limit 1",
              [group],
            );
            assert.equal(
              batch?.metadata.sample ?? 0,
              i === 56 || i === 61 ? 5 : 0,
            );
            continue;
          }
          const {
            rows: [last],
          } = await c.query(
            "select metadata from director.audit where action='gbic-batch' order by id desc limit 1",
          );
          assert.equal(last?.metadata.sample ?? 0, Math.floor((i - 1) / 5) * 5);
          if (i === 50 || i === 51) {
            const book = campaignAction(c, user, {
              type: "booking",
              id,
              slot: new Date().toISOString(),
            });
            if (i === 50) await book;
            else await assert.rejects(book, /Outside/);
          }
        }
        throw rollback;
      }),
      (e) => e === rollback,
    );
  },
);
