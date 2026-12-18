import Link from "next/link";
import { publicPricing } from "@/lib/public-pricing";
import { money } from "@/lib/review-offers";
import { founding50Offer, founding50Path } from "@/lib/founding-50-copy";
import { StartReportReview } from "./start-report-review";

export async function PricingPreview() {
  const prices = await publicPricing();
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
            Advanced AI and Ultimate AI cover all three perspectives in one
            digital review.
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
                <small>Social Impact Excellence across five pillars.</small>
              </dt>
              <dd>Free</dd>
            </div>
            <div>
              <dt>
                Advanced AI
                <small>
                  Evidence checks and practical edits across all three
                  perspectives.
                </small>
              </dt>
              <dd>
                <Link href="/pricing#advanced-ai">
                  {prices ? money(prices.suggested.advanced) : "See options →"}
                </Link>
              </dd>
            </div>
            <div>
              <dt>
                Ultimate AI{" "}
                <small>
                  All three perspectives, with detailed findings and practical
                  edits.
                </small>
              </dt>
              <dd>£29</dd>
            </div>
          </dl>
          <p className="preview-caption">
            {founding50Offer}{" "}
            <Link href={founding50Path}>Meet the Founding 50 offer →</Link>
          </p>
        </div>
      </div>
    </section>
  );
}
