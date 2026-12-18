import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { publicPricing } from "@/lib/public-pricing";
import { money } from "@/lib/review-offers";
import { founding50Path, marcusReviewEmail } from "@/lib/founding-50-copy";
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
const methods = [
  ["excellence.png", "Social Impact Excellence", "/social-impact-excellence"],
  [
    "claims-code.png",
    "Social Impact Claims Code",
    "/social-impact-claims-code",
  ],
  [
    "impact-design-review-transparent.png",
    "The Impact Design Review",
    "/impact-design-review",
  ],
];

function MethodLogos({ design = false }: { design?: boolean }) {
  return (
    <div className="price-methods">
      {methods.slice(0, design ? 3 : 2).map(([file, name, path]) => (
        <Link key={file} href={path}>
          <Image
            src={"/brand/" + file}
            alt={name}
            width={160}
            height={160}
            sizes="(max-width: 700px) 27vw, 132px"
          />
        </Link>
      ))}
    </div>
  );
}

export const dynamic = "force-dynamic";
export default async function PricingPage() {
  const prices = await publicPricing();
  return (
    <article className="pricing-page">
      <header className="price-mast">
        <div className="price-wrap">
          <h1>
            Pricing<span>.</span>
          </h1>
          <nav className="offer-jumps" aria-label="Pricing categories">
            <a href="#ai">Impact report reviews</a>
            <a href="#report-services">Report creation and design</a>
            <a href="#human-support">Ongoing impact support</a>
            <a href="#bespoke-builds">Bespoke solutions and builds</a>
          </nav>
        </div>
      </header>

      <section
        id="ai"
        data-chapter="Report reviews"
        className="price-wrap price-compare"
        aria-labelledby="review-prices"
      >
        <div className="price-heading">
          <div>
            <h2 id="review-prices">Impact report reviews.</h2>
            <p>
              Start with a draft or a published PDF. See what stands up to
              scrutiny and what to improve.
            </p>
          </div>
          <MethodLogos design />
        </div>
        <div className="price-tiers">
          <section className="price-tier everyday">
            <h3>Free Snapshot</h3>
            <p className="price-amount">Free</p>
            <p className="price-unit">Social Impact Excellence</p>
            <p>
              See five pillar scores, strengths and practical ways to improve
              your report.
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
              Explore all five pillars, the Claims Code and The Impact Design
              Review with scores, source-linked evidence and practical edits.
            </p>
            <Link className="price-action" href="/reviews?from=pricing">
              Choose a saved report →
            </Link>
          </section>
          <section
            id="credits"
            className="price-session"
            data-chapter="Founding 50"
          >
            <Image
              src="/brand/marcus-warry.jpg"
              alt="Marcus Warry ACA"
              width={1122}
              height={1402}
              sizes="(max-width: 700px) 90vw, 22vw"
            />
            <div id="human">
              <p className="price-label">Founding 50</p>
              <h3>
                30 minutes with Marcus, <em>free.</em>
              </h3>
              <p>
                The first 50 eligible organisations to buy Ultimate AI for £29
                get one report session with Marcus Warry ACA at no extra cost.
              </p>
              <p>
                Standalone sessions will be <strong>£150</strong> after launch.
              </p>
              <Link href={founding50Path}>Explore Founding 50 →</Link>
            </div>
          </section>
        </div>
        <details id="advanced-ai" open>
          <summary>
            Advanced AI {prices && "· " + money(prices.suggested.advanced)} ·
            all three perspectives
          </summary>
          <p>
            Trace claims to sources, see where evidence is missing and get
            practical design edits. Ultimate AI goes further into context,
            conflicting evidence and alternative explanations.
          </p>
          <Link href="/reviews?from=pricing">
            See your Advanced AI price on a saved report →
          </Link>
        </details>
        <details id="meeting-calendar">
          <summary>What can I discuss with Marcus and how do I book?</summary>
          <p>
            Bring a draft to prioritise edits before publication, or a finished
            report to plan your next edition. Eligible organisations can request
            a time from their completed review in My Progress.
          </p>
          <a
            href={`mailto:${marcusReviewEmail}?subject=Standalone%20report%20session`}
          >
            Ask about a standalone session →
          </a>
        </details>
      </section>

      <section
        id="report-services"
        data-chapter="Report creation and design"
        className="price-wrap price-production"
      >
        <ReportProduction branding={<MethodLogos design />} />
      </section>

      <section
        id="human-support"
        data-chapter="Ongoing support"
        className="price-support"
      >
        <div className="price-wrap">
          <div className="price-heading">
            <div>
              <h2>Ongoing impact support.</h2>
              <p>
                Work with an impact professional throughout the year to set
                priorities, improve your evidence and make credible claims.
              </p>
            </div>
            <MethodLogos />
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
        className="price-project"
      >
        <div className="price-build-title">
          <Image
            src="/brand/the-ideas-shed.png"
            alt="The Ideas Shed"
            width={240}
            height={240}
            sizes="(max-width: 700px) 32vw, 190px"
          />
          <h2>Bespoke solutions and builds.</h2>
        </div>
        <div>
          <p className="price-project-fee">Get started for £50</p>
          <p>
            Bring a specific challenge to a creative kickoff with The Ideas
            Shed. The payment counts towards the agreed project total. Further
            work is scoped and quoted to fit the project.
          </p>
          <p>
            <a className="price-action" href={ideasShedKickoffUrl}>
              Book a £50 kickoff →
            </a>
          </p>
          <Link href={bespokeSolutionsPath}>Explore what we can build →</Link>
          <p>
            <Link href={aiConsultancyPath}>
              Explore AI strategy and consultancy →
            </Link>
          </p>
        </div>
      </section>

      <div id="purpose" className="price-purpose">
        <Link href="/impact">Our social mission and impact →</Link>
      </div>
    </article>
  );
}
