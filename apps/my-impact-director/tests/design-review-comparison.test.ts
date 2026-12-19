import assert from "node:assert/strict";
import test from "node:test";
import {
  weightedDesignRun,
  weightings,
} from "../src/lib/design-review-comparison";

test("saved Design Review contributions retain exact points for partial coverage", () => {
  const boxWise: (number | null)[][] = [
    [2, 2, 2, 2, 2],
    [2, 3, 2, 2, 2],
    [3, 2, 3, 2, 2],
    [2, 3, 2, null, 2],
    [2, 2, 2, null, 2],
  ];
  const result = weightedDesignRun(boxWise, weightings);
  assert.equal(result?.coverage, 23);
  assert.equal(result?.categories[3]?.normalised, 56.25);
  assert.deepEqual(result?.categories.map((category) => category.points), [
    12.5, 16.5, 15, 5.625, 5,
  ]);
  assert.equal(result?.total, 54.625);

  boxWise[3][0] = null;
  assert.equal(weightedDesignRun(boxWise, weightings)?.total, null);
});
