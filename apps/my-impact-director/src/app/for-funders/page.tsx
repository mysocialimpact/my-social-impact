import Link from "next/link";
import { PageHero } from "@/components/page-hero";
import { funderReviewEntry } from "@/lib/funder-journey";
import "./funders.css";

const title = "Impact reporting for funders and investors";
const description =
  "Try a free AI review of a portfolio company, grantee or funded project report. Discuss the findings and the measurement support your teams need with Marcus.";
const giin = "https://thegiin.org/publication/research/";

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
            Choose a draft or published report you have permission to share from
            a portfolio company, grantee or funded project. See what the AI
            finds, then discuss the evidence with its authors without asking
            them to fill in another template.
          </p>
          <Link className="button primary" href={funderReviewEntry}>
            Try a free report snapshot
          </Link>
          <a className="funder-hero-talk" href="#talk">
            Arrange a 30-minute chat with Marcus ↓
          </a>
        </div>
      </PageHero>
      <section
        className="funder-spread funder-evidence"
        aria-labelledby="market-evidence"
      >
        <div>
          <p className="eyebrow">The scale of impact investing</p>
          <h2 id="market-evidence">
            <span>US$1.76 trillion</span> managed worldwide.
          </h2>
          <p>
            The Global Impact Investing Network (GIIN) published this estimate
            of worldwide impact investing assets under management in October
            2026. Its October 2024 estimate was US$1.571 trillion. Both figures
            describe investment capital. Evidence of what changed for people or
            the environment comes from the work itself.
          </p>
          <p className="funder-sources">
            <a href={giin + "state-of-the-market-2026/"}>
              GIIN 2026 market report
            </a>
            <a href={giin + "sizing-the-impact-investing-market-2024/"}>
              GIIN 2024 market estimate
            </a>
          </p>
        </div>
        <div className="funder-evidence-note">
          <h3>What would you fund to get better evidence?</h3>
          <p>
            The GIIN’s research on impact measurement asks which data can be
            compared, where local context matters and who pays to collect it. A
            funder reading several reports needs to understand how each team
            reached its conclusions.
          </p>
          <p>
            If a project lists 80 trainees, attendance records can show
            delivery. To learn whether people used those skills afterwards, the
            team might need time and funding for follow-up interviews.
          </p>
          <a
            className="text-link"
            href={
              giin +
              "data-direction-and-decisions-what-we-know-about-measuring-and-managing-impact-performance/"
            }
          >
            Read the GIIN’s research on impact evidence →
          </a>
        </div>
      </section>
      <section className="funder-spread" aria-labelledby="single-report">
        <div>
          <p className="eyebrow">Available in beta</p>
          <h2 id="single-report">Start with one report.</h2>
          <p>
            Upload a public PDF, or one you have permission to share, and choose
            a free review of its claims or reporting practice. See the first
            feedback before signing in, then save the findings and use them to
            prepare your next conversation.
          </p>
          <Link className="text-link" href="/impact-report-reviews">
            Explore the report review service →
          </Link>
        </div>
        <dl className="funder-questions">
          <dt>Distinguish delivery from change.</dt>
          <dd>
            Which claims describe what the team did? Which show a change for the
            people or places it serves?
          </dd>
          <dt>Spot gaps in the evidence.</dt>
          <dd>
            Look for missing baselines, unclear time periods or people whose
            experience is absent. Ask the authors what they already know.
          </dd>
          <dt>Agree what measurement support to fund.</dt>
          <dd>
            Choose one gap that matters to the next decision. Work with the team
            to agree what evidence would help and what it would cost to collect.
          </dd>
        </dl>
      </section>
      <section
        id="talk"
        className="funder-spread funder-talk"
        aria-labelledby="talk-title"
      >
        <div>
          <p className="eyebrow">Discuss your results</p>
          <h2 id="talk-title">Bring one finding to Marcus.</h2>
          <p>
            Email Marcus to arrange a 30-minute conversation about a question
            the review raised. Share only what you have permission to discuss.
          </p>
          <div className="funder-actions">
            <a
              className="button primary"
              href="mailto:marcus@mysocialimpact.org?subject=30-minute%20funder%20chat"
            >
              Email Marcus to find a time
            </a>
          </div>
        </div>
        <div id="portfolio-pilot">
          <h3>Explore an opt-in portfolio pilot</h3>
          <p>
            If the first review helps, invite three to five willing
            organisations to try it. Each chooses a report and decides which
            feedback to share. Repeated use of the same frameworks can help you
            ask more consistent questions across a portfolio and decide where
            measurement support would make the most difference.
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
