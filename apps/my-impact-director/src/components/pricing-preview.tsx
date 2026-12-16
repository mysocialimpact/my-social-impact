import Link from "next/link";
import { publicPricing } from "@/lib/public-pricing";
import { paidLevels } from "@/lib/review-proposition";
import { money } from "@/lib/review-offers";
import { StartReportReview } from "./start-report-review";

export async function PricingPreview() {
  const terms = await publicPricing();
  return (
    <section
      className="pricing-preview"
      id="intelligence"
      data-chapter="Pricing"
      aria-labelledby="preview-title"
    >
      <div className="campaign-width preview-grid">
        <div>
          <p className="chapter-label">Choose your intelligence</p>
          <h2 id="preview-title">
            Start free.
            <br />
            <em>Go deeper.</em>
          </h2>
          <p>
            Every complete review covers claims, reporting practice and
            communication. Choose the depth of analysis and whether to involve a
            professional.
          </p>
          <StartReportReview href="#upload" />
          <p className="preview-compare">
            <Link href="/pricing">Compare all prices and review options →</Link>
          </p>
        </div>
        <div>
          <dl className="preview-ledger">
            <div>
              <dt>
                Free review{" "}
                <small>Choose Claims Code or Social Impact Excellence.</small>
              </dt>
              <dd>Free</dd>
            </div>
            {paidLevels.map((level) => (
              <div key={level.key}>
                <dt>
                  {level.name} <small>{level.outcome}</small>
                </dt>
                <dd>{terms ? money(terms.suggested[level.key]) : "Enquire"}</dd>
              </div>
            ))}
          </dl>
          <p className="preview-caption">
            Suggested prices per report.{" "}
            <Link href="/pricing#credits">How accessible pricing works →</Link>
          </p>
        </div>
      </div>
    </section>
  );
}
