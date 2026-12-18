import { mission } from "@/lib/review-proposition";
import Image from "next/image";
import Link from "next/link";
import { Arrow } from "@/components/icons";
import { ImpactMeasurements } from "@/components/impact-measurements";
import {
  publicEvidenceMilestone,
  publicImpactEvidence,
} from "@/lib/impact-public";
import { claimsCode, excellence } from "@/lib/impact-frameworks";
import { sectors } from "@/lib/impact-definitions";
import "../homepage.css";
import "./impact.css";
export const revalidate = 60;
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
const excellenceUrl = excellence.path;
const methods = [
  {
    name: "Social Impact Excellence",
    logo: "excellence.png",
    question: "What does your report reveal about how you manage impact?",
    copy: "We look for evidence of purpose, leadership, data, delivery and communications. The assessment is limited to what your report demonstrates.",
    href: excellenceUrl,
  },
  {
    name: "Social Impact Claims Code",
    logo: "claims-code.png",
    question: "Can your impact claims be trusted?",
    copy: "We examine evidence, proportion, transparency, balance and learning.",
    href: claimsCode.path,
  },
];
export default async function ImpactPage() {
  const { snapshot, status } = await publicImpactEvidence();
  const showPublicEvidence = status === "published";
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
              Our aim is to make specialist impact expertise accessible to
              organisations of any size. Free reviews give teams a starting
              point. Paid reviews and voluntary contributions help sustain
              access and support the work of building meaningful benchmarks.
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
              Our contribution to SDG 17 is through the capabilities we help
              others build. Better evidence and shared methods can make
              collaboration easier for organisations working towards sustainable
              development.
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
            Our free Snapshot uses Social Impact Excellence. Premium reviews add
            the Social Impact Claims Code and The Impact Design Review.
          </p>
          <div className="impact-methods">
            {methods.map((m) => (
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

                {m.href === claimsCode.path && (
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
              We’re developing anonymised benchmarks for comparable reports.
              We’ll use eligible records with current research permission and
              check methodology, reporting period, report type and sector before
              comparing them. Groups below 20 reports, organisations or distinct
              files are suppressed. Larger groups still need a disclosure and
              comparability review.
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
        id="accountability"
        data-chapter="How we measure"
        className="impact-section impact-paper"
      >
        <div className="campaign-width impact-spread">
          <div>
            <p className="impact-kicker">Our accountability</p>
            <h2>
              Measure the work. <em>Learn what changes.</em>
            </h2>
          </div>
          <div className="impact-logic">
            <dl>
              <div>
                <dt>Access and reach</dt>
                <dd>
                  Track verified organisations supported, reports assessed and
                  free snapshots delivered.
                </dd>
              </div>
              <div>
                <dt>Activity and quality</dt>
                <dd>
                  Track completed reviews by perspective, research participation
                  and feedback. Comparable score distributions need sufficient
                  eligible evidence before we publish them.
                </dd>
              </div>
              <div>
                <dt>Outcomes and longer-term impact</dt>
                <dd>
                  We want teams to use evidence more effectively and improve the
                  outcomes they seek. We need follow-up and outcome evidence to
                  say whether those changes occurred.
                </dd>
              </div>
            </dl>
            <p>
              Eligible SORP 2026 reviews use the same counting rules as direct
              MID submissions. An identical report is counted once per verified
              customer account.
            </p>
            <p>
              We use the{" "}
              <Link href={claimsCode.path}>Social Impact Claims Code</Link> to
              explain our sources, the limits of our findings and what we still
              need to learn.
            </p>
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
                  {publicEvidenceMilestone} eligible reports
                </h3>
              </div>
              <div>
                <p>
                  We’ll show live figures here once we reach{" "}
                  {publicEvidenceMilestone} eligible reports. We’re building a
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
