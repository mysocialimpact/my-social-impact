import Link from "next/link";
import {
  assessmentPrices,
  assessmentTierNames,
} from "@/lib/assessment-pricing";
import { aiOffers, money } from "@/lib/review-offers";

export function IntelligenceOffers() {
  return (
    <section
      id="intelligence"
      data-chapter="Go further"
      className="report-pricing-note"
      aria-labelledby="intelligence-title"
    >
      <h2 id="intelligence-title">Take your review further.</h2>
      <p>
        Everyday AI is free. Review options include {aiOffers[1].name} (
        {aiOffers[1].price}) for a closer look at the evidence,{" "}
        {aiOffers[2].name} ({aiOffers[2].price}) for our most thorough analysis,
        or the upcoming {assessmentTierNames.human} consultation (
        {money(assessmentPrices.human)}) with Marcus.
      </p>
      <Link href="/pricing#credits">
        Compare review options and upgrade credits →
      </Link>
    </section>
  );
}

export function AccountUpgradeList() {
  const options = [
    {
      ...aiOffers[1],
      copy: "A closer look at the evidence behind your most important findings.",
    },
    {
      ...aiOffers[2],
      copy: "A further check of conflicting evidence and conclusions that need more judgement.",
    },
    {
      name: assessmentTierNames.human,
      price: money(assessmentPrices.human),
      copy: "Coming soon. An Ultimate assessment, professional preparation, a 30-minute consultation and a written summary.",
    },
  ];
  return (
    <dl className="account-offer-list">
      {options.map((option) => (
        <div key={option.name}>
          <dt>{option.name}</dt>
          <dd>{option.copy}</dd>
          <dd className="account-price">{option.price}</dd>
        </div>
      ))}
    </dl>
  );
}
