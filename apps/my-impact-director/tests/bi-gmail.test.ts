import assert from "node:assert/strict";
import test from "node:test";
import {
  recentExchange,
  runGmailDiscovery,
} from "../src/lib/bi/gmail-discovery";
import {
  gmailReady,
  lookupCorrespondence,
  mailbox,
} from "../src/lib/bi/google";

test("Daily Gmail discovery needs an incoming reply on the same mailbox thread", () => {
  const now = Date.parse("2026-12-21T08:00:00Z");
  const sent = {
    incoming: false,
    thread: "business#1",
    time: "2026-12-01T08:00:00Z",
  };
  const old = { ...sent, incoming: true, time: "2026-11-01T08:00:00Z" };
  const otherMailbox = {
    ...sent,
    incoming: true,
    thread: "secondary#1",
    time: "2026-12-21T06:00:00Z",
  };
  const reply = { ...sent, incoming: true, time: "2026-12-20T08:00:00Z" };
  assert.equal(recentExchange([sent, old, otherMailbox], now), undefined);
  assert.equal(
    recentExchange([{ ...sent, time: "2026-12-21T07:00:00Z" }, reply], now),
    undefined,
  );
  assert.equal(
    recentExchange([sent, { ...reply, time: "2027-01-01T00:00:00Z" }], now),
    undefined,
  );
  assert.equal(recentExchange([sent, old, otherMailbox, reply], now), reply);
});

test("Daily Gmail discovery skips when no eligible business inbox has read-only consent", async (t) => {
  const before = process.env.BI_GMAIL_READONLY;
  process.env.BI_GMAIL_READONLY = JSON.stringify({
    client: "client",
    secret: "secret",
    accounts: [{ email: "personal@example.org", refresh: "personal" }],
  });
  t.after(() => {
    if (before === undefined) delete process.env.BI_GMAIL_READONLY;
    else process.env.BI_GMAIL_READONLY = before;
  });
  const fetch = t.mock.method(globalThis, "fetch", () => {
    throw new Error("Unexpected request");
  });
  assert.deepEqual(await runGmailDiscovery(), {
    checked: 0,
    matched: 0,
    unavailable: 0,
    lookupFailures: 0,
  });
  assert.equal(fetch.mock.callCount(), 0);
});

