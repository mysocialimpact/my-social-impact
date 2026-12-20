import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { query } from "../src/lib/db";
import { giftPerformance } from "../src/lib/bi/gift-performance";
import {
  issueGifts,
  receivedGift,
  recordGiftShare,
} from "../src/lib/challenge-gifts";
import { POST } from "../src/app/api/great-british-impact-challenge/elf/route";

test("elf events accept no scores, outcomes, external requests or arbitrary channels", async () => {
  const base = process.env.APP_ORIGIN || "https://example.invalid";
  const post = (data: object, origin = base) =>
    POST(
      new Request(base + "/api/great-british-impact-challenge/elf", {
        method: "POST",
        body: JSON.stringify(data),
        headers: { origin, "content-type": "application/json" },
      }),
    );
  assert.equal(
    (await post({ join: true }, "https://unrelated.invalid")).status,
    403,
  );
  assert.equal(
    (await post({ shared: randomUUID(), completed: true })).status,
    400,
  );
  assert.equal((await post({ join: true, score: 55 })).status, 400);
  assert.equal((await post({ shared: "email" })).status, 400);
});

test(
  "only new completed UK organisations count, even after opens, retries and repeat shares",
  {
    skip: !process.env.DATABASE_URL?.endsWith("/mid_browser_synthetic"),
  },
  async () => {
    const elf = { id: randomUUID(), name: "Test", email: "", founder: false };
    const peer = { ...elf, id: randomUUID() };
    const users = [elf.id, peer.id];
    const before = (await giftPerformance(7)).all;
    const stats = async () => {
      const x = (await giftPerformance(7)).all;
      return [
        x.elves - before.elves,
        x.sharers - before.sharers,
        x.reached - before.reached,
        x.opened - before.opened,
        x.completed - before.completed,
        x.verified - before.verified,
      ];
    };
    const visit = randomUUID(),
      file = randomUUID(),
      domain = randomUUID() + ".test";
    try {
      assert.equal(await issueGifts({ ...elf, founder: true }), null);
      await assert.rejects(
        issueGifts(elf, randomUUID()),
        /completed UK review/,
      );
      const g = await issueGifts(elf);
      assert.ok(g);
      await issueGifts(elf);
      assert.equal(new Set(Object.values(g)).size, 3);
      assert.equal(await receivedGift(g.email, elf), undefined);
      assert.equal(await receivedGift(randomUUID(), peer), undefined);
      assert.equal(await receivedGift(g.email, peer), g.email);
      await recordGiftShare(peer, g.email);
      assert.deepEqual(await stats(), [1, 0, 0, 0, 0, 0]);
      await Promise.all([
        recordGiftShare(elf, g.email),
        recordGiftShare(elf, g.email),
        recordGiftShare(elf, g.linkedin),
      ]);
      assert.deepEqual(await stats(), [1, 1, 0, 0, 0, 0]);
      for (const id of [visit, randomUUID()]) {
        await query(
          "insert into director.audit(actor_id,resource_id,action,reason,metadata) values($1,$2,'gbic-page','landed',$3)",
          [peer.id, id, { gift: g.email, region: "uk" }],
        );
      }
      assert.deepEqual(await stats(), [1, 1, 1, 1, 0, 0]);
      async function entry(
        d: string,
        options: object = {},
        done = true,
        actor = peer.id,
      ) {
        const id = randomUUID();
        await query(
          "insert into director.audit(actor_id,resource_id,action,metadata,event_key) values($1,$2,'gbic-entry',$3,'gbic-entry:'||$2)",
          [
            actor,
            id,
            {
              visit,
              domain: d,
              region: "uk",
              uploaded: new Date(Date.now() + 2000),
              fingerprint: randomUUID(),
              ...options,
            },
          ],
        );
        if (done)
          await query(
            "insert into director.audit(actor_id,resource_id,action,event_key) values($1,$2,'gbic-ready','gbic-ready:'||$2)",
            [actor, id],
          );
        return id;
      }
      const old = randomUUID() + ".test";
      await entry(old, { visit: randomUUID() });
      await entry(old);
      await entry(randomUUID() + ".test", { region: "africa" });
      await entry(randomUUID() + ".test", { uploaded: "2021-01-01" });
      await entry(randomUUID() + ".test", {}, true, elf.id);
      await entry(domain, {}, false);
      assert.deepEqual(await stats(), [1, 1, 1, 1, 0, 0]);
      const id = await entry(domain, { fingerprint: file });
      await entry(domain);
      await entry(randomUUID() + ".test", { fingerprint: file });
      assert.deepEqual(await stats(), [1, 1, 1, 1, 1, 0]);
      await query(
        "insert into director.audit(actor_id,resource_id,action) values($1,$2,'gbic-place')",
        [peer.id, id],
      );
      assert.deepEqual(await stats(), [1, 1, 1, 1, 1, 1]);
      await query(
        "update director.audit set created_at=now()-interval '9 days' where action='gbic-gift' and actor_id=$1",
        [elf.id],
      );
      assert.deepEqual(await stats(), [0, 0, 0, 0, 0, 0]);
    } finally {
      await query("delete from director.audit where actor_id=any($1::text[])", [
        users,
      ]);
    }
  },
);
