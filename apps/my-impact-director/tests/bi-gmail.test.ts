import assert from "node:assert/strict";
import test from "node:test";
import {
  gmailReady,
  lookupCorrespondence,
  mailbox,
} from "../src/lib/bi/google";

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
        return url.searchParams.get("pageToken")
          ? Response.json({ threads: [{ id: "same-id" }] })
          : Response.json({ threads: [], nextPageToken: "next" });
      }
      return Response.json({
        messages: [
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
  const secondary = await mailbox(true);
  await assert.rejects(
    () => secondary.send({} as Parameters<typeof secondary.send>[0]),
    /disabled/i,
  );
});
