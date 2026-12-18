"use client";

import { useId, useState } from "react";
import examples from "@/lib/public-review-examples.json";

const findings = [
  {
    key: "excellence",
    label: "Social Impact Excellence",
    heading: "How does community input shape decisions?",
    strength: "The report describes local design and community ownership.",
    opportunity: "A reader cannot follow how stakeholder input informs oversight and learning.",
    action: "Show whose input was heard, who made the decision, what changed and how the team followed it up.",
  },
  {
    key: "claims",
    label: "Claims Code",
    heading: "Does the wording match the evidence?",
    strength: "The report gives the scale of the projects funded and states their expected reach.",
    opportunity: "The same reach figure is presented as both expected and achieved on different pages.",
    action: "Label each use of the figure as projected or observed. For observed reach, state the reporting period and project status.",
  },
  {
    key: "report",
    label: "Impact Design Review",
    heading: "Can a reader see what the headline number means?",
    strength: "The report gives the reach figure a prominent place on the page.",
    opportunity: "A reader scanning the number can miss that it represents expected reach.",
    action: "Give the qualifier the same visual prominence as the figure. Keep separately measured reach under its own heading.",
  },
] as const;

export function ReportExample({
  initialPerspective = "excellence",
}: { initialPerspective?: (typeof findings)[number]["key"] }) {
  const [key, setKey] = useState(initialPerspective);
  const [revised, setRevised] = useState(false);
  const id = useId();
  const finding = findings.find((item) => item.key === key)!;
  const example = examples.examples[key];

  return (
    <div className="report-example product-example">
      <div className="product-example-index">
        <p className="eyebrow">Public report example</p>
        <h3>One report through three lenses.</h3>
        <p>Drawn from earlier assessments of charity: water’s FY2024 Annual Report.</p>
        <fieldset>
          <legend>Explore example findings</legend>
          <div className="report-example-controls">
            {findings.map(({ key: option, label }) => (
              <label key={option}>
                <input
                  type="radio"
                  name={id}
                  checked={key === option}
                  onChange={() => setKey(option)}
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>
      <div className="product-example-result">
        <div className="product-example-finding" aria-live="polite">
          <p className="eyebrow">{example.principle}</p>
          <h4>{finding.heading}</h4>
          <dl className="finding-ledger">
            <div><dt>What works</dt><dd>{finding.strength}</dd></div>
            <div><dt>What to clarify</dt><dd>{finding.opportunity}</dd></div>
            <div><dt>An edit to try</dt><dd>{finding.action}</dd></div>
          </dl>
          <a href={examples.source + "#page=" + example.advancedPage}>
            Read the source PDF, page {example.advancedPage}
          </a>
        </div>
        {key === "report" && (
          <div className="sample-design" data-revised={revised || undefined}>
            <figure>
              <figcaption>Illustrative layout</figcaption>
              <strong>1,523,255</strong>
              <p aria-live="polite">
                {revised ? "People expected to gain access through funded projects" : "People with access"}
              </p>
            </figure>
            <button type="button" aria-pressed={revised} onClick={() => setRevised(!revised)}>
              Apply suggested edit
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
