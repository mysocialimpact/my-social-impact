import assert from "node:assert/strict";
import { randomUUID, randomBytes } from "node:crypto";
import { hash } from "../src/lib/bi/store";
import { query, database } from "../src/lib/db";
import { FOUNDER_OWNER } from "../src/lib/founder-policy";
import { GET, POST } from "../src/app/api/research/route";
import { POST as admin } from "../src/app/api/founder/intelligence/route";
const url = new URL(process.env.DATABASE_URL!);
assert(
  ["localhost", "127.0.0.1"].includes(url.hostname) &&
    url.pathname === "/my_impact_director_validation",
);
assert(!process.env.BI_ENABLE_SEND);
const origin = "http://localhost:3100",
  fixture = randomUUID(),
  session = randomBytes(32).toString("base64url");
const initial = await query(
  "insert into director.users(id,email,name,email_verified_at,canonical_owner_id,account_class) values($1,$2,'QA',now(),$1,'founder') on conflict do nothing returning id",
  [FOUNDER_OWNER, fixture + "@example.invalid"],
);
await query(
  "insert into director.access_sessions(token_hash,owner_id,kind,expires_at) values($1,$2,'email',now()+interval '1 hour')",
  [hash(session), FOUNDER_OWNER],
);
const founder = async (
  action: string,
  value?: unknown,
  id?: string,
  revision?: number,
) =>
  admin(
    new Request(origin + "/api/founder/intelligence", {
      method: "POST",
      headers: {
        origin,
        cookie: "mid_saved=" + session,
        "content-type": "application/json",
      },
      body: JSON.stringify({ action, value, id, revision }),
    }),
  );
const input = (
  kind: string,
  data: Record<string, string>,
  org?: string,
  person?: string,
) => ({
  kind,
  data,
  org,
  person,
  confidence: 90,
  source: "https://example.invalid",
  request: randomUUID(),
});
async function ok(r: Response) {
  const data = await r.json();
  assert.equal(r.status, 200, JSON.stringify(data.error));
  return data;
}
let org: string | undefined;
try {
  const token = (await ok(await founder("key", fixture))).token;
  const endpoint = origin + "/api/research";
  const headers = {
    authorization: "Bearer " + token,
    "content-type": "application/json",
  };
  const write = (data: unknown) =>
    POST(
      new Request(endpoint, {
        method: "POST",
        headers,
        body: JSON.stringify(data),
      }),
    );
  assert.equal((await GET(new Request(endpoint))).status, 401);
  const spec = input("organisation", { name: fixture, country: "Kenya" });
  org = (await ok(await write(spec))).id;
  assert.equal((await ok(await write(spec))).id, org);
  assert.equal((await write({ ...spec, request: randomUUID() })).status, 409);
  assert.equal(
    (
      await write({
        ...input("organisation", { country: "Uganda" }),
        confidence: 2,
        id: org,
        revision: 1,
      })
    ).status,
    409,
  );
  await ok(
    await write({
      ...input("organisation", { industry: "Fixture" }),
      id: org,
      revision: 1,
    }),
  );
  assert.equal(
    (
      await write(
        input("progress", { name: "Incomplete", status: "Complete" }, org),
      )
    ).status,
    400,
  );
  const id = (
    await ok(
      await write(
        input(
          "person",
          {
            name: "Test",
            email: fixture + "@example.invalid",
            emailSource: spec.source,
            emailStatus: "Verified public",
            verified: "2026-01-01",
          },
          org,
        ),
      ),
    )
  ).id;
  await ok(await write(input("person", { name: "Second" }, org)));
  await ok(
    await write({
      ...input("person", { title: "Director" }, org),
      id,
      revision: 1,
    }),
  );
  const report = (
    await ok(
      await write(input("report", { name: "Report", url: spec.source }, org)),
    )
  ).id;
  await ok(await founder("review", {}, report, 1));
  const rel = input(
    "relationship",
    { name: "Private history", type: "Existing" },
    org,
    id,
  );
  assert.equal((await write(rel)).status, 403);
  await ok(await founder("save", rel));
  const draft = (
    await ok(
      await founder(
        "save",
        input(
          "draft",
          {
            body: "Question\nMarcus Warry\nNo further messages",
            subject: "Test",
          },
          org,
          id,
        ),
      ),
    )
  ).id;
  assert.equal((await founder("approve", null, draft, 1)).status, 400);
  await ok(
    await founder(
      "save",
      input(
        "policy",
        { subscriber: "Corporate", permission: "Reviewed", basis: "Test only" },
        org,
      ),
    ),
  );
  await ok(await founder("approve", null, draft, 1));
  const queue = await ok(await GET(new Request(endpoint, { headers })));
  assert(!JSON.stringify(queue).includes("Private history"));
  await ok(await founder("suppress", null, id, 2));
  assert.equal(
    (
      await write({
        ...input("person", { title: "New" }, org),
        id,
        revision: 2,
      })
    ).status,
    403,
  );
  const [t] = await query<{ id: string }>(
    "select id from director.bi_tokens where label=$1",
    [fixture],
  );
  await ok(await founder("revoke", null, t.id));
  assert.equal((await GET(new Request(endpoint, { headers }))).status, 401);
  console.log(
    "Research, approval, suppression and privacy checks passed. No send request made.",
  );
} finally {
  if (org) await query("delete from director.bi_records where id=$1", [org]);
  await query("delete from director.bi_tokens where label=$1", [fixture]);
  await query("delete from director.access_sessions where token_hash=$1", [
    hash(session),
  ]);
  if (initial.length)
    await query("delete from director.users where id=$1", [FOUNDER_OWNER]);
  await database().end();
}
