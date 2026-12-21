import { test } from "node:test";
import assert from "node:assert/strict";
import {
  funderReviewEntry,
  reviewJourneyPath,
} from "../src/lib/funder-journey";
import { safeReturnPath } from "../src/lib/return-path";
test("login returns only to internal product destinations", () => {
  for (const value of [
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "/login",
    "/api/account",
    "/reviews\n//evil.example",
  ])
    assert.equal(safeReturnPath(value), "/reviews");
  assert.equal(
    safeReturnPath("/reviews/aaa?results=1"),
    "/reviews/aaa?results=1",
  );
  for (const destination of [
    "/book?slot=2026-12-02T10%3A00%3A00.000Z&promo=BCORP",
    "/founder/promo-codes",
    "/founder/meetings",
  ])
    assert.equal(safeReturnPath(destination), destination);
  assert.equal(safeReturnPath("/account"), "/account");
  assert.equal(safeReturnPath("/#upload"), "/#upload");
});

test("the funder journey preserves its source through sign-in and framework selection", () => {
  const next = funderReviewEntry + "#upload";
  assert.equal(safeReturnPath(next), "/review?from=funders#upload");
  assert.equal(reviewJourneyPath("doc", true), "/reviews/doc?from=funders");
  assert.equal(
    reviewJourneyPath("claims", true, true),
    "/reviews/claims?results=1&from=funders",
  );
  assert.equal(reviewJourneyPath("doc", false), "/reviews/doc");
  assert.equal(
    reviewJourneyPath("claims", false, true),
    "/reviews/claims?results=1",
  );
});

test("AI readiness sign-in returns to the assessment and preserves the guest result choice", () => {
  const assessment = "/bespoke-solutions/ai-ready";
  assert.equal(safeReturnPath(assessment), assessment);
  const saveGuest = assessment + "?saveGuest=1";
  assert.equal(safeReturnPath(saveGuest), saveGuest);
});

test("sign-in returns to the chosen challenge and preserves the upload anchor", () => {
  for (const region of ["british", "african"]) {
    const path = "/great-" + region + "-impact-challenge";
    assert.equal(safeReturnPath(path + "#upload"), path + "#upload");
    assert.equal(safeReturnPath(path + "/other"), "/reviews");
    assert.equal(safeReturnPath(path + ".example"), "/reviews");
  }
});
