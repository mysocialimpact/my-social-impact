import { ArcadeFeature } from "@/components/arcade/feature";
import "./homepage.css";
import { Contact } from "@/components/contact";
import { Arrow } from "@/components/icons";
import Image from "next/image";
import Link from "next/link";
import { PricingPreview } from "@/components/pricing-preview";
import { ChapterMotion } from "@/components/chapter-motion";

export const dynamic = "force-dynamic";
import { perspectives, freeProposition } from "@/lib/review-proposition";

export default function Home() {
  return (
    <div className="campaign creative-home">
      <ChapterMotion />
      <header
        id="introduction"
        data-chapter="Introduction"
        className="home-mast"
        aria-labelledby="director-title"
      >
        <div className="mast-spread">
          <div className="meet-identity">
            <p className="chapter-label">
              My Social Impact · A social enterprise
            </p>
            <h1 id="director-title">
              MY IMPACT
              <br />
              <span>DIRECTOR.</span>
            </h1>
            <p className="meet-signature">
              Human-led. <em>AI-powered.</em>{" "}
              <span>Accessible to everyone.</span>
            </p>
          </div>
          <div className="meet-proposition">
            <h2>
              Better reporting. Better understanding. <em>Greater impact.</em>
            </h2>
            <p>{freeProposition} Paid reviews keep that first look free.</p>
            <Link className="button primary" href="/review">
              Review my report for free <Arrow />
            </Link>
            <nav
              className="mission-links"
              aria-label="Explore the report review"
            >
              <a href="#how-it-works">The three perspectives ↓</a>
              <Link href="/pricing">Compare intelligence levels →</Link>
            </nav>
          </div>
        </div>
      </header>
      <section
        id="first-job"
        data-chapter="Free review"
        className="review-studio"
        aria-labelledby="first-job-title"
      >
        <div className="campaign-width free-spread">
          <div className="studio-heading" data-reveal>
            <div>
              <p className="chapter-label">How it works</p>
              <h2 id="first-job-title">
                One report. Three perspectives. <em>The complete picture.</em>
              </h2>
            </div>
            <p>
              Start with the question that matters most to your team. Add the
              other perspectives when you need to decide where to focus next.
            </p>
          </div>
          <div className="studio-upload">
            <div className="homepage-review-invitation" id="upload">
              <p className="eyebrow">Free snapshot</p>
              <h3>
                What does your <em>report show?</em>
              </h3>
              <p>
                Upload a PDF. Choose the Claims Code to examine your claims or
                Social Impact Excellence to see how well you report on your
                work.
              </p>
              <Link className="button primary" href="/review">
                Review my report for free <Arrow />
              </Link>
              <p className="fine-print">
                A concise assessment, with no obligation to upgrade.
              </p>
            </div>
          </div>
          <div className="studio-perspectives" id="how-it-works">
            <h3>What we examine</h3>
            {perspectives.map((f) => (
              <article className="studio-framework" key={f.id}>
                <Image
                  src={`/brand/${f.logo}`}
                  alt={f.name}
                  width={104}
                  height={104}
                />
                <div>
                  <p className="perspective-access">
                    {f.id === "report"
                      ? "Included in complete reviews"
                      : "Available as your free snapshot"}
                  </p>
                  <h4>{f.name}</h4>
                  <p className="framework-question">{f.question}</p>
                  <p className="framework-pillars">{f.pillars}</p>
                  <details className="assessment-method">
                    <summary>How this assessment works</summary>
                    <div>
                      <p>{f.explanation}</p>
                      <p>
                        Indicative scores, source references and practical
                        improvements. These reviews do not independently verify
                        your organisation’s impact.
                      </p>
                      <a href={f.href}>{f.link} →</a>
                    </div>
                  </details>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section
        className="home-intelligence-statement"
        id="our-intelligence"
        data-chapter="Intelligence"
        aria-labelledby="intelligence-statement-title"
      >
        <div className="campaign-width" data-reveal>
          <h2 id="intelligence-statement-title">
            Good intelligence informs. <em>Human intelligence transforms.</em>
          </h2>
          <p>
            Charities, B Corps and social enterprises should be able to improve
            their reporting whatever their budget. Paid reviews and voluntary
            contributions fund free access and help us develop better methods
            and benchmarks.
          </p>
          <nav className="mission-links" aria-label="Our work">
            <Link href="/impact">Our social mission →</Link>
            <Link href="/methodology">How we assess reports →</Link>
          </nav>
        </div>
      </section>
      <ArcadeFeature />
      <PricingPreview />
      <Contact />
    </div>
  );
}
