"use client";

import { useState } from "react";
import styles from "@/app/impact-frameworks.module.css";

const ratings = [
  ["Collect and track evidence", 2],
  ["Define impact indicators", 3],
  ["Collect consistent data", 2],
  ["Manage and review data", 4],
  ["Show change using evidence", 3],
] as const;

export function MaturityExample() {
  const [scores, setScores] = useState<number[]>(
    ratings.map(([, score]) => score),
  );
  const average =
    scores.reduce((total, score) => total + score, 0) / scores.length;

  return (
    <fieldset className={styles.ratingExample}>
      <legend>Try the Data pillar calculation</legend>
      <p>Illustrative answers. Change a rating to see how the average moves.</p>
      {ratings.map(([label], index) => (
        <label key={label}>
          {label}
          <select
            value={scores[index]}
            onChange={(event) => {
              const rating = Number(event.target.value);
              setScores((current) =>
                current.map((score, i) => (i === index ? rating : score)),
              );
            }}
          >
            {[1, 2, 3, 4, 5].map((rating) => (
              <option key={rating} value={rating}>
                {rating}
              </option>
            ))}
          </select>
        </label>
      ))}
      <output aria-live="polite">
        Data pillar average <strong>{average.toFixed(1)} / 5</strong>
      </output>
    </fieldset>
  );
}
