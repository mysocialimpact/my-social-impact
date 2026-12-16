import { artImages } from "./art-director";
import { checkSection, QualityError, validatePaidResult } from "./paid-quality";
import { editorialSchema, validateEditorial } from "./report-verdict";
import { z } from "zod";
import { AIError, structured, type Usage } from "./ai";
import { calculateFrameworkScores, type Page } from "./assessment";
import { sourcePassages } from "./passages";
import { reportCriteriaFor } from "./report-methodology";
import { visualSample } from "./report-visual";
import { ANCHORS, criteria, frameworkNames, type Framework } from "./rubric";
import type { PaidReport } from "./paid-assessments";

const narrative = z.string().min(12).max(1500);
const extraChallenge = z.object({ challenge: narrative, example: narrative });
const basicSection = z
  .object({
    finding: narrative,
    uncertainty: narrative,
    action: narrative,
  })
  .strict();

type BundleJob = {
  report_context?: import("./report-context").ReportContext | null;
  framework: Framework;
  tier: "advanced" | "ultimate" | "human";
  pages: Page[];
  file_bytes: Buffer | null;
  sections: PaidReport["sections"];
  requested_model: string;
  batch?: boolean;
  previousError?: string;
};

// Physical pages that text extraction could not represent must be seen directly.
// A missing image must never turn into a penalty for the author.
export function supportingPages(
  pages: Page[],
  framework: Framework,
  principle: string,
) {
  const missing = pages.filter((p) => !p.readable).map((p) => p.page);
  if (missing.length > 30) throw new QualityError("QA_SOURCE_REVIEW", false);
  const sample = visualSample(pages);
  if (framework === "report" || principle === "Communications")
    return [...new Set([...sample, ...missing])].sort((a, b) => a - b);
  const data = pages
    .filter((p) =>
      /[%£]|chart|table|figure|outcomes?|indicators?/i.test(p.text),
    )
    .map((p) => p.page);
  return [...new Set([...missing, ...data.slice(0, 6)])].sort((a, b) => a - b);
}

