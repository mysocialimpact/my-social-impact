import Link from "next/link";
import { Arrow } from "@/components/icons";
import { ImpactMeasurements } from "@/components/impact-measurements";
import { latestSnapshot } from "@/lib/impact";
import { sectors } from "@/lib/impact-definitions";
import "../homepage.css";
import "./impact.css";
export const revalidate = 60;
const socialTitle = "Better impact reports. Better evidence for everyone.";
const description =
  "Review your impact report for free and, if you choose, help build a better understanding of impact reporting across sectors.";
export const metadata = {
  title: "Our impact, in the open",
  description,
  alternates: { canonical: "/impact" },
  openGraph: {
    title: socialTitle,
    description,
    url: "/impact",
    images: ["/impact/share.png"],
  },
  twitter: {
    card: "summary_large_image",
    title: socialTitle,
    description,
    images: ["/impact/share.png"],
  },
};
const audiences = [
  "See what the evidence says about the organisations, programmes and investments you support. Use it to ask better questions about your portfolio.",
  "Show supporters and the people you serve where your work made a difference, and where the evidence is still thin.",
  "Substantiate social and environmental claims and make your reporting more useful. Our reviews are separate from B Corp certification.",
  "Understand, demonstrate and improve the change you create through enterprise.",
  "Bring evidence and accountability to the way you communicate social and environmental impact.",
];
const stages = [
  ["Access", "Make useful report analysis affordable and widely available."],
  [
    "Understanding",
    "Help organisations recognise strengths, gaps and opportunities.",
  ],
  [
    "Better evidence",
    "Encourage stronger measurement and more defensible claims.",
  ],
  [
    "Better decisions",
    "Bring evidence into strategy and day-to-day management.",
  ],
  [
    "Better impact",
    "Seek better outcomes for people, communities and the environment.",
  ],
];
function ReviewLink() {
  return (
    <Link className="button primary" href="/review">
      Review your impact report — free <Arrow />
    </Link>
  );
}
export default async function ImpactPage() {
  const snapshot = await latestSnapshot().catch(() => undefined);
  return (
    <div className="campaign creative-home impact-public">
      <header
        className="home-mast"
        id="introduction"
        data-chapter="Introduction"
      >
        <div className="mast-spread">
          <div className="meet-identity">
            <p className="chapter-label">MY IMPACT DIRECTOR / OUR IMPACT</p>
            <h1>
              IF IMPACT
              <br />
              MATTERS,
              <br />
              <span>PROVE IT.</span>
            </h1>
          </div>
          <div className="meet-proposition">
            <h2>
              Make impact as measurable, useful and accountable as financial
              performance.
            </h2>
            <p>
              We ask organisations to show their evidence. Here’s where we share
              ours.
            </p>
            <a className="impact-jump" href="#evidence">
              Explore our evidence ↓
            </a>
          </div>
        </div>
      </header>
      <section
        id="audiences"
        data-chapter="Who we serve"
        className="impact-section"
      >
        <div className="campaign-width">
          <p className="impact-kicker">Who we’re here for</p>
          <div className="impact-feature">
            <h2>{sectors[0]}</h2>
            <p>{audiences[0]}</p>
          </div>
          <div className="impact-audiences">
            {sectors.slice(1).map((s, i) => (
              <article key={s}>
                <h3>{s}</h3>
                <p>{audiences[i + 1]}</p>
              </article>
            ))}
          </div>
          <div className="impact-invite">
            <div>
              <h3>Your impact report can make a difference.</h3>
              <p>
                Discover what it demonstrates, where it can improve and how its
                evidence stands up to scrutiny. You can also choose to
                contribute anonymised assessment information.
              </p>
            </div>
            <ReviewLink />
          </div>
        </div>
      </section>
      <section
        id="purpose"
        data-chapter="Our purpose"
        className="impact-section impact-paper"
      >
        <div className="campaign-width">
          <p className="impact-kicker">Our theory of change</p>
          <h2>
            From access to <em>action.</em>
          </h2>
          <p className="impact-lead">
            Impact deserves the same attention as financial performance. Our
            ambition is to make evidence a part of everyday management, beyond
            the annual report.
          </p>
          <ol className="impact-chain">
            {stages.map(([name, copy]) => (
              <li key={name}>
                <h3>{name}</h3>
                <p>{copy}</p>
              </li>
            ))}
          </ol>
          <p>
            Platform activity tells us who takes the first steps. Better
            decisions and outcomes need follow-up evidence from organisations.
            This is the change we hope to see.
          </p>
          <a href="https://www.mysocialimpact.org/social-impact-excellence">
            Explore the Social Impact Excellence management methodology ↗
          </a>
        </div>
      </section>
      <section
        id="evidence"
        data-chapter="Public evidence"
        className="impact-section"
      >
        <div className="campaign-width">
          <p className="impact-kicker">
            Public evidence / Planned launch · 30 November 2026
          </p>
          <h2>
            Our impact. <em>In the open.</em>
          </h2>
          <p className="impact-lead">
            We’re at the beginning of our own journey. We’ll measure what we do,
            learn from the evidence and publish meaningful progress as the
            platform develops.
          </p>
          <ImpactMeasurements snapshot={snapshot} />
          <details className="impact-secondary">
            <summary>What we still need to measure</summary>
            <p>
              We need stronger coverage before publishing sector breakdowns,
              free versus paid assessment usage, return visits, feedback themes
              and engagement with recommendations. Contributions alone do not
              establish a paid assessment.
            </p>
            <p>
              Organisational improvements, partnerships and wider outcomes need
              documented follow-up. We’ll publish changes in reporting quality
              once we have comparable assessments and verified evidence.
            </p>
          </details>
        </div>
      </section>
      <section
        id="benchmarking"
        data-chapter="Benchmarks"
        className="impact-section impact-dark"
      >
        <div className="campaign-width impact-spread">
          <div>
            <p className="impact-kicker">Sector benchmarking</p>
            <h2>
              How does your report <em>compare?</em>
            </h2>
          </div>
          <div>
            <h3>Building our benchmark dataset.</h3>
            <p>
              We want to show the median and spread of scores among comparable
              reports, using the same framework, methodology version, report
              type and reporting period. Organisations can belong to several
              sectors.
            </p>
            <p>
              Each group needs at least 20 eligible, consented reports from
              independent organisations. We’ll withhold small or identifiable
              groups and review the evidence before publication.
            </p>
          </div>
        </div>
      </section>
      <section
        id="partnerships"
        data-chapter="SDG 17"
        className="impact-section"
      >
        <div className="campaign-width impact-spread">
          <div>
            <p className="impact-kicker">Sustainable Development Goals</p>
            <div className="impact-seventeen" aria-hidden="true">
              17<span>.</span>
            </div>
          </div>
          <div>
            <h2>Partnerships for the Goals.</h2>
            <p>
              Shared evidence can help partners understand what they achieve
              together. We want to explore how impact information might align
              with recognised statistical standards.
            </p>
            <p>
              Official indicators have precise scopes. Indicator 17.16.1
              concerns country-level reporting on development effectiveness.
              Indicator 17.17.1 concerns financial commitments to infrastructure
              partnerships. Our platform activity measures our own work.
            </p>
            <a href="https://sdgs.un.org/goals/goal17">
              Read the UN’s Goal 17 and indicators ↗
            </a>
          </div>
        </div>
      </section>
      <section
        id="follow-up"
        data-chapter="Follow-up"
        className="impact-section impact-paper"
      >
        <div className="campaign-width impact-spread">
          <h2>
            From better reports to <em>better evidence.</em>
          </h2>
          <div>
            <h3>In development</h3>
            <p>
              We want to revisit the same organisation’s reports, compare
              like-for-like assessments and check which recommendations were
              implemented. A score change needs context before anyone can
              attribute it to our support.
            </p>
            <p>
              We’re also planning discovery work on bringing the existing Social
              Impact Excellence management tools into My Impact Director.
            </p>
          </div>
        </div>
      </section>
      <section
        id="contribute"
        data-chapter="Take part"
        className="impact-section"
      >
        <div className="campaign-width impact-spread">
          <h2>
            Your report can help us <em>all learn.</em>
          </h2>
          <div>
            <p>
              Get practical insights into your report. With your separate
              permission, anonymised assessment information can also help
              organisations learn from one another. Your free review is
              available whatever you choose.
            </p>
            <ReviewLink />
            <p>
              <Link href="/account/research">
                Review or withdraw research permission →
              </Link>
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
