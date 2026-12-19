import { calculateFrameworkScores, type Criterion } from "./assessment";
import type { PaidReport } from "./paid-assessments";
import {
  ARCHIVED_DESIGN_VERSION,
  isVisualFirstReport,
  reportWeightDescription,
} from "./report-methodology";
import { COVERAGE, criteria, type Framework } from "./rubric";

export type PaidPerspectiveScores = {
  overall: number | null;
  coverage: number;
  total: number;
  principles: {
    name: string;
    score: number | null;
    maximum: number;
    coverage: number;
  }[];
  explanation: string;
};

export function paidPerspectiveScores(
  framework: Framework,
  result: PaidReport,
): PaidPerspectiveScores | null {
  // Original purchased follow-ups recorded no scores. Their narrative stays on its original terms.
  if (!result.sections.some((s) => s.criteria !== undefined)) return null;
  const design = framework === "report";
  const version = design
    ? (result.methodologyVersion ?? ARCHIVED_DESIGN_VERSION)
    : "1.0.0";
  const rubric = criteria(framework, version);
  const expected = new Map(rubric.map((c) => [c.id, c.principle]));
  const rows: Pick<Criterion, "id" | "score" | "status">[] = [];
  const seen = new Set<string>();
  const invalid: PaidPerspectiveScores = {
    overall: null,
    coverage: 0,
    total: rubric.length,
    principles: [],
    explanation:
      "The saved criteria are incomplete or inconsistent. A reliable score cannot be calculated.",
  };
  for (const section of result.sections) {
    for (const c of section.criteria ?? []) {
      if (expected.get(c.id) !== section.principle || seen.has(c.id))
        return invalid;
      seen.add(c.id);
      const score = c.score;
      if (
        score !== null &&
        (!Number.isInteger(score) || score < 0 || score > 4)
      )
        return invalid;
      const supported = design
        ? c.visualPages?.some((page) => Number.isInteger(page) && page > 0)
        : c.evidence?.some(
            (e) =>
              Number.isInteger(e.page) &&
              e.page > 0 &&
              e.quote?.trim().length >= 12,
          );
      if (score !== null && !supported) return invalid;
      rows.push({
        id: c.id,
        score,
        status:
          c.status ??
          (score === null
            ? "unassessable"
            : score === 0 && !design
              ? "not_demonstrated"
              : "assessed"),
      });
    }
  }
  if (rows.length !== rubric.length) return invalid;
  const scores = calculateFrameworkScores(rows, framework, undefined, version);
  const minimum = design ? 4 : COVERAGE.minimumPerPrinciple;
  const audit = result.designAudit;
  const audited =
    audit?.editorial.scoreConsistency === "consistent" &&
    audit.requiredPages.length > 0 &&
    (!isVisualFirstReport(version) ||
      (audit.requiredPages.length === audit.totalPages &&
        new Set(audit.requiredPages).size === audit.totalPages &&
        new Set(audit.inspectedPages).size === audit.totalPages)) &&
    audit.requiredPages.every(
      (n) => audit.inspectedPages.includes(n) && n > 0 && n <= audit.totalPages,
    ) &&
    result.sections.every((s) =>
      s.criteria?.every((c) =>
        c.visualPages.every((n) => audit.inspectedPages.includes(n)),
      ),
    );
  return {
    overall: design && !audited ? null : scores.overall,
    coverage: scores.coverage,
    total: rubric.length,
    principles: scores.principles.map((p) => ({
      name: p.name,
      score: p.coverage >= minimum ? p.score : null,
      maximum: p.maximum,
      coverage: p.coverage,
    })),
    explanation:
      design && audited
        ? scores.provisional
          ? "A total requires at least 22 of 25 criteria and four in every pillar."
          : `${reportWeightDescription(version)}. Indicative AI-assisted editorial judgement.`
        : design
          ? isVisualFirstReport(version)
            ? "An overall score requires full visual coverage and a consistent independent editorial audit. Review the saved coverage and audit findings below."
            : "The principle scores describe the inspected PDF pages. An overall design score requires a consistent editorial audit."
          : scores.provisional
            ? "An overall score needs at least 16 of 20 criteria, with at least three in each principle. The available evidence falls below that threshold."
            : "Each of the five principles contributes up to 20 points. The assessment averages its scored criteria on the 0–4 scale and excludes unassessable criteria.",
  };
}
