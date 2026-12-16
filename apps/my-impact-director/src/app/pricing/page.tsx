import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { publicPricing } from "@/lib/public-pricing";
import { paidLevels } from "@/lib/review-proposition";
import { money } from "@/lib/review-offers";
import { supportTiers } from "@/lib/services";
import { ReportProduction } from "@/components/report-production";
import { aiConsultancyPath, bespokeSolutionsPath, ideasShedKickoffUrl, ongoingSupportPath } from "@/lib/service-journeys";
import "./pricing.css";

export const metadata: Metadata = {
  title: "Pricing",
  description:
    "Compare report reviews, report creation and design, ongoing impact support and bespoke builds.",
  alternates: { canonical: "/pricing" },
};
export const dynamic = "force-dynamic";

export default async function PricingPage() {
  const terms = await publicPricing();
  return (
    <article className="pricing-page">
      <header className="price-mast">
        <div className="price-wrap">
          <p className="price-label">Pricing</p>
          <h1>
            <span>Start with what you need.</span> Build from there.
          </h1>
        </div>
      </header>

      <nav className="price-wrap offer-jumps" aria-label="Pricing categories">
        <a href="#ai">Impact report reviews</a>
        <a href="#report-services">Report creation and design</a>
        <a href="#human-support">Ongoing impact support</a>
        <a href="#bespoke-builds">Bespoke solutions and builds</a>
      </nav>

      <section
        id="ai"
        data-chapter="Report reviews"
        className="price-wrap price-compare"
        aria-labelledby="review-prices"
      >
        <h2 id="review-prices" className="price-category-heading">Impact report reviews.</h2>
        <p className="price-intro">
          Choose how much help you need with one report. Each complete review
          includes the Claims Code, Social Impact Excellence and The Impact
          Design Review.
        </p>
        <div className="price-tiers">
          <section className="price-tier everyday">
            <h3>Free snapshot</h3>
            <p className="price-amount">Free</p>
            <p className="price-unit">Your choice of one perspective</p>
            <p>
              A headline score and concise findings on either your claims or
              your reporting practice. A starting point for your next edit.
            </p>
            <Link className="price-action" href="/review">
              Start a free report review →
            </Link>
          </section>
          {paidLevels.map(({ key, name, outcome }) => (
            <section
              key={key}
              className={`price-tier ${key === "human" ? "human-tier" : key}`}
            >
              <h3>{name}</h3>
              <p className="price-amount">
                {terms ? money(terms.suggested[key]) : "Enquire"}
              </p>
              <p className="price-unit">Suggested · all three perspectives</p>
              <p>{outcome}</p>
              {key === "human" ? (
                <a className="price-action" href="#human">
                  Meet your reviewer ↓
                </a>
              ) : terms?.available[key] ? (
                <Link className="price-action" href="/reviews?from=pricing">
                  Choose a report →
                </Link>
              ) : (
                <Link className="price-action" href="/about#contact">
                  Enquire about availability →
                </Link>
              )}
            </section>
          ))}
        </div>
      </section>
      <section
        id="credits"
        data-chapter="Accessible pricing"
        className="price-wrap"
      >
        <div className="price-credit">
          <h2>Good intelligence should be accessible to everyone.</h2>
          <p>
            Our suggested prices help pay for free snapshots and better
            reporting intelligence. When checkout is available, you can choose a
            different amount within the sustainable range shown for your report.
            Eligible payments already made for that report are reflected in your
            quote.
          </p>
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
            <p className="price-label">Human Intelligence, powered by AI</p>
            <h2>Sometimes you need a conversation.</h2>
            <p>
              Your team knows the context behind a difficult claim. Bring that
              context to a professional who can challenge the AI’s findings and
              help you decide which changes matter.
            </p>
            <p>
              The package combines all three Ultimate AI perspectives,
              professional preparation, a 30-minute consultation and a written
              summary of agreed next steps in My Reports within two days after
              the booked session. Appointment times depend on reviewer
              availability. Report rewriting and formal assurance are separate
              services.
            </p>
            <p className="price-human-fee">
              <strong>
                {terms ? money(terms.suggested.human) : "Enquire"}
              </strong>{" "}
              {terms
                ? "suggested for the complete review"
                : "for the current price"}
            </p>
            <p className="price-terms" id="meeting-calendar">
              {terms?.available.human
                ? "The booking shows your deposit, balance and available times before you commit."
                : "Contact us to confirm reviewer availability and timing before booking."}
            </p>
            <Link
              className="price-book"
              href={
                terms?.available.human
                  ? "/reviews?from=pricing"
                  : "/about#contact"
              }
            >
              {terms?.available.human
                ? "Choose your report"
                : "Ask about a human review"}{" "}
              →
            </Link>
          </div>
        </div>
      </section>

      <section
        id="report-services"
        data-chapter="Report creation and design"
        className="price-wrap price-production"
      >
        <ReportProduction />
      </section>

      <section
        id="human-support"
        data-chapter="Ongoing support"
        className="price-support"
      >
        <div className="price-wrap">
          <div className="price-spread">
            <h2>Ongoing impact support.</h2>
            <p>
              Our AI tools make impact reporting more accessible. My Social
              Impact brings the relationships and judgement of an experienced
              professional to your work throughout the year.
            </p>
          </div>
          <div className="price-monthly">
            {supportTiers.map(({ id, name, price, detail }) => (
              <section key={id} id={id}>
                <h3>{name}</h3>
                <p className="monthly-amount">
                  <strong>{price}{id === "bespoke" ? "+" : ""}</strong> / month
                </p>
                <p>{detail}</p>
              </section>
            ))}
          </div>
          <div className="price-support-end">
            <Link href={ongoingSupportPath}>
              Explore ongoing support →
            </Link>
            <p>
              Indicative monthly fees in GBP. We confirm scope and any
              applicable VAT in your quote.
            </p>
          </div>
        </div>
      </section>

      <section
        id="bespoke-builds"
        data-chapter="Bespoke builds"
        className="price-wrap price-spread price-project"
      >
        <h2>Bespoke solutions and builds.</h2>
        <div>
          <p className="price-project-fee">Get started for £50</p>
          <p>
            Bring a specific challenge to a creative kickoff with The Ideas Shed.
            The payment counts towards the agreed project total. Further work is
            scoped and quoted to fit the project.
          </p>
          <p><a href={ideasShedKickoffUrl}>Book a £50 kickoff →</a></p>
          <Link href={bespokeSolutionsPath}>Explore what we can build →</Link>
          <p><Link href={aiConsultancyPath}>Explore AI strategy and consultancy →</Link></p>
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
