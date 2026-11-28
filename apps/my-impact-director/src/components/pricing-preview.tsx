import Link from "next/link";
import {
  assessmentPrices,
  assessmentQuote,
  assessmentTierNames,
} from "@/lib/assessment-pricing";
import { aiOffers, foundingOffer, money } from "@/lib/review-offers";
import { Arrow } from "./icons";

export function PricingPreview() {
  const founding = assessmentQuote("human", 0, foundingOffer.discountPence);
  return (
    <section
      className="pricing-preview"
      id="intelligence"
      data-chapter="Pricing"
      aria-labelledby="preview-title"
    >
      <div className="campaign-width preview-grid">
        <div>
          <p className="chapter-label">03 / Pricing</p>
          <h2 id="preview-title">
            Start free.
            <br />
            <em>Go deeper.</em>
          </h2>
          <p>
            Start with the evidence in your report. Choose deeper AI analysis or
            bring a professional into the conversation.
          </p>
          <Link className="button primary" href="/pricing">
            Explore all pricing <Arrow />
          </Link>
        </div>
        <div>
          <dl className="preview-ledger">
            {aiOffers.map((t) => (
              <div key={t.name}>
                <dt>{t.name}</dt>
                <dd>{t.price}</dd>
              </div>
            ))}
            <div className="preview-human">
              <dt>{assessmentTierNames.human}</dt>
              <dd>{money(assessmentPrices.human)}</dd>
            </div>
            <div className="preview-founding">
              <dt>Founding customer offer</dt>
              <dd>{money(founding.due)}</dd>
            </div>
          </dl>
          <p className="preview-caption">
            Paid assessments and the founding offer are coming soon.
          </p>
          <p className="preview-services">
            Available by enquiry:{" "}
            <Link id="report-services" href="/pricing#report-services">
              professional report improvements
            </Link>{" "}
            and{" "}
            <Link id="human-support" href="/pricing#human-support">
              ongoing human-led support
            </Link>
            .
          </p>
        </div>
      </div>
    </section>
  );
}
