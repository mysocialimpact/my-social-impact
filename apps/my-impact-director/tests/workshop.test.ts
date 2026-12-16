import { test } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import {
  bookingContext,
  kickoffSummary,
  savedBooking,
} from "../src/components/workshop/kickoff";
import type { PinkyState } from "../src/components/workshop/pinky-types";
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

test("checking for Pinky never creates a conversation for a new visitor", async (t) => {
  const calls: Request[] = [];
  t.mock.method(globalThis, "fetch", async (url: URL, init: RequestInit) => {
    calls.push(new Request(url, init));
    return Response.json({ exchanges: [], assessment: null, remaining: 4 });
  });
  const path = "pinky/conversation?resume=1";
  for (const cookie of [
    "",
    "shed-pinky-guest=invalid",
    "shed-pinky-other=" + "a".repeat(64),
  ]) {
    const fresh = new NextRequest(site + "/api/we-build/" + path, {
      headers: { cookie },
    });
    const result = await GET(fresh, ctx("conversation"));
    assert.equal(await result.json(), null);
    assert.match(result.headers.get("cache-control")!, /no-store/);
    assert.equal(result.headers.get("set-cookie"), null);
  }
  assert.equal(calls.length, 0);
  await GET(request("GET", path), ctx("conversation"));
  assert.equal(calls.length, 1);
  assert.equal(calls[0].headers.get("cookie"), "shed-pinky=" + "a".repeat(64));
  assert.equal(
    calls[0].url,
    "https://www.theideasshed.com/api/pinky/conversation",
  );
});

const started: PinkyState = {
  exchanges: [
    {
      user: "We need to track our outcomes",
      assistant: "Who will use it?",
      inputMode: "text",
    },
  ],
  remaining: 3,
  assessment: null,
};
const finished: PinkyState = {
  ...started,
  remaining: 0,
  assessment: {
    category: "software",
    idea: "Track the outcomes of workshops",
    deliverables: ["A short form", "A dashboard"],
    expectedOutcome: "Compare workshops",
    longer: [],
    needs: [],
    examples: [],
    workingTogether: "",
    cost: "",
  },
};

test("Details starts with the visitor’s idea, then uses the completed brief", () => {
  assert.equal(kickoffSummary(null), "");
  assert.equal(kickoffSummary(started), started.exchanges[0].user);
  assert.equal(
    kickoffSummary(finished),
    "Track the outcomes of workshops\n• A short form\n• A dashboard",
  );
  const long = {
    ...started,
    exchanges: [{ ...started.exchanges[0], user: "x".repeat(32000) }],
  };
  assert.ok(kickoffSummary(long).length <= 1000);
  assert.equal(long.exchanges[0].user.length, 32000);
});

test("a prefilled summary is private until the visitor chooses a sharing option", () => {
  for (const chat of [started, finished]) {
    assert.deepEqual(
      bookingContext(chat, "private", kickoffSummary(chat), " Monday please "),
      {
        includePinky: false,
        note: "Monday please",
      },
    );
    assert.deepEqual(
      bookingContext(chat, "summary", "My edited text", " Monday please "),
      {
        includePinky: false,
        note: "My edited text\n\nMonday please",
      },
    );
  }
  assert.deepEqual(
    bookingContext(finished, "full", kickoffSummary(finished), ""),
    {
      includePinky: true,
      note: undefined,
    },
  );
  assert.deepEqual(bookingContext(finished, "full", "A smaller project", ""), {
    includePinky: true,
    note: "A smaller project",
  });
  for (const chat of [null, started]) {
    assert.deepEqual(bookingContext(chat, "full", "Old brief", ""), {
      includePinky: false,
      note: undefined,
    });
  }
  assert.deepEqual(bookingContext(null, "summary", "Cleared chat", ""), {
    includePinky: false,
    note: undefined,
  });
});

test("an expired return from Pinky can't restore personal details or discard a live reservation", (t) => {
  const previous = Object.getOwnPropertyDescriptor(
    globalThis,
    "sessionStorage",
  );
  const values = new Map<string, string>();
  Object.defineProperty(globalThis, "sessionStorage", {
    configurable: true,
    value: {
      getItem: (key: string) => values.get(key),
      removeItem: (key: string) => values.delete(key),
    },
  });
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, "sessionStorage", previous);
    else Reflect.deleteProperty(globalThis, "sessionStorage");
  });
  const key = "mid-shed-hold-visitor";
  const draft = {
    returnSlot: "2027-01-05T10:00:00Z",
    name: "Test visitor",
    expires: Date.now() + 60000,
  };
  values.set(key, JSON.stringify(draft));
  assert.deepEqual(savedBooking(key), draft);
  assert.equal(savedBooking("mid-shed-hold-guest"), null);
  values.set(key, JSON.stringify({ ...draft, expires: Date.now() - 1 }));
  assert.equal(savedBooking(key), null);
  assert.equal(values.has(key), false);
  values.set(
    key,
    JSON.stringify({ ...draft, expires: Date.now() - 1, reference: "held" }),
  );
  assert.equal(savedBooking(key)?.reference, "held");
});

import {
  QUESTIONS,
  OPEN_QUESTIONS,
  PILLARS,
  score,
} from "../src/components/workshop/readiness";

test("Ideas Shed readiness uses three equally weighted questions per pillar and four optional reflections", () => {
  assert.equal(OPEN_QUESTIONS.length, 4);
  assert.equal(PILLARS.length, 7);
  assert.deepEqual(
    QUESTIONS.map((q) => q.pillar),
    Array.from({ length: 21 }, (_, i) => Math.floor(i / 3)),
  );
  for (const q of QUESTIONS) assert.equal(q.levels.length, 5);
  assert.equal(score(Array(21).fill(1)).overall, 0);
  assert.equal(score(Array(21).fill(5)).overall, 100);
  const result = score([1, 1, 1, ...Array(18).fill(4)]);
  assert.equal(result.overall, 64);
  assert.equal(result.opportunities[0].next, PILLARS[0].next);
  assert.equal(result.pillars[0].score, 0);
  assert.throws(() => score(Array(20).fill(3)));
});
