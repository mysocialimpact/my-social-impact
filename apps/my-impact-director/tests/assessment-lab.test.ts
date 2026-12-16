import assert from "node:assert/strict";
import { test } from "node:test";
import { calculateFrameworkScores, type Page } from "../src/lib/assessment";
import { criteria } from "../src/lib/rubric";
import {
  preparePrototype,
  prototypeRequests,
  prototypeRepairRequest,
  prototypeResult,
  verifyPrototype,
} from "../src/lib/assessment-lab-prototype";
import {
  compareExperiments,
  defaultCommercialInputs,
  labCriteria,
  labPrinciples,
  modelEconomics,
  type LabExperiment,
} from "../src/lib/assessment-lab-types";

const page: Page = {
  page: 1,
  readable: true,
  extraction: "text",
  text: "This report identifies the outcome for participating organisations.",
};
const example = {
  status: "assessed",
  score: 3,
  explanation: "The source is clear about the outcome.",
  limitations: [],
  improvement: "Add baseline and comparative reporting evidence.",
  confidence: "medium",
  evidenceIds: ["P1.1"],
  visualPages: [],
  anchorReason: null,
  barrier: null,
};
const commentary = {
  summary: "The findings are grounded in the source.",
  recommendations: ["Compare outcomes with a baseline."],
  challenge: null,
  publicationPlan: null,
  claimRewrites: [],
  inspectedPages: [],
};

test("the isolated prototype plans three requests and repairs only an invalid evidence row", () => {
  const prepared = preparePrototype([page], []);
  const requests = prototypeRequests(
    prepared,
    "advanced",
    "openai/gpt-6.1-sol",
  );
  assert.deepEqual(
    requests.map((p) => p.framework),
    ["claims", "excellence", "report"],
  );
  assert.ok(requests.every((p) => p.input.passages === prepared.passages));
  const findings = Object.fromEntries(
    criteria("claims").map((row) => [row.id, example]),
  );
  const id = criteria("claims")[0].id;
  const rejected = verifyPrototype(prepared, "claims", {
    ...commentary,
    findings: { ...findings, [id]: { ...example, evidenceIds: ["made-up"] } },
  });
  assert.equal(Object.keys(rejected.approved).length, 19);
  assert.deepEqual(
    rejected.repair.map((r) => r.id),
    [id],
  );
  assert.equal(rejected.summaryRepair, null);
  const repair = prototypeRepairRequest(requests[0], rejected)!;
  assert.deepEqual(
    repair.input.rubric.map((x) => x.id),
    [id],
  );
  assert.equal(
    repair.schema.safeParse({ findings: { [id]: example } }).success,
    true,
  );
  const resolved = verifyPrototype(
    prepared,
    "claims",
    { findings: { [id]: example } },
    rejected,
  );
  assert.equal(prototypeRepairRequest(requests[0], resolved), null);
  const result = prototypeResult("claims", resolved);
  assert.equal(result.coverage, 20);
  assert.equal(
    result.overall,
    calculateFrameworkScores(result.criteria, "claims").overall,
  );
  assert.equal(result.criteria[0].evidence[0].quote, page.text);
});

test("design needs observed physical pages and withholds an unaudited headline", () => {
  const second = { ...page, page: 2 };
  const prepared = preparePrototype(
    [page, second],
    [
      { page: 1, dataUrl: "data:image/jpeg;base64,sample" },
      { page: 2, dataUrl: "data:image/jpeg;base64,sample" },
    ],
  );
  const findings = Object.fromEntries(
    criteria("report").map((row) => [
      row.id,
      {
        ...example,
        visualPages: [1],
        anchorReason: "Anchor 3 fits the observed execution on this page.",
        barrier: "none",
      },
    ]),
  );
  const rejected = verifyPrototype(prepared, "report", {
    ...commentary,
    findings,
    inspectedPages: [1],
  });
  assert.ok(rejected.summaryRepair);
  assert.throws(() => prototypeResult("report", rejected), /Targeted repair/);
  const ready = verifyPrototype(
    prepared,
    "report",
    { ...commentary, findings: {}, inspectedPages: [1, 2] },
    rejected,
  );
  assert.equal(ready.repair.length, 0);
  assert.equal(prototypeResult("report", ready).overall, null);
});

