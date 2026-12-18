"use client";

import { useId, useState } from "react";

const samplePillars = [
  { name: "Purpose", score: 17.5 },
  { name: "Leadership", score: 12.5 },
  { name: "Data", score: 10, revised: 15 },
  { name: "Delivery", score: 10 },
  { name: "Communications", score: 15 },
];

export function ReportScoreExample({ anchor }: { anchor?: string }) {
  const [version, setVersion] = useState<"first" | "revised">("first");
  const [showPeers, setShowPeers] = useState(false);
  const id = useId();
  const pillars = samplePillars.map(({ name, score, revised }) => ({
    name,
    score: (version === "revised" ? revised : undefined) ?? score,
  }));
  const total = pillars.reduce((sum, pillar) => sum + pillar.score, 0);

  return (
    <div className="report-example product-example score-example" id={anchor}>
      <div className="product-example-index">
        <p className="eyebrow">Illustrative scores · Fictional reports</p>
        <h3>See how a score is built.</h3>
        <p>
          Try a draft and a revision that adds evidence of how outcomes were
          measured. Each of the five pillars contributes up to 20 points.
        </p>
        <fieldset>
          <legend>Compare versions</legend>
          <div className="report-example-controls">
            <label>
              <input
                type="radio"
                name={id}
                checked={version === "first"}
                onChange={() => setVersion("first")}
              />
              <span>First draft</span>
            </label>
            <label>
              <input
                type="radio"
                name={id}
                checked={version === "revised"}
                onChange={() => setVersion("revised")}
              />
              <span>Revised draft</span>
            </label>
          </div>
        </fieldset>
        <a href="/methodology#scoring">See the scoring rules →</a>
      </div>
      <div className="product-example-result score-example-result">
        <div aria-live="polite">
          <p className="score-example-total">
            <strong>{total}</strong>
            <span>/100</span>
          </p>
          <p className="score-example-caption">
            Social Impact Excellence · Report evidence
          </p>
          <dl className="score-pillar-list">
            {pillars.map(({ name, score }) => (
              <div
                key={name}
                className={name === "Data" ? "score-pillar-data" : undefined}
              >
                <dt>{name}</dt>
                <dd>
                  <span className="score-track" aria-hidden="true">
                    <i style={{ width: score * 5 + "%" }} />
                  </span>
                  <span>{score}/20</span>
                </dd>
              </div>
            ))}
          </dl>
        </div>
        <label className="score-peer-control">
          <input
            type="checkbox"
            checked={showPeers}
            onChange={(event) => setShowPeers(event.target.checked)}
          />
          When can I compare with peers?
        </label>
        {showPeers && (
          <div className="score-peer-result">
            <strong>First milestone · 50 eligible reports</strong>
            <p>
              We’re gathering reports with permission. Sector comparisons need
              enough comparable reports to protect confidentiality. Until then,
              compare versions of your own report using the same criteria.
            </p>
          </div>
        )}
        <a href="/impact#benchmarking">See where real benchmarking stands →</a>
      </div>
    </div>
  );
}
