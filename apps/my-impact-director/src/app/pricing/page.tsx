import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  assessmentPrices,
  plannedDigitalPrices,
  assessmentQuote,
  assessmentTierNames,
} from "@/lib/assessment-pricing";
import { assessmentStripeConfig } from "@/lib/assessment-stripe";
import { publishedOffers } from "@/lib/consultation-promotions";
import { foundingOffer, money } from "@/lib/review-offers";
import { supportTiers } from "@/lib/services";
import "./pricing.css";

export const metadata: Metadata = {
  title: "Pricing",
  description:
    "Compare free report reviews, deeper AI assessments and professional support from My Social Impact.",
  alternates: { canonical: "/pricing" },
};
export const dynamic = "force-dynamic";

const paidAi = [
  {
    tier: "advanced",
    detail: "A deeper look at the evidence behind your findings.",
    planned: plannedDigitalPrices.advanced,
  },
  {
    tier: "ultimate",
    detail:
      "Our most rigorous AI assessment, including conflicting evidence and gaps.",
    planned: plannedDigitalPrices.ultimate,
  },
] as const;

const ongoing = {
  supported: [
    "Light-touch Impact Director",
    "Periodic guidance and a professional point of contact.",
  ],
  director: [
    "Ongoing Impact Director",
    "A closer working relationship on reporting, evidence and decisions.",
  ],
  bespoke: [
    "Embedded / Bespoke Impact Director",
    "Tailored involvement in your organisation’s impact work.",
  ],
} as const;

