import Link from "next/link";
import { publicPricing } from "@/lib/public-pricing";
import { paidLevels } from "@/lib/review-proposition";
import { money } from "@/lib/review-offers";
import { Arrow } from "./icons";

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
          <Link className="button primary" href="/pricing">
            Compare complete reviews <Arrow />
          </Link>
        </div>
        <div>
          <dl className="preview-ledger">
            <div>
              <dt>One-perspective snapshot</dt>
              <dd>Free</dd>
            </div>
            {paidLevels.map((level) => (
              <div key={level.key}>
                <dt>{level.name}</dt>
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
