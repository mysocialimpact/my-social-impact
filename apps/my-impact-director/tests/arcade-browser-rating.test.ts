import assert from "node:assert/strict";
import test from "node:test";
import { NextRequest } from "next/server";
import { POST } from "@/app/api/arcade/route";
import { currentGame } from "@/lib/arcade";

test("the browser ballot gates the creator by play and four release-specific scores", async (t) => {
  const before = { ...process.env };
  const origin = "https://arcade.example";
  process.env.APP_ORIGIN = origin;
  process.env.CRON_SECRET = "test-only-arcade-receipt-key";
  process.env.ARCADE_E_CREDIT = "Private test credit";
  t.after(() => {
    for (const key of ["APP_ORIGIN", "CRON_SECRET", "ARCADE_E_CREDIT"]) {
      if (before[key] === undefined) delete process.env[key];
      else process.env[key] = before[key];
    }
  });

  const digest = currentGame("E")!.sha256;
  const scorecard = { Fun: 3, Design: 4, Creativity: 2, Meaning: 5 };
  async function call(
    action: string,
    cookie = "",
    scores?: unknown,
    sha256 = digest,
  ) {
    const req = new NextRequest(origin + "/api/arcade", {
      method: "POST",
      headers: { origin, cookie, "Content-Type": "application/json" },
      body: JSON.stringify({ slot: "E", sha256, action, scores }),
    });
    return POST(req);
  }
  const status = await call("status");
  assert.deepEqual(await status.json(), { played: false, scores: null });
  assert.equal((await call("reveal")).status, 403);
  assert.equal((await call("rate", "", scorecard)).status, 403);

  const played = await call("played");
  assert.deepEqual(await played.json(), { played: true, scores: null });
  const receipt = played.headers.get("set-cookie")!;
  assert.match(receipt, /HttpOnly/i);
  assert.match(receipt, /SameSite=strict/i);
  assert.match(receipt, /Secure/i);
  assert.match(receipt, /Path=\/api\/arcade/);
  const playCookie = receipt.split(";")[0];
  assert.equal((await call("reveal", playCookie)).status, 403);
  assert.equal(
    (await call("rate", playCookie, { ...scorecard, Fun: 6 })).status,
    400,
  );
  const rated = await call("rate", playCookie, scorecard);
  const ballot = rated.headers.get("set-cookie")!.split(";")[0];
  assert.deepEqual(await rated.json(), { played: true, scores: scorecard });
  assert.deepEqual(await (await call("status", ballot)).json(), {
    played: true,
    scores: scorecard,
  });
  const replay = await call("rate", ballot, { ...scorecard, Fun: 1 });
  assert.deepEqual(await replay.json(), { played: true, scores: scorecard });
  assert.equal(replay.headers.get("set-cookie"), null);
  assert.equal(
    (await call("reveal", ballot, undefined, "a".repeat(64))).status,
    404,
  );
  const revealed = await call("reveal", ballot);
  assert.deepEqual(await revealed.json(), { creator: "Private test credit" });
  assert.equal(revealed.headers.get("cache-control"), "private, no-store");
});
