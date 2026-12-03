import type { Framework } from "@/lib/rubric";
import samples from "@/lib/public-review-examples.json";

export function ReviewUpgradeExample({ framework }: { framework: Framework }) {
  const pair = samples.examples[framework];
  return (
    <section className="review-upgrade-example" aria-labelledby="example-title">
      <h3 id="example-title">
        {pair.principle} in charity: water’s FY2024 Annual Report
      </h3>
      <p>Excerpts from two assessments of the same public report.</p>
      <div className="review-example-columns">
        <div>
          <h4>Everyday AI · Free</h4>
          {framework === "claims" && (
            <small>Suggested wording from the free claims register</small>
          )}
          <blockquote>{pair.free}</blockquote>
          <a
            href={samples.source + "#page=" + pair.freePage}
            target="_blank"
            rel="noreferrer"
          >
            Free review source page {pair.freePage} ↗
          </a>
        </div>
        <div>
          <h4>Advanced AI</h4>
          <blockquote>{pair.advanced}</blockquote>
          <a
            href={samples.source + "#page=" + pair.advancedPage}
            target="_blank"
            rel="noreferrer"
          >
            Advanced review source page {pair.advancedPage} ↗
          </a>
        </div>
      </div>
      <details>
        <summary>See what each model suggested changing</summary>
        <p>
          <strong>Everyday AI · {pair.freeModel}</strong>
        </p>
        <blockquote>{pair.freeAction}</blockquote>
        <p>
          <strong>Advanced AI · {pair.advancedModel}</strong>
        </p>
        <blockquote>{pair.action}</blockquote>
      </details>
    </section>
  );
}
