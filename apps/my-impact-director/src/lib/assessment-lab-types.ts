import { z } from "zod";
import { criteria, FRAMEWORKS } from "./rubric";

export const labPath = "/founder/assessment-lab";
export const labApi = "/api/founder/assessment-lab";
export const frameworkLabels = {
  claims: "Claims Code",
  excellence: "Excellence",
  report: "Design Review",
};
export const experimentStates = [
  "proposed",
  "approved",
  "completed",
  "failed",
  "rejected",
  "adopted",
] as const;
export const qualityDimensions = {
  accuracy: "Accuracy",
  depth: "Depth of insight",
  evidence: "Evidence quality",
  integrity: "Methodological integrity",
  visual: "Visual understanding",
  recommendations: "Practicality of recommendations",
  usefulness: "Customer usefulness",
  repeatability: "Consistency and repeatability",
} as const;
export type QualityKey = keyof typeof qualityDimensions;
const short = z.string().trim().min(1).max(180);
const note = z.string().trim().max(16000);
const nonnegative = z.number().min(0).max(1_000_000_000);
const integer = nonnegative.int();
const percent = z.number().min(0).max(100);
const framework = z.enum(["claims", "excellence", "report"]);
const page = z.number().int().min(1).max(10000);
const evidence = z.object({ page, quote: note.optional() }).strict();
const scoreRow = z
  .object({
    id: short,
    label: short.optional(),
    framework,
    score: nonnegative.nullable(),
    maximum: z.number().positive().max(100),
    rationale: note.optional(),
    evidence: z.array(evidence).max(30).optional(),
    visualPages: z.array(page).max(30).optional(),
  })
  .strict()
  .refine((v) => v.score === null || v.score <= v.maximum);
const scores = z
  .object({
    overall: z.partialRecord(framework, percent.nullable()).optional(),
    principles: z.array(scoreRow).max(100).optional(),
    criteria: z.array(scoreRow).max(250).optional(),
    basis: z.partialRecord(framework, short).optional(),
    reportedCoverage: short.optional(),
    scoredCriteria: integer.nullable().optional(),
    inspectedPages: integer.nullable().optional(),
    totalCriteria: integer.nullable().optional(),
  })
  .strict()
  .superRefine((scores, ctx) => {
    for (const key of ["principles", "criteria"] as const) {
      const keys = (scores[key] ?? []).map(
        (row) => row.framework + ":" + row.id,
      );
      if (keys.length !== new Set(keys).size)
        ctx.addIssue({
          code: "custom",
          path: [key],
          message: "Score identifiers must be unique within each methodology.",
        });
    }
    if (
      scores.scoredCriteria != null &&
      scores.totalCriteria != null &&
      scores.scoredCriteria > scores.totalCriteria
    )
      ctx.addIssue({
        code: "custom",
        path: ["scoredCriteria"],
        message: "Coverage exceeds the number of criteria.",
      });
  });
export const experimentDataSchema = z
  .object({
    provider: short.optional(),
    model: short.optional(),
    reasoning: short.optional(),
    hypothesis: note.optional(),
    architecture: note.optional(),
    promptVersion: short.optional(),
    rubricVersion: short.optional(),
    conductedAt: z.iso.datetime({ offset: true }).optional(),
    calls: integer.nullable().optional(),
    expectedCalls: integer.nullable().optional(),
    retries: integer.nullable().optional(),
    inputTokens: integer.nullable().optional(),
    outputTokens: integer.nullable().optional(),
    reasoningTokens: integer.nullable().optional(),
    cachedTokens: integer.nullable().optional(),
    elapsedSeconds: nonnegative.nullable().optional(),
    approximateTime: z.boolean().optional(),
    estimatedSeconds: nonnegative.nullable().optional(),
    estimatedUsd: nonnegative.nullable().optional(),
    actualUsd: nonnegative.nullable().optional(),
    manual: z.boolean().nullable().optional(),
    failures: z.array(note).max(100).optional(),
    findings: note.optional(),
    recommendations: note.optional(),
    conclusions: note.optional(),
    limitations: note.optional(),
    provenance: note.optional(),
    acceptance: note.optional(),
    evidencePreparation: note.optional(),
    verification: note.optional(),
    reference: z.boolean().optional(),
    reportedAgreement: z
      .object({
        joint: integer,
        exact: integer,
        withinOne: integer,
        comparison: short,
      })
      .refine((v) => v.exact <= v.withinOne && v.withinOne <= v.joint)
      .optional(),
    scores: scores.optional(),
  })
  .strict();
export const importExperimentSchema = z
  .object({
    documentId: z.uuid(),
    name: short,
    state: z.enum(experimentStates),
    kind: z.enum(["external", "historical", "prototype", "human"]),
    configurationId: short.optional(),
    data: experimentDataSchema,
  })
  .strict();
export type LabExperimentData = z.infer<typeof experimentDataSchema>;
export type ScoreRow = z.infer<typeof scoreRow>;
export type LabExperiment = z.infer<typeof importExperimentSchema> & {
  id: string;
  documentTitle: string;
  documentVersion: string;
  createdAt: string;
  approvedAt: string | null;
  recommendationQuality?: number | null;
};
export type LabDocument = {
  id: string;
  title: string;
  version: string;
  organisation: string;
  pages: number | null;
  description: string;
  createdAt: string;
  source: string | null;
};
export type LabAsset = {
  id: string;
  name: string;
  kind: string;
  size: number | null;
  available: boolean;
  experimentId: string | null;
};

