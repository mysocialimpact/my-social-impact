import type { Metadata } from "next";
import Link from "next/link";
import { ChapterMotion } from "@/components/chapter-motion";
import { PricingPreview } from "@/components/pricing-preview";
import { ReportCycle } from "@/components/report-cycle";
import { ReportExample } from "@/components/report-example";
import { ReportScoreExample } from "@/components/report-score-example";
import { ReviewUpgradeExample } from "@/components/review-upgrade-example";
import { ReportProduction } from "@/components/report-production";
import { ReportPath } from "@/components/snapshot-path";
import { ReportPerspectives } from "@/components/report-perspectives";
import { festiveChallenge } from "@/lib/challenge-season";
import { Snowfall } from "@/components/snowfall";
import { regions } from "@/lib/challenge-regions";
import { Intake } from "@/components/intake";
import { ready } from "@/lib/reviews";
import "../review/first-review.css";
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

const audienceExamples = {
  charities: {
    title: "Charities and NGOs",
    example:
      "Your report says a youth programme improved confidence. Show how many young people answered the survey, when they responded and what their answers can support.",
    action: "Get a free Social Impact Excellence Snapshot",
    href: "/review",
  },
  corporates: {
    title: "Corporates and brands",
    example:
      "Your volunteering report counts hours donated. A review helps you distinguish that delivery figure from evidence about what changed for the community partner.",
    action: "Review your report for free",
    href: "/review",
  },
  practitioners: {
    title: "Impact professionals",
    example:
      "A review finds that outcome figures lack a respondent base. Use the Data pillar to check whether your team has a repeatable way to capture and report that information.",
    action: "Assess your impact maturity",
    href: "/social-impact-excellence",
  },
};
export default async function ImpactReportReviews({
  searchParams,
}: {
  searchParams: Promise<{ audience?: string }>;
}) {
  const festive = festiveChallenge();
  const { audience } = await searchParams;
  const example =
    audience && Object.hasOwn(audienceExamples, audience)
      ? audienceExamples[audience as keyof typeof audienceExamples]
      : null;
  return (
    <div className="campaign creative-home positioning-home report-reviews-page">
      <ChapterMotion />
      <header
        className="home-mast"
        id="introduction"
        aria-labelledby="director-title"
      >
        {festive && <Snowfall />}
        <div className="mast-spread">
          <div className="positioning-vision">
            <p className="chapter-label">Report Reviews</p>
            <h1 id="director-title">
              Your Impact Director’s first job?{" "}
              <span>A better impact report.</span>
            </h1>
            <Link className="report-challenge-link" href={regions.uk.path}>
              {regions.uk.name} · Join free →
            </Link>
          </div>
          <div className="meet-proposition report-hero-intake">
            <h2>
              {festive
                ? "Unwrap your score. For free."
                : "Start with a free review."}
            </h2>
            <p>
              Add a file or report link for your free Social Impact Excellence
              Snapshot. No purchase needed.
            </p>
            <Intake enabled={ready()} hero festive={festive} />
            <Link className="positioning-text-link" href="#perspectives">
              Compare the three perspectives ↓
            </Link>
          </div>
        </div>
      </header>

      {example && (
        <section
          id="audience-example"
          className="campaign-width review-journey-example"
        >
          <p className="chapter-label">{example.title}</p>
          <h2>A first step for your team.</h2>
          <p>{example.example}</p>
          <Link className="button primary" href={example.href}>
            {example.action} →
          </Link>
          {audience === "charities" && (
            <p className="report-example-link">
              <a href="#report-production">
                Turn your evidence into an interactive report ↓
              </a>
            </p>
          )}
        </section>
      )}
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
                Practice. Claims. <em>Communication.</em>
              </h2>
            </div>
            <p>
              Human-led. AI-powered. Start with a free Social Impact Excellence
              Snapshot. Ultimate AI (£29) includes the full Excellence
              assessment, the Claims Code and The Impact Design Review. Eligible
              Founding 50 customers who buy Ultimate AI for £29 also receive a
              30-minute professional review, normally £150.
            </p>
          </div>
          <ReportPerspectives />
          <aside className="review-journey-example">
            <h3>Join an Impact Challenge</h3>
            <p>
              B Corps, social enterprises, charities and NGOs can help build a
              benchmark. Choose{" "}
              <Link href="/great-british-impact-challenge">
                the UK challenge
              </Link>{" "}
              or{" "}
              <Link href="/great-african-impact-challenge">
                the African challenge
              </Link>
              .
            </p>
          </aside>
          <aside className="review-journey-example">
            <h3>Why start with Social Impact Excellence?</h3>
            <p>
              My Social Impact’s flagship methodology makes impact a management
              discipline. A report shows how you use evidence to make decisions.
              It can also leave good practice out. Take the next step to explore
              how your organisation works.
            </p>
            <ReportPath />
          </aside>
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
              See how a reviewer traces a finding back to the evidence and turns
              it into a practical edit.
            </p>
          </div>
          <ReportExample />
          <aside className="review-journey-example">
            <p className="chapter-label">From a report to better practice</p>
            <h3>Could your team explain the figure next time?</h3>
            <p>
              <strong>Finding.</strong> A survey result gives a percentage
              without saying how many people responded.
            </p>
            <p>
              <strong>Data pillar question.</strong> How consistently does your
              organisation check the quality of the data it relies on?
            </p>
            <p>
              <strong>Next step.</strong> Ask your evaluation lead to record the
              cohort, respondent count and date beside each headline result.
              Check one result against its source before publication.
            </p>
            <Link href="/social-impact-excellence">
              Explore the five pillars in the Impact Maturity Assessment →
            </Link>
          </aside>
          <details className="deeper-finding">
            <summary>What does a deeper AI review add?</summary>
            <ReviewUpgradeExample framework="excellence" />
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
              Compare drafts using the same perspective and method. Your review
              keeps its methodology version. Where there’s too little evidence,
              the assessment may leave an area unscored.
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
      <section
        id="report-production"
        data-chapter="Create or digitise"
        className="review-studio positioning-paper"
      >
        <div className="campaign-width">
          <ReportProduction demo />
        </div>
      </section>

      <section className="review-studio">
        <div className="campaign-width director-report-links">
          <a className="button primary" href="#upload">
            Review your report for free ↑
          </a>
          <Link href="/reviews">Open My Progress →</Link>
          <Link href="/services/expert-review">
            Discuss a professional human review →
          </Link>
        </div>
      </section>
    </div>
  );
}
