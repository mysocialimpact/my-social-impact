import { test } from "node:test";
import assert from "node:assert/strict";
import { validatePaidResult } from "../src/lib/paid-quality";
import { criteria, type Framework } from "../src/lib/rubric";
import type { PaidReport } from "../src/lib/paid-assessments";
import { sourcePassages } from "../src/lib/passages";
import type { Page } from "../src/lib/assessment";

const pages: Page[] = [
  { page: 1, readable: false, text: "", extraction: "ocr" },
  {
    page: 2,
    readable: true,
    extraction: "text",
    text: "The report describes attendance at local groups.",
  },
];
function fixture(framework: Framework = "claims"): PaidReport {
  const tests = criteria(framework);
  return {
    headline: "The evaluation needs a clearer comparison.",
    summary: "The report states the scope and frequency of activities.",
    strength: "Delivery is well described.",
    weakness: "There is no comparable baseline.",
    sections: [...new Set(tests.map((t) => t.principle))].map(
      (principle, index) => ({
        principle,
        priority: index + 1,
        inspectedPages: [1, 2],
        recoveredPages: [],
        evidence: [],
        action: "Explain the measurement choices for " + principle + ".",
        uncertainty: "Attendance is the only available measure.",
        finding: "Participation is clearly recorded.",
        criteria: tests
          .filter((t) => t.principle === principle)
          .map((t) => ({
            ...t,
            score: 2,
            status: "assessed" as const,
            visualPages: [2],
            evidence: sourcePassages(pages),
            rationale: "The report records attendance but omits duration.",
          })),
      }),
    ),
  };
}
test("no unverified passage can displace valid references or become a silent null", () => {
  const report = fixture();
  const c = report.sections[0].criteria![0];
  c.evidence.push({ page: 2, quote: "This source does not say this." });
  assert.throws(
    () => validatePaidResult("claims", report, pages, true),
    /QA_CITATION/,
  );
  assert.equal(c.score, 2);
  assert.ok(c.rationale.includes("attendance"));
});
test("absence, missing evidence, non-applicability and failure remain distinct", () => {
  const report = fixture("excellence");
  const c = report.sections[0].criteria![0];
  c.score = 0;
  c.status = "not_demonstrated";
  const check = () =>
    validatePaidResult("excellence", report, pages, true).quality;
  assert.throws(check, /QA_SOURCE/);
  report.sections[0].recoveredPages = [1];
  assert.equal(check().overall, 47.5);
  c.score = null;
  c.status = "unassessable";
  assert.throws(check, /QA_EXCLUSION/);
  c.limitation =
    "The observation period cannot be established from the report.";
  assert.equal(check().coverage, 19);
  c.status = "not_applicable";
  assert.equal(check().overall, 50);
  const second = report.sections[0].criteria![1];
  second.status = "not_applicable";
  second.score = null;
  second.limitation = c.limitation;
  assert.throws(check, /QA_COVERAGE/);
});
test("reject duplicate, missing and generic action plans and incomplete Ultimate challenges", () => {
  const r = fixture();
  const check = () => validatePaidResult("claims", r, pages, true);
  assert.throws(
    () => validatePaidResult("claims", r, pages, false),
    /QA_SECTION/,
  );
  r.sections[0].action = r.sections[1].action;
  assert.throws(check, /QA_ACTION_PLAN/);
  r.sections.pop();
  assert.throws(check, /QA_ACTION_PLAN/);
  const r2 = fixture();
  r2.sections[2].criteria!.pop();
  assert.throws(
    () => validatePaidResult("claims", r2, pages, true),
    /QA_SECTION/,
  );
});
test("design score requires actual coverage and consistency even with 25 supported grades", () => {
  const r = fixture("report");
  const check = () => validatePaidResult("report", r, pages, true);
  assert.throws(check, /QA_VISUAL_COVERAGE/);
  const reader = {
    finding: "The table identifies the reported scale.",
    page: 2,
    access: "easy" as const,
  };
  r.designAudit = {
    totalPages: 2,
    requiredPages: [1, 2],
    inspectedPages: [1, 2],
    observations: [1, 2].map((page) => ({
      page,
      readable: true,
      description: "The headings identify groups of figures.",
    })),
    editorial: {
      scoreConsistency: "review_needed",
      scoreExplanation: "The table is hard to find on the page.",
      verdict: "The headings help readers locate relevant measures.",
      attention: "The dense layouts slow down the reader.",
      readerTest: {
        scale: reader,
        limitations: reader,
        outcomes: reader,
        nextSteps: reader,
      },
    },
  };
  assert.throws(check, /QA_COVERAGE/);
  r.designAudit.editorial.scoreConsistency = "consistent";
  assert.equal(check().quality.overall, 50);
  r.designAudit.observations.pop();
  assert.throws(check, /QA_VISUAL_COVERAGE/);
});
