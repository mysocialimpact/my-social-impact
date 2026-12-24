import { combineHistory } from "../src/lib/uk-challenge";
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
  includesBenchmark,
  submissionPolicy,
  challengeConsent,
  challengeProfile,
  completeChallenge,
} from "../src/lib/challenge-store";
import { finishSchema } from "../src/lib/uploads";
import { founding50Offer } from "../src/lib/founding-50-copy";
import { festiveChallenge } from "../src/lib/challenge-season";
import { transaction } from "../src/lib/db";
import { FOUNDER_OWNER } from "../src/lib/founder-policy";
import { campaignAction, requirePilotApproval } from "../src/lib/bi/challenge";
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
test("the research milestone counts each document once across active and historical reviews", () => {
  assert.deepEqual(combineHistory(["a", "a", "b"], ["a", "c", "c", ""]), {
    comparable: 3,
    historic: 1,
  });
  assert.deepEqual(combineHistory([], []), { comparable: 0, historic: 0 });
});
test("anonymous benchmarking applies to new UK submissions only and retains earlier exclusions", () => {
  const uk = { region: "uk" } as const;
  const africa = { region: "africa" } as const;
  assert.equal(includesBenchmark(submissionPolicy(uk)), true);
  assert.equal(includesBenchmark(uk), false);
  assert.equal(
    includesBenchmark(submissionPolicy({ ...uk, benchmarkOptIn: false })),
    false,
  );
  assert.equal(includesBenchmark(submissionPolicy(africa)), false);
  assert.equal(
    includesBenchmark(submissionPolicy({ ...africa, benchmarkOptIn: true })),
    true,
  );
  assert.equal(
    finishSchema.safeParse({
      consent: true,
      qualityConsent: false,
      campaign: { ...africa, benchmarkPolicy: "uk-automatic-v1" },
    }).success,
    false,
  );
  assert.doesNotMatch(invitation, /opt in/i);
});
test("a free review starts without author details or a benchmark vote", () => {
  const upload = { consent: true, qualityConsent: false };
  assert.deepEqual(finishSchema.parse(upload), upload);
  assert.equal(
    finishSchema.safeParse({ ...upload, consent: false }).success,
    false,
  );
  for (const region of ["uk", "africa"]) {
    const input = { ...upload, campaign: { region } };
    assert.deepEqual(finishSchema.parse(input), input);
    for (const benchmarkOptIn of [true, false]) {
      const submitted = { ...upload, campaign: { region, benchmarkOptIn } };
      assert.deepEqual(finishSchema.parse(submitted), submitted);
    }
    for (const extra of [
      { benchmarkOptIn: "yes" },
      { contribute: true },
      { join: true },
      { organisation: "Unverified" },
      { suggestedTypes: ["other"] },
    ]) {
      assert.equal(
        finishSchema.safeParse({ ...input, campaign: { region, ...extra } })
          .success,
        false,
      );
    }
  }
  const profile = {
    organisation: "Example",
    domain: "https://www.Example.org/",
    types: ["charity"],
    country: "Uganda",
  };
  assert.equal(challengeProfile.parse(profile).domain, "example.org");
  assert.equal(
    challengeProfile.safeParse({ ...profile, contribute: true }).success,
    false,
  );
  assert.equal(
    challengeProfile.safeParse({ ...profile, types: ["charity", "charity"] })
      .success,
    false,
  );
});

