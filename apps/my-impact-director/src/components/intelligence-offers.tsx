import Link from "next/link";
import {
  assessmentUpgradeModels,
  assessmentPrices,
  assessmentTierNames,
} from "@/lib/assessment-pricing";
import { aiOffers, money } from "@/lib/review-offers";
import { frameworkNames, type Framework } from "@/lib/rubric";

const reviewLimits: Record<Framework, string> = {
  claims:
    "A claim can fit the evidence in your report and still need independent verification. A second reading can help you spot where a claim needs stronger support.",
  excellence:
    "A policy described in your report is one piece of evidence. To judge how consistently people use it, you also need evidence from day-to-day practice.",
  report:
    "A design review can miss how a reader interprets a chart or navigates a page. The paid follow-up draws on the original visual observations. It does not inspect the images again.",
};

export function IntelligenceOffers({
  framework,
  hasCheckout = false,
}: {
  framework: Framework;
  hasCheckout?: boolean;
}) {
  return (
    <section
      id="intelligence"
      data-chapter="Go further"
      className="report-pricing-note"
      aria-labelledby="intelligence-title"
    >
      <h2 id="intelligence-title">Get a second reading of this report</h2>
      <p>{reviewLimits[framework]}</p>
      <p>
        A paid follow-up gives you five written findings, each with a source
        passage, an uncertainty and a suggested change. It covers{" "}
        <strong>{frameworkNames[framework]}</strong> for this report. It works
        from the existing findings and selected passages. Your original score
        stays the same.
      </p>
      <dl className="report-upgrade-levels">
        <div>
          <dt>
            {assessmentTierNames.advanced} · {money(assessmentPrices.advanced)}
          </dt>
          <dd>
            {assessmentUpgradeModels.advanced.replace("openai/", "")} examines
            what supports or weakens each main finding and suggests what to
            change.
          </dd>
        </div>
        <div>
          <dt>
            {assessmentTierNames.ultimate} · {money(assessmentPrices.ultimate)}
          </dt>
          <dd>
            {assessmentUpgradeModels.ultimate.replace("openai/", "")} also
            weighs conflicting evidence and alternative explanations, with more
            reasoning effort.
          </dd>
        </div>
      </dl>
      <p>
        Both can help you decide what to investigate. Either model can miss
        something or reach the same conclusion as the free review.
      </p>
      <p>
        <strong>
          Your upgrade helps keep Everyday AI free for other organisations.
        </strong>
      </p>
      {hasCheckout ? (
        <a href="#assessment-checkout-title">
          See upgrade prices for this assessment →
        </a>
      ) : (
        <Link href="/pricing#ai">Compare paid review options →</Link>
      )}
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
      copy: "£50 deposit. An Ultimate assessment, professional preparation, a 30-minute consultation and a written summary.",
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
