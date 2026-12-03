import { z } from "zod";
import { AIError, structured } from "./ai";
import { scoreFramework, validateFindings, type Page } from "./assessment";
import { sourcePassages } from "./passages";
import type { ReviewResult } from "./pipeline";
import { ANCHORS, criteria, LIMITATION } from "./rubric";
import type { FreePerspective } from "./snapshot-choice";

export const snapshotSchema = z
  .object({
    organisation: z.string().min(1).max(160),
    reportTitle: z.string().min(1).max(200).nullable(),
    reportingPeriod: z.string().max(100).nullable(),
    observation: z.string().min(12).max(650),
    criteria: z
      .array(
        z
          .object({
            id: z.string(),
            status: z.enum([
              "assessed",
              "not_demonstrated",
              "not_applicable",
              "unassessable",
            ]),
            score: z.number().int().min(0).max(4).nullable(),
            reason: z.string().min(1).max(300),
            evidenceIds: z.array(z.string()).max(2),
          })
          .strict(),
      )
      .length(20),
  })
  .strict();

export function snapshotResult(
  response: z.infer<typeof snapshotSchema>,
  pages: Page[],
  framework: FreePerspective,
  version: string,
  title: string,
): ReviewResult {
  const passages = new Map(sourcePassages(pages).map((p) => [p.id, p]));
  const criteriaForScoring = response.criteria.map((item) => ({
    id: item.id,
    status: item.status,
    score: item.score,
    explanation: item.reason,
    evidence: item.evidenceIds.map((id) => {
      const source = passages.get(id);
      if (!source) throw new Error("Unverified quotation reference.");
      return { page: source.page, quote: source.quote };
    }),
    limitations: ["unassessable", "not_applicable"].includes(item.status)
      ? [item.reason]
      : [],
    // These fields are used only by detailed assessments. The snapshot never publishes a criterion record.
    claimIds: [],
    improvement: "Outside the scope of a snapshot.",
    confidence: "low",
  }));
  const validated = validateFindings(
    criteriaForScoring,
    framework,
    pages,
    [],
    undefined,
    version,
  );
  const score = scoreFramework(validated, framework, undefined, version);
  for (const principle of score.principles) {
    delete principle.summary;
    principle.tests = [];
  }
  const missing = pages.filter((p) => !p.readable).map((p) => p.page);
  const limitations = [
    LIMITATION,
    "This snapshot assesses the readable text of the report. Charts, imagery and visual design are outside its scope.",
  ];
  if (missing.length)
    limitations.push(
      `Text could not be reliably read on PDF pages ${missing.join(", ")}. Affected criteria are excluded where the evidence is insufficient.`,
    );
  return {
    version,
    assessedAt: new Date().toISOString(),
    framework,
    context: {
      organisation: response.organisation,
      title: response.reportTitle ?? title,
      reportingPeriod: response.reportingPeriod,
      activities: [],
      outcomes: [],
      beneficiaries: [],
      context: response.observation,
      limitations,
    },
    scores: { [framework]: score },
    actions: {
      summary: response.observation,
      actions: [],
      strengths: [],
      opportunities: [],
    },
    claims: [],
    limitations,
  };
}

// Bound the additional cost on scanned documents. Report undisclosed pages as unreadable.
export function snapshotOcrPages(pages: Page[]) {
  const unreadable = pages.filter((page) => !page.readable);
  if (unreadable.length <= 5) return unreadable;
  return Array.from(
    { length: 5 },
    (_, i) => unreadable[Math.round((i * (unreadable.length - 1)) / 4)],
  );
}

export async function assessSnapshot(
  pages: Page[],
  framework: FreePerspective,
  version: string,
  title: string,
  model: string,
) {
  const passages = sourcePassages(pages);
  if (!passages.length) throw new AIError("SNAPSHOT_TEXT_UNREADABLE", false);
  const response = await structured(
    snapshotSchema,
    "Produce one concise, evidence-grounded snapshot of the selected perspective. Assess each listed criterion exactly once against the supplied anchors. For assessed scores 1–4 cite at least one supplied passage ID. Use not_demonstrated and zero only for genuinely absent evidence in a fully readable source. Use null and explain exclusions for not_applicable or unassessable. If any page is unreadable do not assign not_demonstrated. Do not infer visual design or chart contents from missing text. Give one short overarching observation about this report, grounded in what you found. Identify the organisation/title/period only from the document: use Unknown for unknown organisation and null for unknown title or period. No detailed analysis, action plan, strengths list, or results from other perspectives.",
    {
      framework,
      criteria: criteria(framework, version),
      anchors: ANCHORS,
      passages,
      unreadablePages: pages.filter((p) => !p.readable).map((p) => p.page),
    },
    undefined,
    [],
    { model, reasoningEffort: "low", maxOutputTokens: 5500 },
  );
  try {
    return {
      data: snapshotResult(response.data, pages, framework, version, title),
      usage: response.usage,
    };
  } catch (error) {
    throw new AIError(
      "SNAPSHOT_VALIDATION_FAILED",
      true,
      error instanceof Error ? error.message : undefined,
      undefined,
      response.usage,
    );
  }
}