test("legacy forms preserve exclusions and validate overlapping groups and country", () => {
  const entry = {
    domain: " https://Www.Fixture.test/ ",
    organisation: "Fixture",
    region: "africa",
    country: "Uganda",
    types: ["charity", "enterprise"],
    join: true,
    contribute: false,
  };
  assert.equal(challengeConsent.parse(entry).domain, "fixture.test");
  for (const change of [
    { region: "uk" },
    { join: false },
    { types: ["charity", "charity"] },
    { types: [] },
    { contribute: undefined },
    { country: "Unknown" },
    { domain: "fixture.test/path" },
  ])
    assert.equal(
      challengeConsent.safeParse({ ...entry, ...change }).success,
      false,
    );
  assert.equal(
    challengeConsent.parse({
      ...entry,
      region: "uk",
      country: "United Kingdom",
      contribute: true,
    }).contribute,
    true,
  );
  assert.equal(groupOf("other"), "bcorp");
  assert.ok(
    invitation.includes(challengeUrl) && invitation.includes(founding50Offer),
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
            [
              user,
              id,
              {
                domain,
                group,
                types: [group],
                region: "uk",
                country: "United Kingdom",
                contribute: true,
              },
            ],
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
        const add = async (
          country: string,
          version: string,
          contribute: boolean,
        ) => {
          const id = randomUUID();
          const {
            rows: [r],
          } = await c.query(
            "insert into director.reports(owner_id,sha256,title,file_bytes,consent_version,organisation) values($1,$2,'Fixture',$3,'test','Fixture') returning id",
            [user, id, Buffer.from("test")],
          );
          await c.query(
            "insert into director.reviews(id,report_id,version,framework,status,result) values($1,$2,$3,'excellence','complete',$4)",
            [
              id,
              r.id,
              version,
              {
                scores: {
                  excellence: { ...score, overall: contribute ? 40 : 100 },
                },
              },
            ],
          );
          await c.query(
            "insert into director.audit(actor_id,action,event_key,resource_id,metadata) values($1,'gbic-entry','gbic-entry:'||$2,$2,$3)",
            [
              user,
              id,
              {
                domain: id + ".test",
                region: "africa",
                country,
                types: ["enterprise", "charity"],
                group: "enterprise",
                contribute,
              },
            ],
          );
          await completeChallenge(c, id, user);
        };
        for (let i = 0; i < 5; i++) await add("Uganda", "test", false);
        for (let i = 0; i < 4; i++) await add("Uganda", "test", true);
        await add("Uganda", "different", true);
        const batch = async (key: string) =>
          (
            await c.query(
              "select metadata from director.audit where action='gbic-batch' and metadata->>'key'=$1 order by id desc limit 1",
              [key],
            )
          ).rows[0]?.metadata;
        assert.equal(await batch("test:africa:*:all"), undefined);
        await add("Kenya", "test", true);
        assert.equal((await batch("test:africa:*:all")).sums[0], 200);
        assert.equal((await batch("test:africa:*:enterprise")).sample, 5);
        assert.equal(await batch("test:africa:Uganda:charity"), undefined);
        await add("Uganda", "test", true);
        assert.equal((await batch("test:africa:Uganda:charity")).sample, 5);
        assert.equal((await batch("test:world:*:charity")).sample, 25);
        assert.equal((await batch("test:uk:*:charity")).sample, 20);
        await c.query(
          "delete from director.bi_records where kind='draft' and data->>'campaign'='gbic'",
        );
        for (let i = 0; i < 10; i++) {
          const {
            rows: [org],
          } = await c.query(
            "insert into director.bi_records(kind,data) values('organisation',$1) returning id",
            [{ name: randomUUID() }],
          );
          await c.query(
            "insert into director.bi_records(kind,org,data) values('draft',$1,$2)",
            [
              org.id,
              {
                approved: "test",
                approvedBy: FOUNDER_OWNER,
                campaign: "gbic",
                stage: "Approved",
              },
            ],
          );
          if (i === 8) await assert.rejects(requirePilotApproval(c), /all ten/);
        }
        await requirePilotApproval(c);
        await c.query(
          "update director.bi_records set data=data||jsonb_build_object('stage','Draft prepared') where kind='draft' and data->>'campaign'='gbic'",
        );
        await assert.rejects(requirePilotApproval(c), /all ten/);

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

import { africanCatalogue } from "../src/lib/africa-challenge";
test(
  "African catalogue counts distinct certified profiles and only completed opt-in participants",
  { skip: !process.env.DATABASE_URL?.endsWith("/mid_browser_synthetic") },
  async () => {
    const rollback = new Error("rollback");
    await assert.rejects(
      transaction(async (c) => {
        const before = await africanCatalogue(c);
        const seed = randomUUID();
        const add = async (country: string, slug: string, extra = {}) => {
          const {
            rows: [{ id }],
          } = await c.query(
            "insert into director.bi_records(kind,data) values('organisation',$1) returning id",
            [
              {
                country,
                certification: "Certified",
                directory:
                  "https://www.bcorporation.net/en-us/find-a-b-corp/company/" +
                  seed +
                  slug +
                  "/",
                ...extra,
              },
            ],
          );
          return id;
        };
        const org = await add("Ivory Coast", "one");
        await add("Ivory Coast", "one", {
          directory:
            "https://www.bcorporation.net/fr-fr/find-a-b-corp/company/" +
            seed +
            "one/",
        });
        const second = await add("Kenya", "two");
        await add("United Kingdom", "uk");
        await add("Kenya", "test", { test: true });
        await add("Kenya", "former", { certification: "Former" });
        for (const [id, region, contribute, complete] of [
          [org, "africa", true, true],
          [org, "africa", true, true],
          [second, "uk", true, true],
          [second, "africa", false, true],
          [second, "africa", true, false],
        ]) {
          const review = randomUUID();
          await c.query(
            "insert into director.audit(actor_id,action,event_key,resource_id,metadata) values('gbic','gbic-place',$1,$2,$3)",
            [
              "gbic-place:" + review,
              review,
              {
                org: id,
                region,
                contribute,
                country: id === org ? "Côte d’Ivoire" : "Kenya",
              },
            ],
          );
          if (complete)
            await c.query(
              "insert into director.audit(actor_id,action,event_key,resource_id) values('gbic','gbic-ready',$1,$2)",
              ["gbic-ready:" + review, review],
            );
        }
        const after = await africanCatalogue(c);
        assert.equal(after.identified, before.identified + 2);
        assert.equal(after.participating, before.participating + 1);
        throw rollback;
      }),
      rollback,
    );
  },
);
