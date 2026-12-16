import type { Metadata } from "next";
import Link from "next/link";
import { ChapterMotion } from "@/components/chapter-motion";
import { PricingPreview } from "@/components/pricing-preview";
import { ReportCycle } from "@/components/report-cycle";
import { ReportExample } from "@/components/report-example";
import { ReportScoreExample } from "@/components/report-score-example";
import { ReviewUpgradeExample } from "@/components/review-upgrade-example";
import { ReportProduction } from "@/components/report-production";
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
        id="perspectives"
        data-chapter="Three assessments"
        className="review-studio report-assessments"
      >
        <div className="campaign-width">
          <div className="studio-heading assessment-heading" data-reveal>
            <div>
              <p className="chapter-label">One report, three questions</p>
              <h2>
                Claims. Practice. <em>Communication.</em>
              </h2>
            </div>
            <p>
              Choose Claims Code or Social Impact Excellence for your free
              snapshot. A free account opens and saves the full findings for
              that choice. Every paid review assesses all three.
            </p>
          </div>
          <ReportPerspectives />
        </div>
      </section>

      <section
        id="review-example"
        data-chapter="Example findings"
        className="review-studio positioning-dark review-workbench"
      >
        <div className="campaign-width">
          <div className="studio-heading assessment-heading" data-reveal>
            <div>
              <p className="chapter-label">A finding you can act on</p>
              <h2>
                From the source <em>to the next edit.</em>
              </h2>
            </div>
            <p>
              See how a reviewer traces a finding back to the evidence and
              turns it into a practical edit.
            </p>
          </div>
          <ReportExample />
          <details className="deeper-finding">
            <summary>What does a deeper AI review add?</summary>
            <ReviewUpgradeExample framework="claims" />
          </details>
        </div>
      </section>

      <section
        id="report-scores"
        data-chapter="Scores and benchmarks"
        className="review-studio positioning-paper review-workbench"
      >
        <div className="campaign-width">
          <div className="studio-heading assessment-heading" data-reveal>
            <div>
              <p className="chapter-label">Scoring and benchmarking</p>
              <h2>
                Understand <em>your score.</em>
              </h2>
            </div>
            <p>
              Compare drafts using the same perspective and method. Your
              review keeps its methodology version. Where there’s too little
              evidence, the assessment may leave an area unscored.
            </p>
          </div>
          <ReportScoreExample />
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
      <section id="report-production" data-chapter="Create or digitise" className="review-studio positioning-paper">
        <div className="campaign-width"><ReportProduction /></div>
      </section>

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
