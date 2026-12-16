import "./homepage.css";
import "./positioning.css";
import Link from "next/link";
import { Contact } from "@/components/contact";
import { ChapterMotion } from "@/components/chapter-motion";
import { ReportCycle } from "@/components/report-cycle";
import { ReportExample } from "@/components/report-example";
import { StartReportReview } from "@/components/start-report-review";
import {
  publicEvidenceMilestone,
  publicImpactEvidence,
} from "@/lib/impact-public";
import { claimsCode, excellence, starterPath } from "@/lib/impact-frameworks";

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
const audienceNeeds = [
  [
    "Charities and NGOs",
    "Show trustees, communities and supporters what changed, what you learned and where the evidence is strongest.",
    "",
  ],
  [
    "Social enterprises",
    "Connect your trading activity to the social purpose it serves.",
    "",
  ],
  [
    "B Corps",
    "Show how commitments about people and planet translate into decisions and practice.",
    "/for-b-corps",
  ],
  [
    "Corporates and brands",
    "Give sustainability and community claims the evidence readers need to understand them.",
    "",
  ],
  [
    "Investors and funders",
    "Use a consistent approach to review reports and help the organisations you back strengthen their evidence. Comparable portfolio benchmarks are a longer-term ambition.",
    "/for-funders",
  ],
] as const;

export default async function Home() {
  const impact = await publicImpactEvidence();

  return (
    <div className="campaign creative-home positioning-home">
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
              Imagine if every organisation had access to an{" "}
              <span>Impact Director.</span>
            </h1>
            <p className="vision-purpose">
              We make specialist impact intelligence, expertise and tools
              accessible to all.
            </p>
            <div
              className="hero-audiences"
              aria-label="Who My Impact Director is for"
            >
              <p>
                For organisations that make, manage, fund or invest in impact
              </p>
              <ul>
                {audiences.map((audience) => (
                  <li key={audience}>{audience}</li>
                ))}
              </ul>
            </div>
          </div>
          <div className="meet-proposition">
            <h2>
              Let’s start with your <em>impact report.</em>
            </h2>
            <p>
              Improve a draft or get a fresh assessment of a finished report.
              See what to strengthen and where evidence is thin.
            </p>
            <StartReportReview />
            <p className="meet-credit">
              Upload a PDF. See your first feedback before signing in.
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
        data-chapter="Report reviews"
        className="review-studio"
      >
        <div className="campaign-width positioning-split">
          <div className="studio-heading" data-reveal>
            <p className="chapter-label">Our first job</p>
            <h2>
              See what a review <em>can find.</em>
            </h2>
            <p>
              Trace a claim to its source and see how a small edit can change
              what a reader understands.
            </p>
            <Link id="how-it-works" href="/impact-report-reviews#perspectives">
              Explore the three review perspectives →
            </Link>
          </div>
          <ReportExample />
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
              A better report can start <em>a better conversation.</em>
            </h2>
            <p>
              A report shows how you define, deliver and measure impact.
              Improving it can reveal a missing baseline, a decision that needs
              clearer ownership or evidence worth collecting next. The review
              can only assess what the report shows.
            </p>
            <Link href="/impact-report-reviews#report-scores">
              From review findings to practical improvements →
            </Link>
          </div>
          <ReportCycle />
        </div>
      </section>

      <section
        id="impact-management"
        data-chapter="Impact management"
        className="review-studio"
      >
        <div className="campaign-width positioning-split">
          <div className="studio-heading" data-reveal>
            <p className="chapter-label">Our wider job</p>
            <h2>
              Make impact part of <em>how you manage.</em>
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
              We combine human expertise, AI and practical tools to strengthen
              the work of impact directors, leads and teams. We also help
              organisations that have no dedicated impact professional get
              started.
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
              The quality of your impact should never depend on what you can
              afford. Paid reviews and voluntary contributions help keep a first
              review accessible.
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

      <section
        id="audiences"
        data-chapter="Who it’s for"
        className="review-studio positioning-paper"
      >
        <div className="campaign-width positioning-split">
          <div className="studio-heading" data-reveal>
            <h2>
              Different organisations. <em>A shared ambition.</em>
            </h2>
          </div>
          <dl className="audience-ledger">
            {audienceNeeds.map(([name, copy, href]) => (
              <div key={name}>
                <dt>{href ? <Link href={href}>{name} →</Link> : name}</dt>
                <dd>{copy}</dd>
              </div>
            ))}
          </dl>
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
            <div className="positioning-links" id="intelligence">
              <Link href="/impact-report-reviews#intelligence">
                Compare AI-led and human-supported reviews →
              </Link>
              <Link href={claimsCode.path}>
                Read the Social Impact Claims Code →
              </Link>
            </div>
          </div>
        </div>
      </section>
      <Contact />
    </div>
  );
}
