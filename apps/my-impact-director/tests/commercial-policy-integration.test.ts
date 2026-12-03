import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { database, query } from "../src/lib/db";
import { FOUNDER_OWNER } from "../src/lib/founder-policy";
import { tokenHash, accessCookie, EMAIL_COOKIE } from "../src/lib/access";
import { bundlePriceTerms } from "../src/lib/commercial-policy";
import { GET, POST } from "../src/app/api/founder/commercial/policy/route";

test(
  "founder changes require verified access, use optimistic locking and scope subsidies to the report owner",
  { skip: process.env.RUN_POLICY_DATABASE_TEST !== "1" },
  async () => {
    const url = new URL(process.env.DATABASE_URL!);
    assert.match(url.hostname, /^(127\.0\.0\.1|localhost)$/);
    assert.equal(url.pathname, "/mid_policy_validation");
    // Run in a disposable pricing database, never in a customer database.
    const id = randomUUID(),
      report = randomUUID(),
      base = "http://localhost:3000/api/founder/commercial/policy";
    const request = (
      cookie: string,
      body?: object,
      origin = "http://localhost:3000",
    ) =>
      new Request(base, {
        method: body ? "POST" : "GET",
        headers: { cookie, origin, "content-type": "application/json" },
        body: body ? JSON.stringify(body) : undefined,
      });
    let original: unknown;
    try {
      const {
        rows: [first],
      } = await database().query(
        "SELECT settings FROM director.commercial_policy WHERE singleton",
      );
      original = first.settings;
      await query(
        "INSERT INTO director.users(id,email,name,email_verified_at,canonical_owner_id,account_class) VALUES($1,$2,'Founder fixture',now(),$1,'founder') ON CONFLICT DO NOTHING",
        [FOUNDER_OWNER, "policy-founder@example.invalid"],
      );
      await query(
        "INSERT INTO director.users(id,email,name,email_verified_at) VALUES($1,$2,'Customer fixture',now())",
        [id, id + "@example.invalid"],
      );
      const session = async (owner: string) => {
        const token = randomBytes(32).toString("base64url");
        await query(
          "INSERT INTO director.access_sessions(token_hash,owner_id,kind,expires_at) VALUES($1,$2,'email',now()+interval '1 hour')",
          [tokenHash(token), owner],
        );
        return accessCookie(token, 3600, EMAIL_COOKIE).split(";")[0];
      };
      const founderCookie = await session(FOUNDER_OWNER),
        customer = await session(id);
      assert.equal((await GET(request(""))).status, 401);
      assert.equal((await GET(request(customer))).status, 403);
      const response = await GET(request(founderCookie));
      assert.equal(response.status, 200);
      const { revision, policy } = await response.json();
      const input = {
        action: "save",
        revision,
        policy: { ...policy, freeReports: 4 },
      };
      assert.equal(
        (await POST(request(founderCookie, input, "https://other.example")))
          .status,
        403,
      );
      assert.equal((await POST(request(customer, input))).status, 403);
      assert.equal((await POST(request(founderCookie, input))).status, 200);
      assert.equal((await POST(request(founderCookie, input))).status, 409);
      assert.equal(
        (await (await GET(request(founderCookie))).json()).policy.freeReports,
        4,
      );
      await query(
        "INSERT INTO director.reports(id,owner_id,title,sha256,file_bytes,consent_version,commercial_model) VALUES($1,$2,'Policy fixture',$3,$4,'fixture','snapshot_v1')",
        [report, id, id, Buffer.from("qa")],
      );
      assert.equal(
        (
          await POST(
            request(founderCookie, {
              action: "subsidy",
              report,
              tier: "advanced",
              minimum: 500,
              days: 1,
              reason: "Founder-approved test",
            }),
          )
        ).status,
        200,
      );
      assert.equal(
        (await bundlePriceTerms(database(), { ownerId: id, reportId: report }))
          .minimum.advanced,
        500,
      );
      assert.equal(
        (
          await bundlePriceTerms(database(), {
            ownerId: FOUNDER_OWNER,
            reportId: report,
          })
        ).minimum.advanced,
        1900,
      );
      await query(
        "UPDATE director.bundle_subsidies SET expires_at=now()-interval '1 minute' WHERE report_id=$1",
        [report],
      );
      assert.equal(
        (await bundlePriceTerms(database(), { ownerId: id, reportId: report }))
          .minimum.advanced,
        1900,
      );
    } finally {
      if (original !== undefined)
        await query(
          "UPDATE director.commercial_policy SET settings=$1,revision=revision+1 WHERE singleton",
          [JSON.stringify(original)],
        );
      await query("DELETE FROM director.reports WHERE id=$1", [report]);
      await query("DELETE FROM director.verified_addresses WHERE owner_id=$1", [
        id,
      ]);
      await query("DELETE FROM director.users WHERE id=$1", [id]);
      await database().end();
    }
  },
);