test("comparison uses the same document and compatible 0–4 scoring rules", () => {
  assert.equal(labCriteria.length, 65);
  assert.equal(labPrinciples.length, 15);
  const base: LabExperiment = {
    id: "a",
    name: "Reference",
    documentId: "doc-2026",
    documentTitle: "BoxWise",
    documentVersion: "2026",
    createdAt: "2026-12-16T10:00:00Z",
    approvedAt: null,
    kind: "external",
    state: "completed",
    data: {
      scores: {
        basis: { claims: "v1 anchors" },
        criteria: [
          { id: "claims.1.1", framework: "claims", score: 1, maximum: 4 },
          { id: "claims.1.2", framework: "claims", score: 0, maximum: 4 },
          { id: "claims.1.3", framework: "claims", score: null, maximum: 4 },
        ],
      },
    },
  };
  const other = {
    ...base,
    id: "b",
    data: {
      scores: {
        ...base.data.scores,
        criteria: base.data.scores!.criteria!.map((x, i) => ({
          ...x,
          score: [1, 2, 4][i],
        })),
      },
    },
  };
  const result = compareExperiments(base, other);
  assert.deepEqual(
    [result.joint, result.exact, result.withinOne, result.incompatible],
    [2, 1, 1, 0],
  );
  assert.equal(result.differences["claims:claims.1.2"], 2);
  const incompatible = compareExperiments(base, {
    ...other,
    documentId: "doc-2025",
  });
  assert.deepEqual([incompatible.joint, incompatible.incompatible], [0, 2]);
});
test("credits improve monthly cash contribution without increasing underlying margin", () => {
  const a = modelEconomics({
    ...defaultCommercialInputs,
    monthlyVolume: 10,
    vatPercent: 20,
  });
  const b = modelEconomics({
    ...defaultCommercialInputs,
    monthlyVolume: 10,
    vatPercent: 20,
    creditsUsd: 5,
  });
  assert.equal(a.margin, b.margin);
  assert.equal(a.monthlyContribution, b.monthlyContribution);
  assert.ok(Math.abs(b.monthlyWithCredits - a.monthlyContribution - 4) < 1e-9);
  assert.ok(Math.abs(b.aiUsd - 2.85) < 1e-9);
  assert.equal(b.creditCapacity, 1);
  assert.equal(
    modelEconomics({ ...defaultCommercialInputs, priceGbp: 0 }).margin,
    null,
  );
});

test("build metadata resolves active engine settings from the checked-out sources", async () => {
  const { readAssessmentBuildSource } =
    await import("../scripts/assessment-configuration.mjs");
  const manifest = await readAssessmentBuildSource();
  assert.match(manifest.sha, /^[0-9a-f]{64}$/);
  assert.match(manifest.values.endpoint!, /^https:\/\/api\.openai\.com\//);
  assert.ok(manifest.values.paidBatchesWired);
  for (const key of [
    "batch",
    "attempts",
    "maxPerspectives",
    "freeDeadline",
    "paidDeadline",
    "maxDocumentPages",
    "extractedTextLimit",
    "designImageWidth",
    "snapshotTokens",
    "advancedTokens",
    "ultimateTokens",
  ] as const) {
    assert.ok(Number(manifest.values[key]) > 0, key);
  }
  assert.match(
    manifest.sources["src/lib/free-snapshot.ts"],
    /observationEvidenceIds/,
  );
  assert.match(
    manifest.sources["src/lib/bundle-analysis.ts"],
    /inspectedPages/,
  );
});
