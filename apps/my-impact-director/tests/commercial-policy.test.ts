import assert from "node:assert/strict";
import test from "node:test";
import {
  bundleQuote,
  professionalReviewQuote,
} from "../src/lib/commercial-policy";
import {
  commercialPolicySchema,
  defaultCommercialPolicy,
  policyTerms,
  deliveryFloor,
} from "../src/lib/commercial-policy-types";

test("unverified delivery costs prevent automatic discounts and Human sales", () => {
  const terms = policyTerms(defaultCommercialPolicy);
  assert.deepEqual(terms.suggested, {
    advanced: 1900,
    ultimate: 2900,
    human: 9900,
  });
  assert.equal(terms.minimum.advanced, 1900);
  assert.equal(terms.available.human, false);
  assert.throws(() => bundleQuote(terms, "human", 0));
  assert.throws(() => bundleQuote(terms, "advanced", 0, 1899));
  const quote = bundleQuote(terms, "advanced", 200, 2500);
  assert.equal(quote.suggested, 1900);
  assert.equal(quote.list, 2500);
  assert.equal(quote.due, 2300);
  assert.throws(() => bundleQuote(terms, "advanced", 0, 1_000_001));
});

test("documented fees, taxes, labour and overhead determine the lowest price", () => {
  const p = structuredClone(defaultCommercialPolicy);
  Object.assign(p, {
    paymentFixedPence: 20,
    paymentFeeBps: 150,
    taxBps: 2000,
    humanCapacity: 2,
  });
  Object.assign(p.tiers.advanced, {
    ai: 100,
    labour: 0,
    overhead: 100,
    basis: "Measured test fixture",
  });
  Object.assign(p.tiers.human, {
    ai: 100,
    labour: 3900,
    overhead: 100,
    basis: "Measured test fixture",
  });
  assert.equal(deliveryFloor(p.tiers.advanced, p), 269);
  const terms = policyTerms(commercialPolicySchema.parse(p));
  assert.equal(terms.minimum.advanced, 269);
  assert.equal(terms.available.human, true);
  assert.equal(bundleQuote(terms, "advanced", 0, 269).due, 269);
  assert.throws(() => bundleQuote(terms, "advanced", 0, 268));
  assert.throws(() => bundleQuote(terms, "human", 0, 14901));
  p.tiers.advanced.minimum = 500;
  assert.equal(policyTerms(p).minimum.advanced, 500);
  p.tiers.advanced.overhead = 1900;
  assert.equal(commercialPolicySchema.safeParse(p).success, false);
  p.tiers.advanced.ai = null;
  assert.equal(commercialPolicySchema.safeParse(p).success, false);
});

test("settings reject invalid model ordering and alert limits", () => {
  const p = structuredClone(defaultCommercialPolicy);
  assert.equal(commercialPolicySchema.safeParse(p).success, true);
  assert.equal(
    commercialPolicySchema.safeParse({ ...p, ultimateModel: p.snapshotModel })
      .success,
    false,
  );
  assert.equal(
    commercialPolicySchema.safeParse({ ...p, alertUsd: 21 }).success,
    false,
  );
});

test("the fixed review honours a zero cap and keeps flexible pricing closed without costs", () => {
  const paused = policyTerms(defaultCommercialPolicy);
  assert.throws(() => professionalReviewQuote(paused, 2900), /paused/);
  const open = policyTerms({ ...defaultCommercialPolicy, humanCapacity: 10 });
  assert.equal(professionalReviewQuote(open, 2900).due, 12100);
  const costly = structuredClone(defaultCommercialPolicy);
  costly.humanCapacity = 10;
  costly.tiers.human.minimum = 15500;
  assert.equal(policyTerms(costly).professionalReviewAvailable, false);
  assert.throws(() => bundleQuote(open, "human", 2900), /unavailable/);
});