export default async function PricingPage() {
  const checkout = assessmentStripeConfig();
  const live = checkout?.live === true;
  const booking = live && checkout.bridge === true;
  const offer = booking
    ? (await publishedOffers()).founding
    : live
      ? null
      : foundingOffer;
  const human = assessmentQuote("human", 0, offer?.discountPence);
  const audience = offer?.places
    ? "for the first " + offer.places + " eligible purchasers"
    : "for eligible purchasers";
  return (
    <article className="pricing-page">
      <header className="price-mast">
        <div className="price-wrap">
          <p className="price-label">Pricing</p>
          <h1>
            <span>Start free.</span> Go further when you’re ready.
          </h1>
        </div>
      </header>

      <section
        id="ai"
        data-chapter="Compare levels"
        className="price-wrap price-compare"
        aria-label="Four intelligence levels"
      >
        <p>
          Paid reviews help cover the cost of offering Everyday AI free to other
          organisations.
        </p>
        <div className="price-tiers">
          <section className="price-tier everyday">
            <h2>Everyday AI</h2>
            <p className="price-amount">Free</p>
            <p className="price-unit">One report · three perspectives</p>
            <ul>
              <li>Social Impact Claims Code</li>
              <li>Social Impact Excellence</li>
              <li>The Impact Design Review</li>
            </ul>
            <Link className="price-action" href="/review">
              Review your report — free
            </Link>
          </section>
          {paidAi.map(({ tier, detail, planned }) => (
            <section key={tier} className={`price-tier ${tier}`}>
              <h2>{assessmentTierNames[tier]}</h2>
              <p className="price-amount">{money(assessmentPrices[tier])}</p>
              <p className="price-unit">One report · one framework</p>
              <p>{detail}</p>
              <p className="price-terms">
                The planned {money(planned)} founding rate for the first 50
                eligible report submissions hasn’t opened yet.
              </p>
              {live ? (
                <Link className="price-action" href="/reviews?from=pricing">
                  Upgrade a completed report →
                </Link>
              ) : (
                <p className="price-status">Coming soon</p>
              )}
            </section>
          ))}
          <section className="price-tier human-tier">
            <h2>
              Human Intelligence <small>+ Ultimate AI</small>
            </h2>
            <p className="price-amount">{money(human.packageTotal)}</p>
            <p className="price-unit">
              {offer ? (
                <>
                  <strong>Founding price {audience}</strong>
                  <br />
                  Standard price {money(human.list)}
                </>
              ) : (
                "Per consultation"
              )}
            </p>
            <p>
              One framework, a prepared consultation and written next steps.
            </p>
            <a href="#human" className="price-action">
              Learn more ↓
            </a>
          </section>
        </div>
      </section>

      <section
        id="credits"
        data-chapter="Upgrade credits"
        className="price-wrap"
      >
        <div className="price-credit">
          <h2>Upgrade without paying twice.</h2>
          <p>
            What you’ve already paid for an eligible assessment is credited
            towards the next level for the same report and framework.
          </p>
        </div>
      </section>

      <section
        id="founding"
        data-chapter="Founding 50"
        className="price-wrap price-spread price-evidence"
      >
        <h2>Help us build better evidence for everyone.</h2>
        <div>
          <p>
            The first 50 eligible reports will help us understand reporting
            quality across sectors. Your review is yours either way. Share
            anonymised insights only if you choose.
          </p>
          <Link href="/impact">Explore our impact →</Link>
        </div>
      </section>

      <section
        id="human"
        data-chapter="Human Intelligence"
        className="price-person"
      >
        <div className="price-wrap price-portrait">
          <figure>
            <Image
              src="/brand/marcus-warry.jpg"
              alt="Marcus Warry ACA"
              width={1122}
              height={1402}
              sizes="(max-width: 700px) 90vw, 34vw"
            />
            <figcaption>
              Marcus Warry ACA · Co-founder, My Social Impact
            </figcaption>
          </figure>
          <div>
            <p className="price-label">Human Intelligence + Ultimate AI</p>
            <h2>Sometimes you need a conversation.</h2>
            <p>
              AI can examine your report. An experienced professional can help
              you decide what to do next.
            </p>
            <p>
              Your fee covers Ultimate AI for one framework, 15 minutes of
              preparation, a 30-minute consultation with Marcus and a short
              written summary of agreed next steps.
            </p>
            <p className="price-human-fee">
              <strong>{money(human.packageTotal)}</strong>{" "}
              {offer ? "founding price" : "per consultation"}
            </p>
            {offer && (
              <p>
                Available {audience}. Standard consultation price{" "}
                {money(human.list)}.
              </p>
            )}
            <p className="price-terms" id="meeting-calendar">
              {booking ? (
                <>
                  {offer && (
                    <>
                      Use{" "}
                      <Link href={"/book?from=pricing&promo=" + offer.code}>
                        {offer.code}
                      </Link>{" "}
                      when booking.{" "}
                    </>
                  )}
                  Pay a £50 deposit, with the balance invoiced separately.
                </>
              ) : (
                "Booking coming soon."
              )}
            </p>
            {booking && (
              <Link
                className="price-book"
                href={
                  offer
                    ? "/book?from=pricing&promo=" + offer.code
                    : "/book?from=pricing"
                }
              >
                Choose a consultation time →
              </Link>
            )}
          </div>
        </div>
      </section>

      <section
        id="report-services"
        data-chapter="Report services"
        className="price-wrap price-spread price-project"
      >
        <h2>Need help improving your impact report?</h2>
        <div>
          <p className="price-project-fee">From £500</p>
          <p>
            Professional help to improve your existing impact report or create
            your next one.
          </p>
          <Link href="/services#services">
            Explore impact report services →
          </Link>
        </div>
      </section>

      <section
        id="human-support"
        data-chapter="Ongoing support"
        className="price-support"
      >
        <div className="price-wrap">
          <div className="price-spread">
            <h2>Your own Impact Director. All year round.</h2>
            <p>
              Our AI tools make impact reporting more accessible. My Social
              Impact brings the relationships and judgement of an experienced
              professional to your work throughout the year.
            </p>
          </div>
          <div className="price-monthly">
            {supportTiers.map(({ id, price }) => (
              <section key={id} id={id}>
                <h3>{ongoing[id][0]}</h3>
                <p className="monthly-amount">
                  From <strong>{price}</strong>/month
                </p>
                <p>{ongoing[id][1]}</p>
              </section>
            ))}
          </div>
          <div className="price-support-end">
            <Link href="/services/human-director">
              Explore ongoing support →
            </Link>
            <p>
              Indicative monthly fees in GBP. We confirm scope and any
              applicable VAT in your quote.
            </p>
          </div>
        </div>
      </section>

      <section id="purpose" data-chapter="Purpose" className="price-purpose">
        <div className="price-wrap price-spread">
          <h2>Good intelligence informs. Human intelligence transforms.</h2>
          <div>
            <p>
              Useful impact intelligence for everyone, with deeper analysis and
              professional support when you need them.
            </p>
            <Link href="/impact">Discover our purpose →</Link>
          </div>
        </div>
      </section>
    </article>
  );
}
