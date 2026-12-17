import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  founding50Offer,
  founding50Path,
  marcusReviewEmail,
} from "@/lib/founding-50-copy";
import { supportTiers } from "@/lib/services";
import { ReportProduction } from "@/components/report-production";
import {
  aiConsultancyPath,
  bespokeSolutionsPath,
  ideasShedKickoffUrl,
  ongoingSupportPath,
} from "@/lib/service-journeys";
import "./pricing.css";

export const metadata: Metadata = {
  title: "Pricing",
  description:
    "Compare report reviews, report creation and design, ongoing impact support and bespoke builds.",
  alternates: { canonical: "/pricing" },
};
export const dynamic = "force-dynamic";

export default async function PricingPage() {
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
        <h2 id="review-prices" className="price-category-heading">
          Impact report reviews.
        </h2>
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
          <section className="price-tier ultimate">
            <h3>Ultimate AI</h3>
            <p className="price-amount">£29</p>
            <p className="price-unit">Per report · all three perspectives</p>
            <p>
              Get a full digital review with scores, source-linked evidence and
              practical edits.
            </p>
            <Link className="price-action" href="/reviews?from=pricing">
              Choose a saved report →
            </Link>
          </section>
        </div>
      </section>
      <section id="credits" data-chapter="Founding 50" className="price-wrap">
        <div className="price-credit">
          <h2>Founding 50</h2>
          <p>{founding50Offer}</p>
          <Link href={founding50Path}>Explore the Founding 50 offer →</Link>
        </div>
      </section>
      <section
        id="human"
        data-chapter="Report session"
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
            <p className="price-label">30-minute report session</p>
            <h2>Discuss your report with Marcus.</h2>
            <p>
              Bring a draft to prioritise changes before publication, or a
              finished report to plan your next edition.
            </p>
            <p>{founding50Offer}</p>
            <p id="meeting-calendar">
              Eligible organisations can request a time from their completed
              review.
            </p>
            <a
              className="price-book"
              href={`mailto:${marcusReviewEmail}?subject=Standalone%20report%20session`}
            >
              Ask about a standalone session →
            </a>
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
                  <strong>
                    {price}
                    {id === "bespoke" ? "+" : ""}
                  </strong>{" "}
                  / month
                </p>
                <p>{detail}</p>
              </section>
            ))}
          </div>
          <div className="price-support-end">
            <Link href={ongoingSupportPath}>Explore ongoing support →</Link>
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
            Bring a specific challenge to a creative kickoff with The Ideas
            Shed. The payment counts towards the agreed project total. Further
            work is scoped and quoted to fit the project.
          </p>
          <p>
            <a href={ideasShedKickoffUrl}>Book a £50 kickoff →</a>
          </p>
          <Link href={bespokeSolutionsPath}>Explore what we can build →</Link>
          <p>
            <Link href={aiConsultancyPath}>
              Explore AI strategy and consultancy →
            </Link>
          </p>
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
