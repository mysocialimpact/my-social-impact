/** Explicit one-shot preview calibration. Never runs as part of an ordinary build. */
import { AIError, aiAvailable, type Usage } from "../src/lib/ai";
import { database, query } from "../src/lib/db";
import { dailyUsageCost, recordUsageCost } from "../src/lib/security";
import { assessSnapshot } from "../src/lib/free-snapshot";
import { readCommercialPolicy } from "../src/lib/commercial-policy";
import { defaultCommercialPolicy } from "../src/lib/commercial-policy-types";
import { VERSION } from "../src/lib/rubric";
import { calibrationFixtures } from "../tests/calibration-fixtures";

const validation = "my_impact_director_validation";
if (
  process.env.VERCEL_ENV !== "preview" ||
  new URL(process.env.DATABASE_URL || "https://missing").pathname !==
    "/" + validation ||
  !process.argv.includes("--run") ||
  !aiAvailable()
)
  throw new Error(
    "Requires a Vercel preview, the validation database, existing managed model access and --run.",
  );

const marker = "free-snapshot-calibration:2026-12:small-credible:claims";
let usage: Usage | undefined;
try {
  const [env] = await query<{ name: string; has_policy: boolean }>(
    "SELECT current_database() AS name, to_regclass('director.commercial_policy') IS NOT NULL AS has_policy",
  );
  if (env.name !== validation) throw new Error("Validation database required.");
  // A validation environment can calibrate the proposed default before applying the policy migration.
  const policy = env.has_policy
    ? await readCommercialPolicy()
    : defaultCommercialPolicy;
  if (
    policy.snapshotModel !== defaultCommercialPolicy.snapshotModel ||
    !policy.freeClaims ||
    policy.freeReports < 1 ||
    (await dailyUsageCost()) + 0.05 > policy.dailyBudgetUsd
  )
    throw new Error(
      "Validation generation policy does not permit this calibration.",
    );
  const reserved = await query(
    `INSERT INTO director.audit(actor_id,action,resource_id,event_key)
     VALUES('qa-snapshot-calibration','snapshot-calibration-reserved','small-credible',$1)
     ON CONFLICT(event_key) DO NOTHING RETURNING id`,
    [marker],
  );
  if (!reserved.length)
    throw new Error("The single permitted run was already reserved.");
  const fixture = calibrationFixtures.find((f) => f.id === "small-credible")!;
  const result = await assessSnapshot(
    [{ page: 1, readable: true, extraction: "text", text: fixture.text }],
    "claims",
    VERSION + "-snapshot-v1-claims",
    fixture.title,
    policy.snapshotModel,
  );
  usage = result.usage;
  console.log(
    "SNAPSHOT_CALIBRATION",
    JSON.stringify({
      fixture: fixture.id,
      perspective: "claims",
      model: usage.model,
      inputTokens: usage.inputTokens,
      outputTokens: usage.outputTokens,
      estimatedCostUsd: usage.cost,
      durationMs: usage.duration,
      coverage: result.data.scores.claims?.coverage,
      overall: result.data.scores.claims?.overall,
      observation: result.data.actions.summary,
    }),
  );
} catch (error) {
  if (error instanceof AIError) {
    usage = error.usage;
    console.error(
      "SNAPSHOT_CALIBRATION_FAILED",
      JSON.stringify({
        code: error.code,
        model: usage?.model,
        inputTokens: usage?.inputTokens,
        outputTokens: usage?.outputTokens,
        estimatedCostUsd: usage?.cost,
      }),
    );
  } else {
    console.error(
      "SNAPSHOT_CALIBRATION_FAILED",
      error instanceof Error &&
        [
          "Validation database required.",
          "Validation generation policy does not permit this calibration.",
          "The single permitted run was already reserved.",
        ].includes(error.message)
        ? error.message
        : "Validation service unavailable.",
    );
  }
  process.exitCode = 1;
} finally {
  if (usage) await recordUsageCost(usage.cost);
  await database().end();
}
