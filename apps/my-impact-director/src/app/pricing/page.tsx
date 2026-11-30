import { MeetingCalendar } from "@/components/meeting-calendar";
import { assessmentStripeConfig } from "@/lib/assessment-stripe";
import { PageHero } from "@/components/page-hero";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ReportServices } from "@/components/report-services";
import { SupportIntroduction } from "@/components/support-introduction";
import {
  assessmentPrices,
  assessmentQuote,
  assessmentTierNames,
} from "@/lib/assessment-pricing";
import { aiOffers, foundingOffer, money } from "@/lib/review-offers";
import "./pricing.css";

export const metadata: Metadata = {
  title: "Pricing",
  description:
    "Compare free and paid impact report assessments, a one-off review with Marcus Warry and ongoing professional support.",
  alternates: { canonical: "/pricing" },
};
// Evaluate time-limited project terms at request time.
export const dynamic = "force-dynamic";

export default function PricingPage() {
  const live = assessmentStripeConfig()?.live === true;
  const founding = assessmentQuote("human", 0, foundingOffer.discountPence);
  const upgradeExamples = [
    {
      from: "Advanced AI",
      to: "Ultimate AI",
      quote: assessmentQuote("ultimate", assessmentPrices.advanced),
    },
    {
      from: "Ultimate AI",
      to: "Human Intelligence",
      quote: assessmentQuote("human", assessmentPrices.ultimate),
    },
    {
      from: "Ultimate AI",
      to: "Founding Human Intelligence",
      quote: assessmentQuote(
        "human",
        assessmentPrices.ultimate,
        foundingOffer.discountPence,
      ),
    },
  ];
  return (
    <article className="pricing-page">
      <PageHero>
        <div>
          <p className="price-kicker">Pricing</p>
          <h1>
            Good intelligence informs.
            <br />
            <em>Human intelligence transforms.</em>
          </h1>
        </div>
        <p>
          From useful AI that's free for everyone, to deeper analysis and
          experienced human judgement. Choose the intelligence that helps you
          move forward.
        </p>
      </PageHero>
      <nav aria-label="Pricing sections" className="price-index price-wrap">
        <a href="#ai">Compare all four tiers ↓</a>
        <a href="#human">Human Intelligence ↓</a>
        <a href="#credits">Upgrade credits ↓</a>
        <a href="#report-services">Report services ↓</a>
        <a href="#human-support">Monthly support ↓</a>
      </nav>
      <section
        id="ai"
        data-chapter="Compare tiers"
        className="price-wrap price-ai"
      >
        <h2>Choose your level of review.</h2>
        <p>
          Start with a free report. Go deeper on one framework with AI, or work
          through the findings with a professional.
        </p>
        <div className="ai-comparison">
          {aiOffers.map((t, i) => (
            <section key={t.name}>
              <h3>{t.name}</h3>
              <p className="big-price">{t.price}</p>
              <p className="price-unit">
                {i === 0
                  ? "One introductory report"
                  : "One report · one framework"}
              </p>
              <p>{t.detail}</p>
              {i === 0 ? (
                <Link href="/review">Try your first free review →</Link>
              ) : live ? (
                <Link href="/reviews">Upgrade a completed report →</Link>
              ) : (
                <span className="availability">Coming soon</span>
              )}
            </section>
          ))}
          <section>
            <h3>{assessmentTierNames.human}</h3>
            <p className="big-price">{money(founding.list)}</p>
            <p className="price-unit">One framework · 30-minute consultation</p>
            <p>
              Ultimate AI, professional preparation and a written summary of
              next steps. {money(founding.due)} for the first{" "}
              {foundingOffer.places} eligible purchasers.
            </p>
            <a href="#meeting-calendar">Choose a meeting time ↓</a>
          </section>
        </div>
      </section>
      <section
        id="human"
        data-chapter="Human intelligence"
        className="price-human"
      >
        <div className="price-wrap human-spread">
          <figure>
            <Image
              src="/brand/marcus-warry.jpg"
              alt="Marcus Warry ACA"
              width={1122}
              height={1402}
              sizes="(max-width: 700px) 100vw, 38vw"
            />
            <figcaption>
              Marcus Warry ACA · Co-founder, My Social Impact
            </figcaption>
          </figure>
          <div>
            <p className="price-kicker">
              {assessmentTierNames.human} · 30 minutes
            </p>
            <h2>
              Your review, <em>in conversation.</em>
            </h2>
            <p>
              What does the evidence mean for your organisation? Marcus brings
              professional judgement to the findings. You bring the
              relationships and context. Together you decide what to change, who
              can make it happen and how to follow up.
            </p>
            <p>
              One framework, with Ultimate AI, professional preparation, a
              30-minute meeting with Marcus and a short written summary of your
              next steps.
            </p>
            <dl className="human-rates">
              <div>
                <dt>Standard fee</dt>
                <dd>{money(founding.list)}</dd>
              </div>
              <div>
                <dt>Founding customer offer</dt>
                <dd>{money(founding.due)}</dd>
              </div>
            </dl>
            <p className="founding-terms">
              Use <strong>{foundingOffer.code}</strong> for{" "}
              {money(foundingOffer.discountPence)} off your first eligible Human
              Intelligence purchase. Limited to the first {foundingOffer.places}{" "}
              eligible purchases.
            </p>
          </div>
        </div>
      </section>
      <MeetingCalendar />
      <section
        id="credits"
        data-chapter="Credits"
        className="price-wrap credits-spread"
      >
        <div>
          <p className="price-kicker">Automatic upgrade credits</p>
          <h2>
            Build on what
            <br />
            <em>you’ve paid.</em>
          </h2>
          <p>
            Eligible payments for the same report and framework count once
            towards the next package. These examples show the additional amount
            due.
          </p>
        </div>
        <div>
          <dl className="credit-lines">
            {upgradeExamples.map(({ from, to, quote }) => (
              <div key={to}>
                <dt>
                  {from} → {to}
                  <small>
                    {money(quote.packageTotal)} package less{" "}
                    {money(quote.credit)} already paid
                  </small>
                </dt>
                <dd>
                  {money(quote.due)}
                  <small>to pay</small>
                </dd>
              </div>
            ))}
          </dl>
          <p className="project-credit">
            <strong>Commission a project within 60 days.</strong> The qualifying
            Human Intelligence amount paid can count once towards an eligible My
            Social Impact project. With the founding offer, the qualifying total
            is {money(founding.packageTotal)}. Refunded amounts do not count.
          </p>
        </div>
      </section>
      <ReportServices />
      <SupportIntroduction />
      <section className="price-social">
        <div className="price-wrap social-spread">
          <div>
            <p className="price-kicker">Our social enterprise approach</p>
            <h2>
              Better intelligence.
              <br />
              <em>Shared opportunity.</em>
            </h2>
          </div>
          <div>
            <p>
              Efficient technology lets us cover the cost of an introductory
              assessment for everyone, including smaller charities and social
              enterprises.
            </p>
            <p>
              More capable AI models cost more to operate. Paid assessments fund
              that additional analysis and help sustain the free service. Each
              fee is a commercial purchase of the service described.
            </p>
          </div>
        </div>
      </section>
    </article>
  );
}