export const journalKinds = [
  "Finding",
  "Decision",
  "Failure",
  "Question",
  "Next experiment",
] as const;
export const journalEntrySchema = z
  .object({
    title: short,
    kind: z.enum(journalKinds),
    body: note.min(1),
    evidence: note.optional(),
    documentId: z.uuid().optional(),
    experimentId: z.uuid().optional(),
    configurationId: short.optional(),
  })
  .strict();
export type LabJournal = z.infer<typeof journalEntrySchema> & {
  id: string;
  createdAt: string;
};
export const evaluationSchema = z
  .object({
    experimentId: z.uuid(),
    reviewer: short,
    role: z.enum(["Founder", "Specialist"]),
    scores: z.partialRecord(
      z.enum(Object.keys(qualityDimensions) as [QualityKey, ...QualityKey[]]),
      z.number().int().min(1).max(5),
    ),
    notes: note.optional(),
    goodFinding: note.optional(),
    poorFinding: note.optional(),
  })
  .strict()
  .refine(
    (v) =>
      Object.keys(v.scores).length || v.notes || v.goodFinding || v.poorFinding,
  );
export type LabEvaluation = z.infer<typeof evaluationSchema> & {
  createdAt: string;
};

export const commercialInputsSchema = z
  .object({
    priceGbp: nonnegative,
    inputPriceUsd: nonnegative,
    outputPriceUsd: nonnegative,
    inputTokens: integer,
    outputTokens: integer,
    cachedPercent: percent,
    cacheDiscountPercent: percent,
    calls: integer,
    retries: integer,
    monthlyVolume: integer,
    creditsUsd: nonnegative,
    gbpPerUsd: z.number().positive().max(100),
    processorPercent: percent,
    processorFixedGbp: nonnegative,
    vatPercent: percent,
    infrastructureGbp: nonnegative,
    supportGbp: nonnegative,
  })
  .strict();
export type CommercialInputs = z.infer<typeof commercialInputsSchema>;
export const defaultCommercialInputs: CommercialInputs = {
  priceGbp: 29,
  inputPriceUsd: 10,
  outputPriceUsd: 50,
  inputTokens: 35_000,
  outputTokens: 12_000,
  cachedPercent: 0,
  cacheDiscountPercent: 0,
  calls: 3,
  retries: 0,
  monthlyVolume: 100,
  creditsUsd: 0,
  gbpPerUsd: 0.8,
  processorPercent: 1.5,
  processorFixedGbp: 0.2,
  vatPercent: 0,
  infrastructureGbp: 0,
  supportGbp: 0,
};
export function modelEconomics(i: CommercialInputs) {
  const input =
    (i.inputTokens *
      i.inputPriceUsd *
      (1 - (i.cachedPercent * i.cacheDiscountPercent) / 10000)) /
    1_000_000;
  const output = (i.outputTokens * i.outputPriceUsd) / 1_000_000;
  const aiUsd = (input + output) * (i.calls + i.retries);
  const ai = aiUsd * i.gbpPerUsd;
  const revenue = i.priceGbp / (1 + i.vatPercent / 100);
  const fees = (i.processorPercent * i.priceGbp) / 100 + i.processorFixedGbp;
  const variable = fees + i.infrastructureGbp + i.supportGbp;
  const cost = ai + variable;
  const contribution = revenue - cost;
  const netPriceFactor =
    1 / (1 + i.vatPercent / 100) - i.processorPercent / 100;
  const creditApplied =
    Math.min(i.creditsUsd, aiUsd * i.monthlyVolume) * i.gbpPerUsd;
  return {
    aiUsd,
    ai,
    fees,
    revenue,
    cost,
    contribution,
    margin: revenue === 0 ? null : (100 * contribution) / revenue,
    monthlyRevenue: revenue * i.monthlyVolume,
    monthlyContribution: contribution * i.monthlyVolume,
    monthlyWithCredits: contribution * i.monthlyVolume + creditApplied,
    creditApplied,
    creditCapacity: aiUsd > 0 ? Math.floor(i.creditsUsd / aiUsd) : null,
    breakEven:
      netPriceFactor > 0
        ? (ai + i.processorFixedGbp + i.infrastructureGbp + i.supportGbp) /
          netPriceFactor
        : null,
  };
}

const liveRubric = FRAMEWORKS.flatMap((framework) =>
  criteria(framework).map((row) => ({ ...row, framework })),
);
export const labCriteria = liveRubric.map(({ id, question, framework }) => ({
  id,
  label: question,
  framework,
}));
export const labPrinciples = [
  ...new Map(
    liveRubric.map(({ id, principle, framework }) => {
      const key = id.substring(0, id.lastIndexOf("."));
      return [key, { id: key, label: principle, framework }];
    }),
  ).values(),
];

export function compareExperiments(a: LabExperiment, b: LabExperiment) {
  const left = a.data.scores?.criteria ?? [],
    right = b.data.scores?.criteria ?? [];
  const byId = new Map(right.map((row) => [row.framework + ":" + row.id, row]));
  const differences: Record<string, number> = {};
  let exact = 0,
    withinOne = 0,
    joint = 0,
    incompatible = 0;
  for (const row of left) {
    const key = row.framework + ":" + row.id;
    const other = byId.get(key);
    if (!other || row.score === null || other.score === null) continue;
    const basis = a.data.scores?.basis?.[row.framework];
    if (
      a.documentId !== b.documentId ||
      !basis ||
      basis !== b.data.scores?.basis?.[row.framework] ||
      row.maximum !== other.maximum ||
      row.maximum !== 4
    ) {
      incompatible++;
      continue;
    }
    const delta = other.score - row.score;
    differences[key] = delta;
    joint++;
    if (delta === 0) exact++;
    if (Math.abs(delta) <= 1) withinOne++;
  }
  return { joint, exact, withinOne, incompatible, differences };
}
