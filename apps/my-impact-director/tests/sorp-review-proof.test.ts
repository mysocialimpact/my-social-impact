import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash, createHmac, randomBytes, randomUUID } from "node:crypto";
import { verifySorpRequest } from "../src/lib/sorp-review-proof";
test("SORP statements bind the trusted application, subject, operation, body and expiry", () => {
  const key = randomBytes(48).toString("hex"),
    body = Buffer.from("{}"),
    now = Date.now();
  const claims = {
    v: 2,
    issuer: "sorp2026",
    audience: "mid-charity-review-v2",
    actor: {
      authority: "sorp-platform",
      id: "test-qa",
      email: "fixture@example.invalid",
      name: "Fixture",
      mailboxVerified: false,
    },
    action: "list",
    nonce: randomUUID(),
    bodyDigest: createHash("sha256").update(body).digest("hex"),
    expires: Math.floor(now / 1000) + 40,
  };
  const sign = (p: object) => {
    const payload = Buffer.from(JSON.stringify(p)).toString("base64url");
    return (
      "SORP-Review " +
      payload +
      "." +
      createHmac("sha256", key).update(payload).digest("hex")
    );
  };
  assert.deepEqual(verifySorpRequest(sign(claims), body, key, now), claims);
  for (const delta of [
    { issuer: "other" },
    { audience: "other" },
    { action: "admin" },
    { v: 1 },
    { expires: 0 },
    { expires: claims.expires + 60 },
    { actor: { ...claims.actor, founder: true } },
  ])
    assert.throws(() =>
      verifySorpRequest(sign({ ...claims, ...delta }), body, key, now),
    );
  assert.throws(() =>
    verifySorpRequest(sign(claims), Buffer.from("{ }"), key, now),
  );
  assert.throws(() => verifySorpRequest(sign(claims), body, key, now + 60000));
  assert.throws(() => verifySorpRequest(null, body, key, now));
});
