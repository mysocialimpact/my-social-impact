import type { Metadata } from "next";
import Link from "next/link";
import { ChapterMotion } from "@/components/chapter-motion";
import { PricingPreview } from "@/components/pricing-preview";
import { ReportCycle } from "@/components/report-cycle";
import { ReportExample } from "@/components/report-example";
import { ReportPerspectives } from "@/components/report-perspectives";
import { StartReportReview } from "@/components/start-report-review";
import { claimsCode, excellence } from "@/lib/impact-frameworks";
import "../homepage.css";
import "../positioning.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Impact Report Reviews",
  description:
    "Review a draft or published impact report. Explore evidence, reporting practice and design with free, complete AI and human-supported reviews.",
  alternates: { canonical: "/impact-report-reviews" },
};

export default function ImpactReportReviews() {
  return (
    <div className="campaign creative-home positioning-home report-reviews-page">
      <ChapterMotion />
      <header
        className="home-mast"
        id="introduction"
        aria-labelledby="director-title"
      >
        <div className="mast-spread">
          <div className="positioning-vision">
            <p className="chapter-label">
              My Impact Director · Available today
            </p>
            <h1 id="director-title">
              Impact report <span>reviews.</span>
            </h1>
            <p className="vision-purpose">
              See your evidence, reporting and design through a reader’s eyes.
            </p>
          </div>
          <div className="meet-proposition">
            <h2>
              Start with one <em>free review.</em>
            </h2>
            <p>
              Bring a draft you’re still editing or a finished report you want
              to assess afresh. Choose a Claims Code or Excellence review and
              see your first feedback before you sign in.
            </p>
            <StartReportReview />
            <Link className="positioning-text-link" href="#perspectives">
              Compare the three perspectives ↓
            </Link>
          </div>
        </div>
      </header>

      <section
        id="review-example"
        data-chapter="Example finding"
        className="review-studio"
      >
        <div className="campaign-width positioning-split">
          <div className="studio-heading" data-reveal>
            <p className="chapter-label">A finding you can act on</p>
            <h2>
              From the source <em>to the next edit.</em>
            </h2>
            <p>
              Follow a finding back to a public report. See how the evidence
              affects the wording and what a reader takes from the page.
            </p>
          </div>
          <ReportExample />
        </div>
      </section>

      <section
        id="perspectives"
        data-chapter="Three perspectives"
        className="review-studio positioning-paper"
      >
        <div className="campaign-width positioning-perspectives">
          <div className="studio-heading" data-reveal>
            <p className="chapter-label">One report, three questions</p>
            <h2>
              Claims. Practice. <em>Communication.</em>
            </h2>
            <p>
              A free account opens and saves the full findings for your chosen
              free perspective. Every complete paid review includes all three.
            </p>
          </div>
          <ReportPerspectives />
        </div>
      </section>

      <section
        id="report-scores"
        data-chapter="Scores and benchmarks"
        className="review-studio positioning-dark"
      >
        <div className="campaign-width positioning-split">
          <div className="studio-heading" data-reveal>
            <p className="chapter-label">Scoring and benchmarking</p>
            <h2>
              Understand <em>your score.</em>
            </h2>
            <p>
              Indicative scores are grounded in what your report demonstrates.
              Each review keeps its methodology version so you can understand
              what was assessed.
            </p>
            <Link href="/methodology#scoring">
              See the scoring and coverage rules →
            </Link>
          </div>
          <div className="positioning-editorial">
            <dl className="positioning-definitions">
              <div>
                <dt>Report review</dt>
                <dd>
                  Five pillars contribute up to 20 points each. Follow source
                  references and look for a practical edit. Scores depend on the
                  evidence and coverage that the report provides.
                </dd>
              </div>
              <div>
                <dt>Revisit your own work</dt>
                <dd>
                  Review a revised edition and compare the findings against the
                  same perspective and method. Look at what changed, as well as
                  the score.
                </dd>
              </div>
              <div>
                <dt>Peer benchmarking</dt>
                <dd>
                  Sector comparisons are in development. We’ll publish them only
                  where permissions, comparable methods and sample sizes support
                  a fair comparison.
                </dd>
              </div>
            </dl>
            <Link href="/impact#benchmarking">
              See the evidence milestone and safeguards →
            </Link>
          </div>
        </div>
      </section>

      <section
        id="reporting-journey"
        data-chapter="From draft to next edition"
        className="review-studio"
      >
        <div className="campaign-width positioning-split">
          <div className="studio-heading" data-reveal>
            <h2>
              Review, revise, <em>repeat.</em>
            </h2>
            <p>
              Keep saved feedback beside your draft. Use it when you plan the
              next edition, and take wider questions about decision-making or
              evidence into an organisational{" "}
              <Link href={excellence.path}>maturity assessment</Link>.
            </p>
            <p>
              The <Link href={claimsCode.path}>Social Impact Claims Code</Link>{" "}
              helps you make claims proportionate to the available evidence. A
              report review provides structured feedback. Professional assurance
              and verification require separate work.
            </p>
          </div>
          <ReportCycle />
        </div>
      </section>

      <PricingPreview />

      <section id="upload" data-chapter="Get started" className="review-studio">
        <div className="campaign-width positioning-split">
          <div className="studio-heading" data-reveal>
            <h2>
              Bring your <em>report.</em>
            </h2>
          </div>
          <div className="positioning-editorial">
            <p>Start straight away with a PDF up to 50 MB and 100 pages.</p>
            <StartReportReview />
            <div className="positioning-links">
              <Link href="/reviews">Open your saved reports →</Link>
              <Link href="/services/expert-review">
                Discuss a professional human review →
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
