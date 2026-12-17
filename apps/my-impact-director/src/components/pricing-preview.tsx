import Link from "next/link";
import { founding50Offer, founding50Path } from "@/lib/founding-50-copy";
import { StartReportReview } from "./start-report-review";

export async function PricingPreview() {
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
            Ultimate AI covers all three perspectives in one digital review.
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
