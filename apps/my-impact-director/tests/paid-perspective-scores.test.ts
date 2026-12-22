import assert from "node:assert/strict";
import { test } from "node:test";
import type { PaidReport } from "../src/lib/paid-assessments";
import { paidPerspectiveScores } from "../src/lib/paid-perspective-scores";
import { criteria, type Framework } from "../src/lib/rubric";

function report(framework: Framework, grade: number | null = 2): PaidReport {
  const rubric = criteria(framework);
  return {
    summary: "Assessment",
    sections: [...new Set(rubric.map((c) => c.principle))]
      .reverse()
      .map((principle) => ({
        principle,
        finding: "Finding",
        uncertainty: "Uncertainty",
        action: "Action",
        evidence: [],
        criteria: rubric
          .filter((c) => c.principle === principle)
          .map((c) => ({
            ...c,
            score: grade,
            rationale: "Evidence",
            visualPages: [1],
            evidence: [{ page: 1, quote: "The original source wording." }],
          })),
      })),
  };
}
test("paid claims and excellence score all recorded criteria in rubric order, independent of priority order", () => {
  for (const framework of ["claims", "excellence"] as const) {
    const data = report(framework);
    assert.equal(paidPerspectiveScores(framework, data)?.overall, 50);
    for (const c of data.sections[0].criteria!) c.score = 0;
    const s = paidPerspectiveScores(framework, data)!;
    assert.equal(s.coverage, 20);
    assert.equal(s.overall, 40);
    assert.deepEqual(
      s.principles.map((p) => p.score),
      [10, 10, 10, 10, 0],
    );
    data.sections[0].criteria![0].score = null;
    assert.equal(paidPerspectiveScores(framework, data)?.coverage, 19);
    data.sections[0].criteria![1].score = null;
    const insufficient = paidPerspectiveScores(framework, data)!;
    assert.equal(insufficient.overall, null);
    assert.equal(insufficient.principles.at(-1)?.score, null);
  }
});
test("paid design publishes weighted sampled principle scores and withholds the unaudited headline", () => {
  const s = paidPerspectiveScores("report", report("report"))!;
  assert.equal(s.coverage, 25);
  assert.equal(s.overall, null);
  assert.deepEqual(
    s.principles.map((p) => p.score),
    [12.5, 15, 12.5, 5, 5],
  );
  assert.match(s.explanation, /editorial audit/);
});
test("legacy narratives, incomplete, duplicate or unsupported saved scores cannot manufacture a headline", () => {
  const legacy = report("claims");
  for (const s of legacy.sections) delete s.criteria;
  assert.equal(paidPerspectiveScores("claims", legacy), null);
  const data = report("claims");
  data.sections[0].criteria![0].evidence = [];
  assert.equal(paidPerspectiveScores("claims", data)?.overall, null);
  const malformed = report("claims");
  malformed.sections[0].criteria![0] = malformed.sections[0].criteria![1];
  assert.equal(paidPerspectiveScores("claims", malformed)?.overall, null);
  malformed.sections.pop();
  assert.equal(paidPerspectiveScores("claims", malformed)?.overall, null);
});
