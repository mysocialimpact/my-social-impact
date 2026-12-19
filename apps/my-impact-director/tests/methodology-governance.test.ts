import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { recoverableMethodologies } from "../src/lib/methodology-definitions";
import {
  reportCriteriaFor,
  reportWeightsFor,
} from "../src/lib/report-methodology";

test("published methodology snapshots match the operational framework", () => {
  const seed = readFileSync(
    new URL(
      "../migrations/20261222_methodology_release_2_2.sql",
      import.meta.url,
    ),
    "utf8",
  );
  const versions = [
    ...seed.matchAll(/\('([^']+)','([^']+)','(.*?)'::jsonb\)/gs),
  ].map((match) => JSON.parse(match[3].replaceAll("''", "'")));
  assert.deepEqual(versions, recoverableMethodologies);
  assert.deepEqual(reportCriteriaFor("2.1.0"), reportCriteriaFor("2.2.0"));
  assert.deepEqual(reportWeightsFor("2.0.1"), reportWeightsFor("2.1.0"));
});
