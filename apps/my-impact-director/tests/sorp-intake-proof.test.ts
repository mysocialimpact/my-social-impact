import { createHash, createHmac } from "node:crypto";
import assert from "node:assert/strict";
import { test } from "node:test";
import { assertSorpIntakeProof } from "../src/lib/sorp-intake-proof";
import { standaloneIntakeChannel } from "../src/lib/report-entry-channel";

const time = 1_800_000_000_000;
const secret = "private-fixture-does-not-contain-any-real-credentials";
const bytes = Buffer.from(
  '{"name":"Synthetic report.pdf","size":200,"consent":true}',
);
const base = {
  v: 1,
  issuer: "sorp2026",
  audience: "mid-charity-review",
  actor: { id: "test-only", email: "fixture@example.invalid", name: "Fixture" },
  action: "begin",
  bodyDigest: createHash("sha256").update(bytes).digest("hex"),
  expires: time / 1000 + 40,
};
function testRequest(p: Record<string, unknown>) {
  const payload = Buffer.from(JSON.stringify(p)).toString("base64url");
  const mac = createHmac("sha256", secret).update(payload).digest("hex");
  return new Request(
    "https://www.myimpactdirector.com/api/integrations/sorp/review",
    {
      method: "POST",
      headers: { authorization: `SORP-Review ${payload}.${mac}` },
      body: bytes,
    },
  );
}
test("only the explicit SORP review service may submit a current payload", () => {
  const req = testRequest(base);
  assert.equal(assertSorpIntakeProof(req, bytes, secret, time).action, "begin");
  assert.throws(() => assertSorpIntakeProof(req, bytes, "", time), {
    status: 503,
  });
  assert.throws(
    () => assertSorpIntakeProof(req, bytes, secret, time + 61_000),
    { status: 401 },
  );
  assert.throws(
    () =>
      assertSorpIntakeProof(
        testRequest({ ...base, audience: "other-service" }),
        bytes,
        secret,
        time,
      ),
    { status: 401 },
  );
  assert.throws(
    () => assertSorpIntakeProof(req, Buffer.from("{}"), secret, time),
    { status: 401 },
  );
});
test("standalone designation remains unclassified until the legacy handoff is retired", () => {
  const prior = process.env.MID_SORP_LEGACY_HANDOFF_RETIRED;
  try {
    delete process.env.MID_SORP_LEGACY_HANDOFF_RETIRED;
    assert.equal(standaloneIntakeChannel(), null);
    process.env.MID_SORP_LEGACY_HANDOFF_RETIRED = "true";
    assert.equal(standaloneIntakeChannel(), "my-impact-director");
  } finally {
    if (prior === undefined) delete process.env.MID_SORP_LEGACY_HANDOFF_RETIRED;
    else process.env.MID_SORP_LEGACY_HANDOFF_RETIRED = prior;
  }
});