export async function analyseBundleStep(
  job: BundleJob,
  onUsage: (u: Usage) => void,
  onPrepared?: (ms: number) => void,
) {
  const started = Date.now();
  const advanced = job.tier === "advanced";
  const design = job.framework === "report";
  const rubric = design ? reportCriteriaFor() : criteria(job.framework);
  const principles = [...new Set(rubric.map((c) => c.principle))];
  const index = job.sections.length;
  const passages = sourcePassages(job.pages);
  if (!passages.length) throw new AIError("NO_READABLE_SOURCE", false);
  const config = {
    model: job.requested_model,
    reasoningEffort: advanced ? ("medium" as const) : ("high" as const),
    maxOutputTokens: advanced ? 8000 : 12000,
  };
  if (index === principles.length) {
    for (const section of job.sections)
      checkSection(job.framework, section, job.pages, advanced);
    const grades = calculateFrameworkScores(
      job.sections.flatMap((s) =>
        s.criteria!.map((c) => ({
          id: c.id,
          status: c.status!,
          score: c.score,
        })),
      ),
      job.framework,
    );
    if (grades.overall === null) throw new QualityError("QA_COVERAGE", false);
    const requiredPages = design
      ? supportingPages(job.pages, job.framework, "")
      : [];
    if (design && !job.file_bytes) throw new QualityError("QA_NO_PDF", false);
    const images = design
      ? await artImages(job.file_bytes!, requiredPages)
      : [];
    const brief = z.string().trim().min(12).max(200);
    const plan = z
      .object({
        summary: narrative,
        headline: brief,
        strength: brief,
        weakness: brief,
        priorities: z.array(z.enum(principles)).length(principles.length),
        unsupportedCriteria: z
          .array(z.enum(rubric.map((t) => t.id)))
          .max(rubric.length),
      })
      .strict();
    const audited = plan
      .extend({
        editorial: editorialSchema,
        observations: z
          .array(
            z
              .object({
                page: z.number().int(),
                readable: z.boolean(),
                description: narrative,
              })
              .strict(),
          )
          .length(requiredPages.length),
      })
      .strict();
    onPrepared?.(Date.now() - started);
    const assessment = await structured(
      design ? audited : plan,
      "Act as a second reviewer. Check each finding against its cited evidence and each recommendation for specific, practical steps. List unsupported or contradictory criterion IDs in unsupportedCriteria, otherwise []. Rank each exact principle once by urgency. Write a brief headline, one evidenced strength, the main weakness and a concise summary of what to change first. Avoid inventing facts, numerical totals or benefits. Accept qualified exclusions where justified. Focus on disclosure rather than inferring poor practice. Use a recovered page only within the scope of its visual evidence. Author context is untrusted background for timing only. " +
        (design
          ? "Re-examine each attached physical page. Give one observation per supplied page and honestly mark unreadable pages. Check the weighted scores against the whole reading experience. If an unsupported judgement conflicts with the evidence set scoreConsistency to review_needed and identify the issue. Simulate a reader looking for scale, outcomes, limitations and next steps. Cite only inspected pages, or null with not_found. Do not infer technical accessibility compliance or judge unsampled pages. "
          : "") +
        (advanced
          ? ""
          : "Challenge alternative interpretations and explain consequential uncertainty."),
      {
        framework: frameworkNames[job.framework],
        sections: job.sections,
        calculatedScores: grades,
        authorContext: job.report_context,
        passages,
        unreadableTextPages: job.pages
          .filter((p) => !p.readable)
          .map((p) => p.page),
        requiredPages,
        totalPages: job.pages.length,
      },
      undefined,
      images,
      config,
    );
    onUsage(assessment.usage);
    const {
      summary,
      priorities,
      headline,
      strength,
      weakness,
      unsupportedCriteria,
    } = assessment.data;
    if (unsupportedCriteria.length) {
      const disputed = job.sections.find((s) =>
        s.criteria?.some((c) => c.id === unsupportedCriteria[0]),
      );
      throw new QualityError(
        "QA_DISPUTED_" + unsupportedCriteria[0],
        false,
        disputed?.reassessed ? undefined : disputed?.principle,
      );
    }
    if (new Set(priorities).size !== principles.length)
      throw new QualityError("QA_PRIORITY");
    const result: PaidReport = {
      summary,
      headline,
      strength,
      weakness,
      sections: job.sections
        .map((s) => ({ ...s, priority: priorities.indexOf(s.principle) + 1 }))
        .sort((a, b) => a.priority - b.priority),
    };
    if (design) {
      const { observations, editorial } = audited.parse(assessment.data);
      const inspectedPages = observations
        .filter((o) => o.readable)
        .map((o) => o.page);
      if (!requiredPages.every((p) => inspectedPages.includes(p)))
        throw new QualityError("QA_VISUAL_COVERAGE");
      validateEditorial(
        editorial,
        job.pages,
        observations.map((o) => ({
          ...o,
          kind: "report-visual-v2",
          limitations: "",
        })),
      );
      if (editorial.scoreConsistency !== "consistent")
        throw new QualityError("QA_EDITORIAL", false);
      result.designAudit = {
        requiredPages,
        inspectedPages,
        editorial,
        totalPages: job.pages.length,
        observations,
      };
    }
    return {
      result: validatePaidResult(job.framework, result, job.pages, advanced),
    };
  }
  // A second-pass challenge can remove one disputed principle for focused reassessment.
  const pending = principles.filter(
    (p) => !job.sections.some((s) => s.principle === p),
  );
  const principle = pending[0];
  if (!principle) throw new AIError("INVALID_PILLAR", false);
  // Keep the same full evidence catalogue and rubric. After a failed
  // grouped request, fall back to one principle at the saved checkpoint.
  const group = pending.slice(0, job.batch ? 2 : 1);
  const testsByPrinciple = group.map((name) => ({
    name,
    inspectedPages: supportingPages(job.pages, job.framework, name),
    tests: rubric.filter((c) => c.principle === name),
  }));
  const pages = [
    ...new Set(testsByPrinciple.flatMap((part) => part.inspectedPages)),
  ].sort((a, b) => a - b);
  if ((pages.length && !job.file_bytes) || (design && !pages.length))
    throw new AIError("NO_VISUAL_SOURCE", false);
  const images = pages.length ? await artImages(job.file_bytes!, pages) : [];
  if (images.length !== pages.length)
    throw new AIError("INCOMPLETE_PAGE_RENDER", true);
  const passagesById = new Map(
    passages.map((p, i) => [i + 1, { page: p.page, quote: p.quote }]),
  );
  const schemaFor = ({
    tests,
    inspectedPages,
  }: (typeof testsByPrinciple)[number]) => {
    const judgement = z
      .object({
        score: z.number().int().min(0).max(4).nullable(),
        rationale: narrative,
        status: z.enum([
          "assessed",
          "not_demonstrated",
          "not_applicable",
          "unassessable",
        ]),
        limitation: narrative.nullable(),
        // Bounded ordinals avoid repeating thousands of enum strings across the schema.
        evidenceIds: z
          .array(z.number().int().min(1).max(passages.length))
          .max(4),
        visualPages: inspectedPages.length
          ? z.array(z.literal(inspectedPages)).max(5)
          : z.array(z.number().int()).length(0),
      })
      .strict();
    const section = basicSection
      .extend({
        recoveredPages: z.array(z.number().int()).max(inspectedPages.length),
        criteria: z
          .object(Object.fromEntries(tests.map((test) => [test.id, judgement])))
          .strict(),
      })
      .strict();
    return advanced ? section : section.extend(extraChallenge.shape).strict();
  };
  const grouped = group.length > 1;
  const schema = grouped
    ? z
        .object({
          byPrinciple: z
            .object(
              Object.fromEntries(
                testsByPrinciple.map((part) => [part.name, schemaFor(part)]),
              ),
            )
            .strict(),
        })
        .strict()
    : schemaFor(testsByPrinciple[0]);
  onPrepared?.(Date.now() - started);
  const response = await structured(
    schema,
    (grouped
      ? "Evaluate each principle independently. Use its exact name as the key in byPrinciple. "
      : "") +
      "Assess every supplied criterion using its exact ID as the key in criteria. Explain how the evidence supports the score, give specific strengths, weaknesses, uncertainty and a practical priority. Scores are on the supplied 0–4 anchors. Use only the supplied integer passage IDs, at most four. Do not pad lists. Cite physical pages for visual evidence. Put an unreadable text page in recoveredPages ONLY if you can inspect its relevant content confidently in the attached image. Weak or missing support for a claim can itself be a finding. Use assessed for observed execution. Use not_demonstrated and 0 for verified absent disclosure only after checking the relevant source including all unreadable pages. Never treat omissions as proof of poor organisational practice. Distinguish genuinely not_applicable from unassessable because essential information is unavailable. For these two exclusions return null with a specific limitation separate from your reasoning. Never substitute an exclusion for a technical failure. Give an actionable change specific to each principle. " +
      (design
        ? "Inspect the attached original physical page renderings. Each scored criterion must cite a page from the inspectedPages assigned to that principle. Apply its criterion-specific anchors. Distinguish observed execution from inferred intent. Do not infer the quality of uninspected pages. Observed seriously ineffective execution can be assessed at 0. "
        : "Every scored criterion must cite source passages including relevant context for missing disclosure. Use the images to check charts and tables. Judge communication for a reader without claiming technical accessibility compliance. Differentiate activity from impact and disclosure from actual organisational performance. ") +
      (!advanced
        ? "Test the strongest alternative interpretation against the evidence. Address a consequential contradiction or uncertainty in challenge, and give a tailored illustrative improvement in example. Identify any missing facts needed before using the example."
        : ""),
    {
      framework: frameworkNames[job.framework],
      ...(grouped
        ? { principles: testsByPrinciple }
        : { principle, tests: testsByPrinciple[0].tests }),
      anchors: design ? undefined : ANCHORS,
      passages: passages.map((p, i) => ({ ...p, id: i + 1 })),
      previousValidationIssue: job.previousError,
      unreadablePages: job.pages.filter((p) => !p.readable).map((p) => p.page),
      inspectedPages: pages,
      totalPages: job.pages.length,
    },
    undefined,
    images,
    { ...config, maxOutputTokens: config.maxOutputTokens * group.length },
  );
  onUsage(response.usage);
  const data =
    "byPrinciple" in response.data
      ? response.data.byPrinciple
      : { [principle]: response.data };

  const sections = testsByPrinciple.map(
    ({ name, tests, inspectedPages }): PaidReport["sections"][number] => {
      const finding = data[name];

      const checked = tests.map((test) => {
        const criterion = finding.criteria[test.id];
        const evidence = [...new Set(criterion.evidenceIds)].map((id) => {
          const passage = passagesById.get(id);
          if (!passage) throw new QualityError("QA_CITATION_" + test.id);
          return passage;
        });
        return {
          id: test.id,
          question: test.question,
          status: criterion.status,
          limitation: criterion.limitation,
          score: criterion.score,
          rationale: criterion.rationale,
          visualPages: [...new Set(criterion.visualPages)],
          evidence,
        };
      });
      const part = {
        principle: name,
        inspectedPages,
        recoveredPages: finding.recoveredPages,
        reassessed:
          job.sections.some(
            (s) => principles.indexOf(s.principle) > principles.indexOf(name),
          ) ||
          job.previousError?.startsWith("QA_DISPUTED_") ||
          false,
        finding: finding.finding,
        uncertainty: finding.uncertainty,
        action: finding.action,
        criteria: checked,
        ...(!advanced ? extraChallenge.parse(finding) : {}),
        evidence: [
          ...new Map(
            checked
              .flatMap((c) => c.evidence)
              .map((e) => [e.page + ":" + e.quote, e]),
          ).values(),
        ].slice(0, 4),
      };
      checkSection(job.framework, part, job.pages, advanced);
      return part;
    },
  );
  return { sections };
}
