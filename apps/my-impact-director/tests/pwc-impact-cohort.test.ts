import { test } from "node:test";
import assert from "node:assert/strict";
import {
  pwcCohort,
  eligibleScore,
  cohortComparison,
  type BenchmarkReview,
} from "../src/lib/pwc-impact-cohort";
const row: BenchmarkReview = {
  document_id: "d",
  document_status: "complete",
  review_id: "r",
  title: "Source",
  reporting_period: "2025",
  source_url: "https://example.com",
  status: "complete",
  score: { overall: 60, provisional: false, coverage: 20, principles: [] },
  version: "2.2-snapshot-v1-excellence",
  configuration: "same-model",
  cost: "0",
};
test("award cohort has exactly one winner and two highly commended per category/year", () => {
  assert.equal(pwcCohort.length, 12);
  assert.equal(new Set(pwcCohort.map((r) => r.key)).size, 12);
  assert.equal(new Set(pwcCohort.map((r) => r.source)).size, 12);
  for (const year of [2025, 2026])
    for (const category of ["Charity", "Social enterprise"]) {
      const group = pwcCohort.filter(
        (r) => r.year === year && r.category === category,
      );
      assert.equal(group.length, 3);
      assert.equal(group.filter((r) => r.winner).length, 1);
    }
  assert.equal(
    pwcCohort.find((r) => r.key === "royal-society")?.edition,
    "confirmed",
  );
});
test("scores only when complete and non-provisional; preserve zero", () => {
  assert.equal(eligibleScore(row), 60);
  assert.equal(
    eligibleScore({ ...row, score: { ...row.score!, overall: 0 } }),
    0,
  );
  assert.equal(eligibleScore({ ...row, status: "queued" }), null);
  assert.equal(
    eligibleScore({ ...row, score: { ...row.score!, provisional: true } }),
    null,
  );
  assert.equal(eligibleScore(undefined), null);
});
test("cohort mean only when all six scores have matching recorded methodology and configuration", () => {
  assert.equal(cohortComparison(Array(6).fill(row))?.mean, 60);
  assert.equal(cohortComparison(Array(5).fill(row)), null);
  assert.equal(
    cohortComparison([
      ...Array(5).fill(row),
      { ...row, configuration: "other" },
    ]),
    null,
  );
  assert.equal(
    cohortComparison([...Array(5).fill(row), { ...row, version: "other" }]),
    null,
  );
  assert.equal(
    cohortComparison([...Array(5).fill(row), { ...row, configuration: null }]),
    null,
  );
});
