import { mission } from "@/lib/review-proposition";
import Image from "next/image";
import Link from "next/link";
import { Arrow } from "@/components/icons";
import { ImpactMeasurements } from "@/components/impact-measurements";
import { latestSnapshot } from "@/lib/impact";
import { sectors } from "@/lib/impact-definitions";
import "../homepage.css";
import "./impact.css";
export const revalidate = 60;
const publicEvidenceMilestone = 50;
const socialTitle = mission;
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
const audienceCopy = [
  "Understand the difference your funding makes.",
  "Show supporters what changed.",
  "Substantiate your impact claims.",
  "Track the change your enterprise creates.",
  "Evidence your public commitments.",
];
const excellenceUrl = "https://www.mysocialimpact.org/social-impact-excellence";
const methods = [
  {
    name: "Social Impact Claims Code",
    logo: "claims-code.png",
    question: "Can your impact claims be trusted?",
    copy: "We examine evidence, proportion, transparency, balance and learning.",
    href: "https://www.mysocialimpact.org/social-impact-claims-code",
  },
  {
    name: "Social Impact Excellence",
    logo: "excellence.png",
    question: "What does your report reveal about how you manage impact?",
    copy: "We look for evidence of purpose, leadership, data, delivery and communications. The assessment is limited to what your report demonstrates.",
    href: excellenceUrl,
  },
];
export default async function ImpactPage() {
  const snapshot = await latestSnapshot().catch(() => undefined);
  const verifiedReports = snapshot?.measurements.reports;
  const showPublicEvidence =
    typeof verifiedReports === "number" &&
    Number.isSafeInteger(verifiedReports) &&
    verifiedReports >= publicEvidenceMilestone;
  return (
    <div className="campaign creative-home impact-public">
      <header
        id="introduction"
        data-chapter="Our mission"
        className="home-mast"
      >
        <div className="mast-spread">
          <div className="meet-identity">
            <p className="chapter-label">My Impact Director / Our mission</p>
            <h1>
              Better reporting. Better understanding.{" "}
              <span>Greater impact.</span>
            </h1>
          </div>
          <div className="meet-proposition">
            <p className="mission-origin">
              A social enterprise initiative from{" "}
              <a href="https://www.mysocialimpact.org">My Social Impact</a>.
            </p>
            <p>
              A free snapshot puts reporting intelligence within reach of every
              charity, B Corp and social enterprise. Paid reviews and voluntary
              contributions help fund that access and our work on meaningful
              sector benchmarks.
            </p>
            <a className="impact-jump" href="#evidence">
              See our evidence ↓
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
          <h2>
            Impact reporting is <em>for everyone.</em>
          </h2>
          <div className="impact-feature">
            <h3>
              <Link href="/for-funders">{sectors[0]} →</Link>
            </h3>
            <p>{audienceCopy[0]}</p>
          </div>
          <div className="impact-audiences">
            {sectors.slice(1).map((s, i) => (
              <article key={s}>
                <h3>{s}</h3>
                <p>{audienceCopy[i + 1]}</p>
              </article>
            ))}
          </div>
          <Link className="button primary" href="/review">
            Review your impact report — free <Arrow />
          </Link>
        </div>
      </section>

      <section
        id="partnerships"
        data-chapter="SDG 17"
        className="impact-section impact-paper"
      >
        <div className="campaign-width goal-spread">
          <div className="goal-art">
            {/* Original English UN web artwork distributed by ITU Project Resilience:
                github.com/Project-Resilience/platform/blob/7b6ae4393a2ed77109642f4a6c2b257e4a078d09/images/sdgs/E-WEB-Goal-17.png */}
            <Image
              src="/impact/E-WEB-Goal-17.png"
              width={1500}
              height={1500}
              unoptimized
              alt="United Nations Sustainable Development Goal 17 — Partnerships for the Goals"
            />
            <a href="https://www.un.org/sustainabledevelopment/globalpartnerships/">
              Explore UN Goal 17 <Arrow diagonal />
            </a>
          </div>
          <div>
            <p className="impact-kicker">SDG 17 — Partnerships for the Goals</p>
            <h2>
              Better evidence. <em>Stronger partnerships.</em>
            </h2>
            <p>
              We’re exploring how shared evidence can strengthen collaboration
              and contribute to SDG 17.
            </p>
            <div className="goal-invite">
              <h3>Your impact report can help us make a difference, too.</h3>
              <p>
                Your review is free. Choose whether anonymised insights
                contribute to cross-sector research.
              </p>
              <Link className="button primary" href="/review">
                Review your report. Help us learn. <Arrow />
              </Link>
            </div>
            <details className="goal-credit">
              <summary>About the UN artwork</summary>
              <p>
                The content of this publication has not been approved by the
                United Nations and does not reflect the views of the United
                Nations or its officials or Member States.
              </p>
              <a href="https://www.un.org/sustainabledevelopment/news/communications-material/">
                UN communications materials <Arrow diagonal />
              </a>
            </details>
          </div>
        </div>
      </section>

      <section
        id="purpose"
        data-chapter="Our approach"
        className="impact-section"
      >
        <div className="campaign-width">
          <p className="impact-kicker">Our approach</p>
          <h2>
            What does the <em>evidence say?</em>
          </h2>
          <p>
            Choose either of these My Social Impact frameworks for your free
            snapshot.
          </p>
          <div className="impact-methods">
            {methods.map((m, i) => (
              <article key={m.name}>
                <div className="method-source">
                  <Image
                    src={"/brand/" + m.logo}
                    width={84}
                    height={84}
                    sizes="84px"
                    loading="eager"
                    alt=""
                  />
                  <a href={m.href}>
                    {m.name} <Arrow diagonal />
                  </a>
                </div>
                <h3>{m.question}</h3>

                {i === 0 && (
                  <p className="method-principle">
                    “Make the strongest claim the evidence allows. No stronger.”
                  </p>
                )}
                <details>
                  <summary>What we examine</summary>
                  <p>{m.copy}</p>
                </details>
              </article>
            ))}
          </div>
          <p className="impact-design-note">
            A third assessment,{" "}
            <Link href="/methodology/impact-report-excellence">
              The Impact Design Review
            </Link>
            , examines communication and visual effectiveness. Complete paid
            reviews include all three perspectives.
          </p>
        </div>
      </section>

      <section
        id="benchmarking"
        data-chapter="Benchmarks"
        className="impact-section impact-dark"
      >
        <div className="campaign-width impact-spread">
          <div>
            <p className="impact-kicker">
              Sector benchmarking · In development
            </p>
            <h2>
              How good is <em>your impact report?</em>
            </h2>
          </div>
          <div>
            <p>
              We’re developing privacy-safe benchmarks so you can compare your
              reporting with similar organisations across all five sectors.
            </p>
          </div>
        </div>
      </section>

      <section
        id="follow-up"
        data-chapter="Better decisions"
        className="impact-section impact-paper"
      >
        <div className="campaign-width impact-spread">
          <h2>
            Better reports.
            <br />
            Better evidence.
            <br />
            <em>Better decisions.</em>
          </h2>
          <div>
            <p>
              Use reporting evidence to guide everyday management decisions.
            </p>
            <a href={excellenceUrl}>
              Explore Social Impact Excellence <Arrow diagonal />
            </a>
          </div>
        </div>
      </section>

      <section
        id="evidence"
        data-chapter="Public evidence"
        className="impact-section"
      >
        <div className="campaign-width">
          <p className="impact-kicker">
            Public evidence ·{" "}
            {showPublicEvidence
              ? "Reports and activity"
              : "Building the benchmark"}
          </p>
          <h2>
            Our impact. <em>In the open.</em>
          </h2>
          {showPublicEvidence ? (
            <>
              <ImpactMeasurements snapshot={snapshot} />
              <details className="impact-secondary">
                <summary>Reporting improvements · Not yet measured</summary>
                <p>
                  We need verified follow-up evidence from comparable
                  assessments.
                </p>
              </details>
            </>
          ) : (
            <div
              className="impact-feature"
              aria-labelledby="benchmark-milestone"
            >
              <div>
                <p className="impact-kicker">Our first milestone</p>
                <h3 id="benchmark-milestone">
                  {publicEvidenceMilestone} verified reports
                </h3>
              </div>
              <div>
                <p>
                  We’ll show live figures here once we reach{" "}
                  {publicEvidenceMilestone} verified reports. We’re building a
                  benchmark so charities, NGOs, B Corps and social enterprises
                  can see how their reporting compares with similar
                  organisations.
                </p>
                <p className="goal-invite">
                  The review is free. You can choose to contribute anonymised
                  findings. Sector comparisons will only appear where enough
                  comparable reports have opted in and we can protect privacy.
                </p>
                <Link className="button primary" href="/review">
                  Review your impact report for free <Arrow />
                </Link>
              </div>
            </div>
          )}
          <Link className="research-choice" href="/account/research">
            Manage research permission →
          </Link>
        </div>
      </section>
    </div>
  );
}
