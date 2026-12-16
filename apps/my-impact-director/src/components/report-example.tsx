"use client";

import { useId, useState } from "react";
import examples from "@/lib/public-review-examples.json";

const views = [
  { key: "evidence", label: "Evidence" },
  { key: "recommendation", label: "Suggested edit" },
  { key: "design", label: "Page design" },
] as const;

export function ReportExample() {
  const [view, setView] = useState<(typeof views)[number]["key"]>("evidence");
  const id = useId();

  return (
    <div className="report-example">
      <div className="report-example-source">
        <p className="eyebrow">From a public report · charity: water, FY2024</p>
        <h3>People reached, or people a project expects to reach?</h3>
        <blockquote>“will bring clean water to 1,523,255 people”</blockquote>
        <a href={examples.source + "#page=12"}>
          Read the source on PDF page 12 →
        </a>
      </div>
      <fieldset>
        <legend>Explore the feedback</legend>
        <div className="report-example-controls">
          {views.map(({ key, label }) => (
            <label key={key}>
              <input
                type="radio"
                name={id}
                checked={view === key}
                onChange={() => setView(key)}
              />
              <span>{label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="report-example-finding" aria-live="polite">
        {view === "evidence" && (
          <>
            <h4>Keep the time frame attached.</h4>
            <p>
              The future tense describes what funded projects are expected to
              achieve. Keep that qualification beside the figure wherever it
              appears.
            </p>
          </>
        )}
        {view === "recommendation" && (
          <>
            <h4>Make the projection explicit.</h4>
            <p>
              Try “Projects funded this year are expected to bring clean water
              to 1,523,255 people.” If you have a count of people already
              reached, give it its own label and time period.
            </p>
          </>
        )}
        {view === "design" && (
          <>
            <h4>Give the qualifier visual weight.</h4>
            <figure>
              <figcaption>Expected reach of funded projects</figcaption>
              <strong>1,523,255 people</strong>
            </figure>
            <p>
              This illustrative layout puts the time frame where a reader
              scanning the page will see it.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
