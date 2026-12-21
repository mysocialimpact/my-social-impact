import test from "node:test";
import assert from "node:assert/strict";
import { analyse, defaults, type Data, type Item } from "../src/lib/bi/model";
import {
  accessibleImpactReport,
  readyReport,
  reportTypes,
  reportYear,
  reviewReadiness,
  samePublication,
  uniqueReports,
} from "../src/lib/bi/reports";
import { matches, metrics } from "../src/lib/bi/views";

function record(id: string, data: Data, kind = "report"): Item {
  return {
    id,
    kind,
    data: { name: id, ...data },
    revision: 1,
    created: "",
    updated: "",
    evidence: {},
  };
}

const originalUrl = "https://example.org/report.pdf";
const pdf = {
  url: originalUrl,
  originalUrl,
  type: reportTypes[0],
  period: "2022–2024",
  format: "PDF",
  verification: "Verified",
  verified: "2026-12-20",
  accessibility: "Accessible",
};

test("one publication per original, including PDF page links and fingerprinted mirrors", () => {
  const one = record("one", {
    ...pdf,
    fingerprint: "abc",
    reportId: "already-linked",
  });
  const two = record("two", { url: originalUrl + "#page=5" });
  const three = record("three", {
    url: "https://mirror.example/doc",
    fingerprint: "abc",
  });
  const four = record("four", {
    ...pdf,
    url: "https://example.org/2025.pdf",
    originalUrl: "https://example.org/2025.pdf",
    period: "2024/25",
  });
  assert.deepEqual(uniqueReports([]), []);
  assert.deepEqual(
    uniqueReports([one, two, three]).map((r) => r.id),
    ["one"],
  );
  assert.deepEqual(
    uniqueReports([one, two, three, four]).map((r) => r.id),
    ["four", "one"],
  );
  assert.equal(reportYear(four.data), "2025");
  assert.equal(reportYear(one.data), "2024");
});

test("an article and a separately addressable embedded publication coexist", () => {
  const url = "https://example.org/story";
  const article = record("article", {
    ...pdf,
    url,
    originalUrl: url,
    type: reportTypes[4],
    format: "Structured digital or HTML report",
  });
  const gallery = record("gallery", {
    ...pdf,
    url,
    originalUrl: url + "#publication",
    format: "Embedded report images",
  });
  assert.equal(samePublication(article.data, gallery.data), false);
  assert.equal(uniqueReports([article, gallery]).length, 2);
  assert.equal(accessibleImpactReport(gallery.data), true);
  assert.equal(readyReport(gallery.data), false);
  assert.equal(reviewReadiness(gallery.data), "Requires original document");
});

test("trustees, inaccessible sources and existing reviews have distinct readiness", () => {
  assert.equal(readyReport(pdf), true);
  assert.equal(readyReport({ ...pdf, pageCount: "251" }), false);
  assert.equal(
    reviewReadiness({ ...pdf, pageCount: "251" }),
    "Needs smaller review copy",
  );
  assert.equal(
    reviewReadiness({ ...pdf, type: reportTypes[2] }),
    "Statutory review needed",
  );
  assert.equal(readyReport({ ...pdf, type: reportTypes[2] }), false);
  assert.equal(readyReport({ ...pdf, accessibility: "Inaccessible" }), false);
  assert.equal(
    reviewReadiness({ ...pdf, reviewStatus: "Reviewed" }),
    "Already reviewed",
  );
  assert.equal(reviewReadiness({ url: originalUrl }), "Investigate source");
});

test("one count across filtering and metrics, and no report points added to Relationship Capital", () => {
  const org = record("org", {}, "organisation");
  const now = new Date("2026-12-21").getTime();
  const unverified = analyse(
    org,
    [record("hint", { url: originalUrl })],
    defaults,
    now,
  );
  const verified = analyse(
    org,
    [record("original", pdf), record("page", { url: originalUrl + "#page=3" })],
    defaults,
    now,
  );
  assert.equal(unverified.capitalScore, verified.capitalScore);
  assert.ok(verified.commercial > unverified.commercial);
  assert.equal(verified.reports.length, 1);
  assert.ok(
    matches(verified, {
      latestReportingYear: "2024",
      reportReadiness: "Ready for review",
    }),
  );
  assert.ok(matches(unverified, { reportVerification: "Unverified" }));
  assert.equal(metrics([verified])["Unique impact reports"], 1);
});
