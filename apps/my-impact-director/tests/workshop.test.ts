import { test } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import {
  GET,
  POST,
  DELETE,
} from "../src/app/api/we-build/[service]/[action]/route";

const site = process.env.APP_ORIGIN || "https://www.myimpactdirector.com";
const ctx = (action: string, service = "pinky") => ({
  params: Promise.resolve({ service, action }),
});
const request = (method: string, path: string, body?: string, origin = site) =>
  new NextRequest(site + "/api/we-build/" + path, {
    method,
    body,
    headers: {
      origin,
      "content-type": "application/json",
      authorization: "Bearer private",
      cookie:
        "unrelated=secret; shed-pinky-guest=" +
        "a".repeat(64) +
        "; shed-project-guest=" +
        "b".repeat(64),
    },
  });
test("We Build only accepts the named operations and a local form origin", async () => {
  assert.equal(
    (
      await POST(
        request(
          "POST",
          "pinky/conversation",
          "{}",
          "https://elsewhere.example",
        ),
        ctx("conversation"),
      )
    ).status,
    403,
  );
  assert.equal(
    (await GET(request("GET", "projects/book"), ctx("book", "projects")))
      .status,
    404,
  );
  assert.equal(
    (await GET(request("GET", "projects/admin"), ctx("admin", "projects")))
      .status,
    404,
  );
  assert.equal(
    (
      await POST(
        request("POST", "pinky/handoff", "a".repeat(1201)),
        ctx("handoff"),
      )
    ).status,
    413,
  );
});
test("the relay separates sign-in, customer links, calendar and partner cookies", async (t) => {
  const calls: Request[] = [];
  t.mock.method(globalThis, "fetch", async (url: URL, init: RequestInit) => {
    const incoming = new Request(url, init);
    calls.push(incoming);
    const headers = new Headers();
    headers.append(
      "Set-Cookie",
      "shed-pinky=" + "c".repeat(64) + "; HttpOnly; Max-Age=86400; Path=/api",
    );
    headers.append("Set-Cookie", "other=private; Path=/");
    return Response.json({ ok: true }, { headers });
  });
  const result = await GET(
    request("GET", "pinky/conversation"),
    ctx("conversation"),
  );
  assert.equal(result.status, 200);
  assert.match(result.headers.get("cache-control")!, /no-store/);
  assert.match(result.headers.get("set-cookie")!, /shed-pinky-guest=c{64}/);
  assert.match(result.headers.get("set-cookie")!, /Path=\/api\/we-build/);
  assert.match(result.headers.get("set-cookie")!, /HttpOnly/);
  assert.doesNotMatch(result.headers.get("set-cookie")!, /other/);
  assert.equal(calls[0].headers.get("cookie"), "shed-pinky=" + "a".repeat(64));
  await GET(
    request("GET", "projects/availability?kind=paid&email=test"),
    ctx("availability", "projects"),
  );
  assert.equal(
    calls[1].url,
    "https://www.theideasshed.com/api/projects/availability?kind=paid",
  );
  assert.equal(calls[1].headers.get("cookie"), null);
  await POST(request("POST", "projects/book", "{}"), ctx("book", "projects"));
  assert.match(calls[2].headers.get("cookie")!, /shed-project=b{64}/);
  const token = JSON.stringify({ token: "z".repeat(43) });
  await DELETE(request("DELETE", "pinky/brief-link", token), ctx("brief-link"));
  assert.equal(await calls[3].text(), token);
  assert.equal(calls[3].headers.get("cookie"), null);
  for (const call of calls) {
    assert.equal(call.headers.get("origin"), "https://www.theideasshed.com");
    assert.equal(
      call.headers.get("x-ideas-shed-partner"),
      "my-impact-director",
    );
    assert.equal(call.headers.get("authorization"), null);
    assert.doesNotMatch(call.headers.get("cookie") || "", /unrelated/);
  }
});