test("Gmail checks both configured inboxes and scopes each source link to its account", async (t) => {
  const env: Record<string, string> = {
    BI_GOOGLE_CLIENT: "client",
    BI_GOOGLE_SECRET: "secret",
    BI_GOOGLE_REFRESH: "primary",
    BI_GOOGLE_EMAIL: "primary@example.org",
    BI_GOOGLE_SECONDARY_REFRESH: "secondary",
    BI_GOOGLE_SECONDARY_EMAIL: "secondary@example.org",
  };
  const previous = Object.fromEntries(
    Object.keys(env).map((k) => [k, process.env[k]]),
  );
  Object.assign(process.env, env);
  t.after(() => {
    for (const [k, v] of Object.entries(previous)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  });
  const calls: string[] = [];
  let unavailable: string[] = [];
  let scheduledAttempts = 0;
  t.mock.method(
    globalThis,
    "fetch",
    async (input: string | URL, init?: RequestInit) => {
      const url = new URL(input);
      if (url.hostname === "oauth2.googleapis.com") {
        assert(init?.body instanceof URLSearchParams);
        return Response.json({ access_token: init.body.get("refresh_token") });
      }
      const type = new Headers(init?.headers).get("authorization")?.slice(7);
      calls.push(
        type +
          ":" +
          url.pathname +
          ":" +
          (url.searchParams.get("pageToken") || ""),
      );
      if (url.pathname.endsWith("/profile"))
        return Response.json({ emailAddress: type + "@example.org" });
      if (url.pathname.endsWith("/threads")) {
        if (url.searchParams.get("q")?.startsWith("newer_than:30d ")) {
          assert.match(url.searchParams.get("fields")!, /resultSizeEstimate/);
          scheduledAttempts++;
          if (scheduledAttempts === 1)
            return new Response(null, { status: 429 });
          return Response.json({ threads: [{ id: "same-id" }] });
        }
        if (type && unavailable.includes(type))
          return new Response(null, { status: 503 });
        return url.searchParams.get("pageToken")
          ? Response.json({ threads: [{ id: "same-id" }] })
          : Response.json({ threads: [], nextPageToken: "next" });
      }
      return Response.json({
        messages: [
          { internalDate: "invalid", payload: {} },
          {
            internalDate: "1797811200000",
            labelIds: ["INBOX"],
            payload: {
              headers: [{ name: "From", value: "contact@example.org" }],
            },
          },
        ],
      });
    },
  );
  assert.equal(gmailReady(), true);
  const results = await lookupCorrespondence("contact@example.org");
  assert.equal(results.length, 2);
  assert.notEqual(results[0].thread, results[1].thread);
  assert(results.some((x) => x.thread.includes("secondary%40example.org")));
  assert(calls.some((x) => x === "secondary:/gmail/v1/users/me/threads:next"));
  const scheduledInbox = await mailbox(false);
  const scheduled = await scheduledInbox.lookup(
    "contact@example.org",
    undefined,
    true,
  );
  assert.equal(scheduled.length, 1);
  assert.equal(scheduledAttempts, 2);
  unavailable = ["secondary"];
  const partial = await lookupCorrespondence("contact@example.org");
  assert.equal(partial.length, 1);
  assert(partial[0].thread.includes("primary%40example.org"));
  unavailable = ["primary", "secondary"];
  await assert.rejects(
    () => lookupCorrespondence("contact@example.org"),
    /Check inbox access in Settings/,
  );
  const secondary = await mailbox(true);
  await assert.rejects(
    () => secondary.send({} as Parameters<typeof secondary.send>[0]),
    /disabled/i,
  );
});

test("Five read-only accounts require the exact scope and profile, even when sending is enabled in legacy settings", async (t) => {
  const { gmailHealth, gmailAddresses, sending } =
    await import("../src/lib/bi/google");
  const accounts = Array.from({ length: 5 }, (_, i) => ({
    email: i + "@example.org",
    refresh: String(i),
  }));
  const before = process.env;
  process.env = {
    ...before,
    BI_GMAIL_READONLY: JSON.stringify({
      client: "app",
      secret: "test",
      accounts,
    }),
    BI_ENABLE_SEND: "true",
    VERCEL_ENV: "production",
    BI_GOOGLE_CLIENT: "legacy",
    BI_GOOGLE_SECRET: "secret",
    BI_GOOGLE_EMAIL: "old@example.org",
    BI_GOOGLE_REFRESH: "legacy",
  };
  t.after(() => {
    process.env = before;
  });
  let scope = "https://www.googleapis.com/auth/gmail.readonly",
    wrong = false;
  t.mock.method(
    globalThis,
    "fetch",
    async (input: string, init: RequestInit) => {
      const url = new URL(input);
      if (url.hostname === "oauth2.googleapis.com")
        return Response.json({
          access_token: (init.body as URLSearchParams).get("refresh_token"),
          scope,
        });
      assert.equal(init.method, "GET");
      const id = new Headers(init.headers).get("authorization")!.slice(7);
      if (url.pathname.endsWith("/profile"))
        return Response.json({
          emailAddress: (wrong ? "wrong" : id) + "@example.org",
        });
      assert.equal(
        url.searchParams.get("fields"),
        "threads(id),nextPageToken,resultSizeEstimate",
      );
      return Response.json({});
    },
  );
  assert.equal(sending(), false);
  assert.deepEqual(
    gmailAddresses(),
    accounts.map((x) => x.email),
  );
  assert.equal((await gmailHealth()).filter((x) => x.ok).length, 5);
  assert.deepEqual(await lookupCorrespondence("a@example.org"), []);
  const m = await mailbox(0);
  await assert.rejects(m.send({} as Parameters<typeof m.send>[0]), /disabled/);
  wrong = true;
  await assert.rejects(mailbox(3), /Unexpected mailbox/);
  wrong = false;
  scope += " https://www.googleapis.com/auth/gmail.send";
  await assert.rejects(mailbox(0), /read-only/);
  scope = "";
  await assert.rejects(mailbox(0), /read-only/);
});
