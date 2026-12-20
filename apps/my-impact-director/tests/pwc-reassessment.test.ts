import { test } from "node:test";
import assert from "node:assert/strict";
import { resolveFindings } from "../src/lib/pwc-reassessment";
import {
  scoreFramework,
  type Criterion,
  type Page,
} from "../src/lib/assessment";
import { criteria } from "../src/lib/rubric";

const quote = "We gathered baseline and follow-up survey responses.";
const pages: Page[] = [
  { page: 1, text: quote, readable: true, extraction: "text" },
];
const findings: Criterion[] = criteria("excellence").map(({ id }) => ({
  id,
  status: "assessed",
  score: 3,
  evidence: [{ page: 1, quote }],
  explanation: "Explains when data is collected.",
  limitations: [],
  claimIds: [],
  confidence: "low",
  improvement: "Include the response rate.",
}));
test("a recovery fills missing evidence without replacing supported judgements", () => {
  const original: Criterion[] = findings.map((f, i) =>
    i < 2
      ? {
          ...f,
          status: "unassessable",
          score: null,
          evidence: [],
          limitations: ["Missing reference"],
        }
      : { ...f, score: 2 },
  );
  assert.ok(scoreFramework(original, "excellence").provisional);
  const recovered = resolveFindings(pages, original, [...findings].reverse());
  assert.equal(recovered[0].score, 3);
  assert.deepEqual(recovered.slice(2), original.slice(2));
  assert.equal(scoreFramework(recovered, "excellence").overall, 52.5);
  assert.ok(
    scoreFramework(resolveFindings(pages, original, original), "excellence")
      .provisional,
  );
});
test("missing or unverified evidence cannot become a score", () => {
  assert.throws(
    () => resolveFindings(pages, [], findings.slice(1)),
    /Missing or duplicated/,
  );
  assert.throws(
    () =>
      resolveFindings(
        [{ ...pages[0], text: "Unrelated source content." }],
        [],
        findings,
      ),
    /Unverified quotation/,
  );
});
