import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import {
  onboardingTestAddress,
  isOnboardingTest,
} from "../src/lib/onboarding-test";
import {
  classifyAccount,
  approvedFounderEmail,
} from "../src/lib/founder-policy";
import { prepareWorkspaceLink } from "../src/lib/workspace-link";
import { quoteAssessmentOrder } from "../src/lib/assessment-orders";

test("a rehearsal address belongs to a separate test customer and cannot link a workspace", async () => {
  const email = onboardingTestAddress(randomUUID());
  assert.equal(isOnboardingTest(email), true);
  assert.equal(onboardingTestAddress("invalid"), "");
  assert.equal(isOnboardingTest("marcus@mysocialimpact.org"), false);
  assert.equal(approvedFounderEmail(email), false);
  assert.equal(classifyAccount({ id: "test", email }).classification, "test");
  const user = {
    id: "test",
    name: "Onboarding",
    email,
    founder: false,
    emailVerified: true,
  };
  await assert.rejects(prepareWorkspaceLink(user), /independent workspaces/);
  const env = {
    VERCEL_ENV: "production",
    VERCEL_TARGET_ENV: "production",
    ASSESSMENT_CHECKOUT_SANDBOX: "false",
    ASSESSMENT_CHECKOUT_ENABLED: "true",
    REVIEWS_ENABLED: "true",
    OPENAI_API_KEY: "fixture",
    CRON_SECRET: "fixture",
    ASSESSMENT_STRIPE_SECRET_KEY: "sk_live_fixture",
    ASSESSMENT_STRIPE_PUBLISHABLE_KEY: "pk_live_fixture",
    ASSESSMENT_STRIPE_WEBHOOK_SECRET: "whsec_fixture",
    ASSESSMENT_STRIPE_ACCOUNT: "acct_fixture",
  };
  const prior = Object.fromEntries(
    Object.keys(env).map((key) => [key, process.env[key]]),
  );
  try {
    Object.assign(process.env, env);
    await assert.rejects(
      quoteAssessmentOrder(user, { review: randomUUID(), tier: "advanced" }),
      /Use Stripe Sandbox/,
    );
  } finally {
    for (const [key, value] of Object.entries(prior)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});
