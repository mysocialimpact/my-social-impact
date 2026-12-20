import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";

const files = [
  "src/lib/ai.ts",
  "src/lib/paid-model.ts",
  "src/lib/assessment-intelligence.ts",
  "src/lib/methodology-definitions.ts",
  "src/lib/paid-page-renders.ts",
  "src/lib/assessment-limits.ts",
  "src/lib/documents.ts",
  "src/lib/file-limits.ts",
  "src/lib/pipeline.ts",
  "src/lib/free-snapshot.ts",
  "src/lib/reviews.ts",
  "src/lib/assessment.ts",
  "src/lib/commercial-policy.ts",
  "src/lib/commercial-policy-types.ts",
  "src/lib/assessment-orders.ts",
  "src/lib/paid-assessments.ts",
  "src/lib/bundle-analysis.ts",
  "src/lib/report-visual.ts",
  "src/lib/report-methodology.ts",
  "src/lib/rubric.ts",
  "src/lib/passages.ts",
  "src/lib/paid-perspective-scores.ts",
  "src/lib/paid-document-evidence.ts",
  "src/lib/paid-quality.ts",
  "src/lib/paid-release.ts",
  "src/lib/snapshot-choice.ts",
  "src/app/api/worker/route.ts",
  "src/app/api/assessment-checkout/worker/route.ts",
  "vercel.json",
];
export async function readAssessmentBuildSource(
  root = new URL("../", import.meta.url),
) {
  const sources = Object.fromEntries(
    await Promise.all(
      files.map(async (file) => [
        file,
        await readFile(new URL(file, root), "utf8"),
      ]),
    ),
  );
  const passage = (file, expression) =>
    sources[file].match(expression)?.[1] ?? null;
  const numeric = (file, expression) => {
    const found = passage(file, expression);
    return found ? Number(found.replaceAll("_", "")) : null;
  };
  const paid = "src/lib/paid-assessments.ts";
  const bundle = "src/lib/bundle-analysis.ts";
  const snapshot = "src/lib/free-snapshot.ts";
  const transport = "src/lib/ai.ts";
  const freeWorker = "src/app/api/worker/route.ts";
  const paidWorker = "src/app/api/assessment-checkout/worker/route.ts";
  const values = {
    compact:
      sources[paid].includes("o.compact_engine") &&
      sources[bundle].includes("if (job.compact)"),
    ultimateCallLimit: numeric(
      "src/lib/assessment-limits.ts",
      /ultimate: \{ calls: (\d+)/,
    ),
    ultimateBudget: numeric(
      "src/lib/assessment-limits.ts",
      /ultimate: \{ calls: \d+, usd: (\d+)/,
    ),
    snapshotBudget: numeric(
      "src/lib/assessment-limits.ts",
      /snapshot: \{ calls: \d+, usd: (\d+)/,
    ),
    endpoint: passage(transport, /fetch\("(https:\/\/[^"]+chat\/completions)"/),
    timeoutMs: numeric(transport, /: AbortSignal\.timeout\(([\d_]+)\)/),
    ultimateTimeoutMs: numeric(
      transport,
      /streaming\s*\? AbortSignal\.timeout\(([\d_]+)\)/,
    ),
    snapshotReasoning: passage(snapshot, /model, reasoningEffort: "([^"]+)"/),
    snapshotTokens: numeric(
      snapshot,
      /model, reasoningEffort: "[^"]+", maxOutputTokens: (\d+)/,
    ),
    ocrReasoning: passage(
      "src/lib/pipeline.ts",
      /model: snapshotModel!,\s*reasoningEffort: "([^"]+)"/,
    ),
    ocrTokens: numeric(
      "src/lib/pipeline.ts",
      /model: snapshotModel!,\s*reasoningEffort: "[^"]+",\s*maxOutputTokens: (\d+)/,
    ),
    ocrPages: numeric(snapshot, /unreadable\.length <= (\d+)/),
    snapshotVersion: passage(
      "src/lib/reviews.ts",
      /VERSION\}-([^$]+)-\$\{framework\}/,
    ),
    advancedReasoning: passage(
      bundle,
      /reasoningEffort: advanced \? \("([^"]+)"/,
    ),
    ultimateReasoning: passage(
      bundle,
      /reasoningEffort: advanced \? \("[^"]+" as const\) : \("([^"]+)"/,
    ),
    advancedTokens: numeric(bundle, /maxOutputTokens: advanced \? (\d+)/),
    ultimateTokens: numeric(bundle, /maxOutputTokens: advanced \? \d+ : (\d+)/),
    batch: numeric(bundle, /job\.batch \? (\d+) : \d+/),
    visualEvidenceBatch: numeric(bundle, /uninspected\.slice\(0, (\d+)\)/),
    challengeRounds: numeric(bundle, /challengeRound > (\d+)/),
    paidQualityVersion: passage(
      "src/lib/paid-release.ts",
      /paidQualityVersion = "([^"]+)"/,
    ),
    maxPerspectives: numeric(paid, /capacity\.active >= (\d+)/),
    leaseMinutes: numeric(
      paid,
      /generation=generation\+1,next_attempt_at=now\(\)\+interval '(\d+) minutes'/,
    ),
    attempts: numeric(
      paid,
      /j\.result IS NULL AND j\.attempts<(\d+) AND j\.next_attempt_at/,
    ),
    admissionMs: numeric(paid, /const deadline = Date\.now\(\) \+ ([\d_]+)/),
    maxDocumentPages: numeric("src/lib/file-limits.ts", /MAX_PAGES = ([\d_]+)/),
    extractedTextLimit: numeric("src/lib/documents.ts", /MAX_TEXT = ([\d_]+)/),
    designImageWidth: numeric("src/lib/report-visual.ts", /width = ([\d_]+),/),
    freeDeadline: numeric(freeWorker, /export const maxDuration = (\d+)/),
    paidDeadline: numeric(paidWorker, /export const maxDuration = (\d+)/),
    version: passage("src/lib/rubric.ts", /export const VERSION = "([^"]+)"/),
    designVersion: passage(
      "src/lib/report-methodology.ts",
      /export const REPORT_VERSION = "([^"]+)"/,
    ),
    minimumPerPrinciple: numeric(
      "src/lib/rubric.ts",
      /minimumPerPrinciple: (\d+)/,
    ),
    minimumTotal: numeric("src/lib/rubric.ts", /minimumTotal: (\d+)/),
    paidBatchesWired: sources[paid].includes("batch: job.attempts === 1"),
    externalFallback:
      sources[transport].match(/await fetch\([^\n]+chat\/completions/g)
        ?.length === 1 && !/fallback|ai-gateway/i.test(sources[transport])
        ? "No fallback in the structured transport"
        : null,
    crons: JSON.parse(sources["vercel.json"]).crons.filter(({ path }) =>
      ["/api/worker", "/api/assessment-checkout/worker"].includes(path),
    ),
  };
  const git =
    process.env.VERCEL_GIT_COMMIT_SHA ??
    spawnSync("git", ["rev-parse", "HEAD"], {
      cwd: root,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).stdout?.trim();
  const dirty = process.env.VERCEL_GIT_COMMIT_SHA
    ? false
    : !!spawnSync("git", ["status", "--porcelain"], {
        cwd: root,
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
      }).stdout?.trim();
  return {
    revision: git?.match(/^[a-f0-9]{40}$/i) ? git : null,
    dirty,
    builtAt: new Date().toISOString(),
    deploymentId:
      process.env.VERCEL_DEPLOYMENT_ID?.match(/^dpl_[a-zA-Z0-9]+$/)?.[0] ??
      null,
    sha: createHash("sha256").update(JSON.stringify(sources)).digest("hex"),
    values,
    sources,
  };
}

export async function writeAssessmentConfiguration(
  root = new URL("../", import.meta.url),
) {
  const manifest = await readAssessmentBuildSource(root);
  const directory = new URL("artifacts/", root);
  await mkdir(directory, { recursive: true });
  await writeFile(
    new URL("assessment-configuration.json", directory),
    JSON.stringify(manifest),
  );
  return manifest;
}
