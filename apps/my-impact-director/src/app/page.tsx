import "./homepage.css";
import "./positioning.css";
import Link from "next/link";
import { bespokeSolutionsPath, designReviewPath, ongoingSupportPath } from "@/lib/service-journeys";
import { Contact } from "@/components/contact";
import { ChapterMotion } from "@/components/chapter-motion";
import { PricingPreview } from "@/components/pricing-preview";
import { ReportPerspectives } from "@/components/report-perspectives";
import { ReportCycle } from "@/components/report-cycle";
import { ReportScoreExample } from "@/components/report-score-example";
import { ReportExample } from "@/components/report-example";
import { StartReportReview } from "@/components/start-report-review";
import {
  publicEvidenceMilestone,
  publicImpactEvidence,
} from "@/lib/impact-public";
import { excellence, starterPath } from "@/lib/impact-frameworks";

export const revalidate = 60;

const audiences = [
  "Charities",
  "NGOs",
  "Social enterprises",
  "B Corps",
  "Corporates",
  "Brands",
  "Investors",
  "Funders",
];
export default async function Home() {
  const impact = await publicImpactEvidence();

  return (
    <div className="campaign creative-home positioning-home report-focused-home">
      <ChapterMotion />
      <header
        id="introduction"
        className="home-mast"
        aria-labelledby="director-title"
      >
        <div className="mast-spread">
          <div className="positioning-vision">
            <p className="chapter-label">
              My Impact Director · A social enterprise
            </p>
            <h1 id="director-title">
              Imagine a world where everyone had an{" "}
              <span>Impact Director.</span>
            </h1>
            <p className="vision-signature">
              Human-led. <em>AI-powered.</em> Accessible to everyone.
            </p>
            <p className="vision-purpose">
              We strengthen existing impact teams and bring specialist expertise
              to organisations without one.
            </p>
            <div
              id="audiences"
              className="hero-audiences"
              aria-label="Who My Impact Director is for"
            >
              <ul>
                {audiences.map((audience) => (
                  <li key={audience}>
                    {audience === "B Corps" ? (
                      <Link href="/for-b-corps">{audience}</Link>
                    ) : audience === "Investors" || audience === "Funders" ? (
                      <Link href="/for-funders">{audience}</Link>
                    ) : (
                      audience
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="meet-proposition">
            <h2>
              Your Impact Director’s first job?{" "}
              <em>Helping you improve your impact report.</em>
            </h2>
            <StartReportReview />
            <p className="meet-credit">
              Upload a draft or finished PDF. See your first feedback before signing in.
            </p>
            <Link
              className="positioning-text-link"
              href="/impact-report-reviews"
            >
              How report reviews work →
            </Link>
          </div>
        </div>
      </header>

      <section
        id="first-job"
        data-chapter="Three assessments"
        className="review-studio report-assessments"
        aria-labelledby="how-it-works"
      >
        <div className="campaign-width">
          <div className="studio-heading assessment-heading" data-reveal>
            <div>
              <p className="chapter-label">How we review your report</p>
              <h2 id="how-it-works">
                One report. <em>Three perspectives.</em>
              </h2>
            </div>
            <p>
              Choose Claims Code or Social Impact Excellence for your free
              review. Every paid review includes all three perspectives.
            </p>
          </div>
          <ReportPerspectives />
        </div>
      </section>

      <section
        id="review-example"
        data-chapter="Explore a review"
        className="review-studio positioning-dark review-workbench"
      >
        <div className="campaign-width">
          <div className="studio-heading assessment-heading" data-reveal>
            <div>
              <p className="chapter-label">Inside a review</p>
              <h2>
                See what you <em>could change.</em>
              </h2>
            </div>
            <p>
              Explore findings from a published report. Follow them to the
              source and see what you could do next.
            </p>
          </div>
          <ReportExample />
          <ReportScoreExample anchor="report-scores" />
          <Link className="workbench-link" href="/impact-report-reviews">
            Explore the full review experience →
          </Link>
        </div>
      </section>

      <section
        id="reporting-journey"
        data-chapter="Reporting journey"
        className="review-studio positioning-paper"
      >
        <div className="campaign-width positioning-split">
          <div className="studio-heading" data-reveal>
            <p className="chapter-label">Why start here?</p>
            <h2>
              A better report. <em>Every time.</em>
            </h2>
            <p>
              Bring the draft you have today. Keep your saved findings beside
              you as you revise, then revisit them when you plan your next
              edition. A better report can also reveal what evidence is worth
              collecting next.
            </p>
            <Link href="/impact-report-reviews#report-scores">
              From review findings to practical improvements →
            </Link>
          </div>
          <ReportCycle />
        </div>
      </section>

      <PricingPreview />

      <section id="put-it-to-work" data-chapter="Put it to work" className="review-studio positioning-paper">
        <div className="campaign-width positioning-split">
          <div className="studio-heading" data-reveal>
            <p className="chapter-label">Work with us</p>
            <h2>Beyond assessment. <em>From insight to action.</em></h2>
          </div>
          <div className="positioning-editorial">
            <p>
              Review and improve your report today. When you’re ready, our
              specialists can help you create or digitise it, strengthen how you
              manage impact or build a tool around a challenge your team faces.
            </p>
            <div className="positioning-links">
              <Link href="/impact-report-reviews#report-production">Create or digitise a report →</Link>
              <Link href={designReviewPath}>Design and communications →</Link>
              <Link href={ongoingSupportPath}>Ongoing impact support →</Link>
              <Link href={bespokeSolutionsPath}>Bespoke solutions and builds →</Link>
            </div>
          </div>
        </div>
      </section>

      <Contact />

      <section
        id="impact-management"
        data-chapter="Impact management"
        className="review-studio"
      >
        <div className="campaign-width positioning-split">
          <div className="studio-heading" data-reveal>
            <p className="chapter-label">Our wider job</p>
            <h2>
              Beyond your <em>impact report.</em>
            </h2>
          </div>
          <div className="positioning-editorial">
            <p>
              <strong>
                Social Impact Excellence defines what good looks like. My Impact
                Director helps organisations achieve it.
              </strong>
            </p>
            <p>
              Your report offers a window into how you define, make, manage and
              measure impact. The full Social Impact Excellence maturity
              assessment looks further, helping your team embed impact in how
              it works and decide what to improve next.
            </p>
            <div className="positioning-links">
              <Link href={excellence.path}>
                Explore Social Impact Excellence →
              </Link>
              <Link href={starterPath}>Build on your team’s expertise →</Link>
              <Link href="/beyond-the-report">
                Explore The Future of Impact →
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section
        id="our-intelligence"
        data-chapter="Our impact"
        className="review-studio positioning-dark"
      >
        <div className="campaign-width positioning-split">
          <div className="studio-heading" data-reveal>
            <p className="chapter-label">Our impact</p>
            <h2>
              Expertise should be <em>within reach.</em>
            </h2>
            <p>
              Every organisation that takes part helps us improve how impact
              is defined, made, managed, measured and reported. Paid reviews
              and voluntary contributions help keep a first review accessible.
            </p>
            <Link href="/impact">See our mission, measures and progress →</Link>
          </div>
          <div className="positioning-benchmark">
            <p className="eyebrow">Founding 50 · First evidence milestone</p>
            {impact.status === "published" ? (
              <p className="positioning-milestone">
                <strong>
                  {impact.snapshot?.measurements.reports.toLocaleString(
                    "en-GB",
                  )}
                </strong>
                <span>distinct eligible customer reports assessed</span>
              </p>
            ) : (
              <p className="positioning-milestone">
                <strong>{publicEvidenceMilestone}</strong>
                <span>
                  eligible reports for our first public evidence snapshot
                </span>
              </p>
            )}
            <p>
              Useful peer benchmarks need voluntary permission, comparable
              reports and groups large enough to protect participants.
            </p>
            <Link href="/impact#benchmarking">
              How we’ll make comparisons responsibly →
            </Link>
          </div>
        </div>
      </section>

      <section className="review-studio" id="upload" data-chapter="Get started">
        <div className="campaign-width positioning-split">
          <div className="studio-heading" data-reveal>
            <h2>
              Bring your <em>report.</em>
            </h2>
          </div>
          <div className="positioning-editorial">
            <p>
              Start with one free review. Follow the findings to their sources
              and decide what to change.
            </p>
            <StartReportReview />

          </div>
        </div>
      </section>
    </div>
  );
}
