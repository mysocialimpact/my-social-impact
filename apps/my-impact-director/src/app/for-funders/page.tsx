import Link from "next/link";
import { PageHero } from "@/components/page-hero";
import "./funders.css";

const title = "Impact reporting for funders and investors";
const description =
  "Use the impact reports your grantees and investees already write. Try an AI review of one report, then discuss a small, opt-in portfolio pilot.";

export const metadata = {
  title,
  description,
  alternates: { canonical: "/for-funders" },
  openGraph: { title, description, url: "/for-funders" },
};

export default function ForFunders() {
  return (
    <div className="for-funders">
      <PageHero labelledBy="funders-title">
        <div>
          <p className="eyebrow">For funders and impact investors</p>
          <h1 id="funders-title">
            Better evidence from the reports <em>you already receive.</em>
          </h1>
        </div>
        <div className="hero-copy">
          <p>
            When a grantee or investee sends a report, where does the evidence
            support the story? Start with one PDF and give the team useful
            feedback without asking them to fill in another reporting template.
          </p>
          <Link className="button primary" href="/review">
            Try a single-report review
          </Link>
        </div>
      </PageHero>
      <section className="funder-spread" aria-labelledby="single-report">
        <div>
          <p className="eyebrow">Available in beta</p>
          <h2 id="single-report">Start with one report.</h2>
          <p>
            Choose a public impact report or one you have permission to upload.
            Sign in to review it. The AI reads the document and returns feedback
            you can discuss with its authors.
          </p>
          <Link className="text-link" href="/methodology">
            Read the assessment methodology →
          </Link>
        </div>
        <dl className="funder-questions">
          <dt>What does the report evidence?</dt>
          <dd>
            Find the claims that have supporting evidence. For example, a
            training register can show who attended.
          </dd>
          <dt>What needs clarification?</dt>
          <dd>
            If the report says skills improved, look for how the team measured
            that change and whose experience they heard.
          </dd>
          <dt>What could the team improve?</dt>
          <dd>
            Use specific suggestions to decide together what to explain, collect
            or present differently next time.
          </dd>
        </dl>
      </section>
      <section
        className="funder-spread funder-pilot"
        aria-labelledby="portfolio-pilot"
      >
        <div>
          <p className="eyebrow">Proposed portfolio pilot</p>
          <h2 id="portfolio-pilot">
            Work with three to five willing organisations.
          </h2>
          <Link className="button primary" href="/about#contact">
            Discuss a pilot with Marcus
          </Link>
        </div>
        <div>
          <p>
            After the first review, invite a small group to opt in. Each
            organisation chooses a report and decides which feedback to share.
            Together, explore recurring evidence gaps and agree one improvement
            each team can use.
          </p>
          <p>
            Portfolio summaries and cohort comparisons are proposals. Any future
            benchmark needs at least 50 eligible reports, appropriate
            permissions and comparable groups large enough to protect
            participants.
          </p>
          <p>
            The review assesses what a document shows. Outcome verification and
            investment due diligence need separate work. Funding decisions stay
            with your team.
          </p>
        </div>
      </section>
    </div>
  );
}
