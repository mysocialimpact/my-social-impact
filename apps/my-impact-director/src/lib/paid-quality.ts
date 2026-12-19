import { isVisualFirstReport } from "./report-methodology";
import { visualSample } from "./report-visual";
import { paidQualityVersion } from "./paid-release";
import type { PaidReport } from "./paid-assessments";
import { paidPerspectiveScores } from "./paid-perspective-scores";
import { criteria, type Framework } from "./rubric";
import { sourcePassages } from "./passages";
import type { Page } from "./assessment";

export type PaidSection = PaidReport["sections"][number];
export type PaidCriterion = NonNullable<PaidSection["criteria"]>[number];
export class QualityError extends Error {
  constructor(
    public code: string,
    public retryable = true,
  ) {
    super(code);
  }
}

export function checkSection(
  framework: Framework,
  section: PaidSection,
  pages: Page[],
  advanced: boolean,
) {
  const expected = criteria(framework).filter(
    (t) => t.principle === section.principle,
  );
  const refs = new Set(
    sourcePassages(pages).map((p) => p.page + ":" + p.quote),
  );
  const inspected = new Set(section.inspectedPages);
  if (
    section.recoveredPages?.some(
      (n) =>
        !inspected.has(n) || !pages.some((p) => p.page === n && !p.readable),
    )
  )
    throw new QualityError("QA_SOURCE_RECOVERY");
  const valid = (s?: string | null) => !!s && s.trim().length >= 12;
  if (
    !expected.length ||
    section.criteria?.length !== expected.length ||
    ![section.finding, section.action, section.uncertainty].every(valid) ||
    (!advanced && (!valid(section.challenge) || !valid(section.example)))
  )
    throw new QualityError("QA_SECTION");
  const seen = new Set<string>();
  for (const c of section.criteria) {
    const test = expected.find((t) => t.id === c.id);
    if (
      !test ||
      seen.has(c.id) ||
      c.question !== test.question ||
      !valid(c.rationale) ||
      !c.status
    )
      throw new QualityError("QA_CRITERION");
    seen.add(c.id);
    checkCriterion(framework, c, section, pages, refs);
  }
}

export function checkCriterion(
  framework: Framework,
  c: PaidCriterion,
  section: PaidSection,
  pages: Page[],
  refs: Set<string>,
) {
  const inspected = new Set(section.inspectedPages);
  const valid = (s?: string | null) => !!s && s.trim().length >= 12;
  if (
    !valid(c.rationale) ||
    !c.status ||
    c.evidence.some((e) => !refs.has(e.page + ":" + e.quote)) ||
    c.visualPages.some(
      (n) => !inspected.has(n) || !pages.some((p) => p.page === n),
    )
  )
    throw new QualityError("QA_CITATION_" + c.id);
  const excluded = c.status === "unassessable" || c.status === "not_applicable";
  if (excluded) {
    if (
      c.score !== null ||
      !valid(c.limitation) ||
      c.limitation === c.rationale
    )
      throw new QualityError("QA_EXCLUSION_" + c.id);
    return;
  }
  if (
    c.score === null ||
    !Number.isInteger(c.score) ||
    c.score < 0 ||
    c.score > 4 ||
    (c.status === "not_demonstrated" && c.score !== 0) ||
    (framework !== "report" &&
      c.score === 0 &&
      c.status !== "not_demonstrated") ||
    (framework === "report" ? !c.visualPages.length : !c.evidence.length)
  )
    throw new QualityError("QA_SUPPORT_" + c.id);
  if (
    c.status === "not_demonstrated" &&
    pages.some((p) => !p.readable && !section.recoveredPages?.includes(p.page))
  )
    throw new QualityError("QA_SOURCE_" + c.id);
}
export function validatePaidResult(
  framework: Framework,
  report: PaidReport,
  pages: Page[],
  advanced: boolean,
) {
  const parts = report.sections;
  if (
    parts.length !== 5 ||
    new Set(parts.map((s) => s.principle)).size !== 5 ||
    ![1, 2, 3, 4, 5].every((n) => parts.some((s) => s.priority === n)) ||
    new Set(parts.map((s) => s.action.trim().toLowerCase())).size !== 5 ||
    ![report.headline, report.summary, report.strength, report.weakness].every(
      (s) => s && s.trim().length >= 12,
    )
  )
    throw new QualityError("QA_ACTION_PLAN");
  for (const part of parts) checkSection(framework, part, pages, advanced);
  if (framework === "report") {
    const audit = report.designAudit;
    const visualFirst = isVisualFirstReport(report.methodologyVersion);
    const required = visualFirst
      ? pages.map((p) => p.page)
      : visualSample(pages, "2.1.0");
    if (
      !audit ||
      !required.every((n) => audit.requiredPages.includes(n)) ||
      audit.totalPages !== pages.length ||
      audit.observations.length !== audit.requiredPages.length ||
      !audit.requiredPages.every((n) =>
        audit.observations.some(
          (o) =>
            o.page === n && o.readable && o.description.trim().length >= 12,
        ),
      )
    )
      throw new QualityError("QA_VISUAL_COVERAGE");
  }
  const score = paidPerspectiveScores(framework, report);
  if (
    !score ||
    (score.overall === null && !isVisualFirstReport(report.methodologyVersion))
  )
    throw new QualityError("QA_COVERAGE", false);
  return {
    ...report,
    quality: {
      version: paidQualityVersion,
      overall: score.overall,
      coverage: score.coverage,
    },
  };
}
