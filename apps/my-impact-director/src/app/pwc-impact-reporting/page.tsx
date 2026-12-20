import Link from "next/link";
import Image from "next/image";
import {
  pwcCohort,
  pwcAwards2025,
  pwcAwards2026,
} from "@/lib/pwc-impact-cohort";
import { publicPwcScores } from "@/lib/pwc-public";
import s from "./style.module.css";

export const revalidate = 60;
export const metadata = {
  title: "PwC Impact Reporting Scores | My Impact Director",
  description:
    "Independent benchmarking of public reports from UK charities and social enterprises recognised in PwC's 2025 and 2026 Building Trust Awards.",
};
const perspectives = [
  {
    name: "Social Impact Excellence",
    description: "Impact maturity and management",
    path: "/social-impact-excellence",
  },
  {
    name: "Social Impact Claims Code",
    description: "Credibility of impact claims",
    path: "/social-impact-claims-code",
  },
  {
    name: "The Impact Design Review",
    description: "Clarity and communication",
    path: "/impact-design-review",
  },
];

export default async function Page() {
  const { scores, assessed } = await publicPwcScores();
  const label = (value: number) => Number(value.toFixed(2)).toString();
  return (
    <main className={s.page}>
      <header className={s.hero}>
        <div className={s.wrap}>
          <div className={s.intro}>
            <p className={s.kicker}>Independent impact reporting research</p>
            <h1>
              What does excellent impact reporting <em>look like?</em>
            </h1>
            <p>
              We are benchmarking public reports from the UK charities and
              social enterprises recognised in PwC’s November 2026 Building
              Trust Awards, alongside the 2025 cohort, against our three impact
              report assessment perspectives.
            </p>
            <a className={s.heroLink} href="#results">
              Explore the scores ↓
            </a>
          </div>
          <aside className={s.award}>
            <Image
              src="/brands/pwc.svg"
              width={108}
              height={82}
              alt="PwC"
              unoptimized
            />
            <p>
              Building Trust Awards
              <br />
              <strong>2026 + 2025</strong>
            </p>
            <div className={s.bigNumber}>
              {assessed}
              <span> / 12</span>
            </div>
            <p>Social Impact Excellence scores completed</p>
            <small>
              Independent My Impact Director research. Not an award, endorsement
              or partnership with PwC.
            </small>
          </aside>
        </div>
      </header>
      <section
        className={s.wrap + " " + s.method}
        aria-labelledby="perspectives"
      >
        <h2 id="perspectives">
          Three perspectives. <em>One purpose.</em>
        </h2>
        <div className={s.perspectives}>
          {perspectives.map((p, index) => (
            <Link key={p.path} href={p.path}>
              <span className={s.stage}>
                {index === 0 ? "First assessment" : "Planned"}
              </span>
              <h3>
                {p.name} <span aria-hidden="true">↗</span>
              </h3>
              <p>{p.description}</p>
            </Link>
          ))}
        </div>
        <p className={s.small}>
          We start with the free Social Impact Excellence Snapshot. Scores for
          claims and design will appear after those assessments are completed. A
          score is based on the evidence in the reviewed public report, not a
          judgement on the organisation’s overall impact.
        </p>
      </section>
      <section id="results" className={s.wrap + " " + s.results}>
        <header className={s.resultsHeader}>
          <div>
            <p className={s.kicker}>The benchmark</p>
            <h2>12 organisations.</h2>
          </div>
          <p>
            {assessed === 12
              ? "All twelve SIE scores completed."
              : assessed
                ? "Scores are being added as assessments complete."
                : "Assessment underway. Scores will be added when available."}
          </p>
        </header>
        {([2026, 2025] as const).map((year) => (
          <section className={s.cohort} key={year}>
            <header>
              <h3>{year}</h3>
              <a
                href={year === 2026 ? pwcAwards2026 : pwcAwards2025}
                target="_blank"
                rel="noreferrer"
              >
                Award results ↗
              </a>
            </header>
            {(["Social enterprise", "Charity"] as const).map((category) => (
              <div className={s.category} key={category}>
                <h4>
                  {category === "Charity"
                    ? "Reporting in Charities"
                    : "Impact in Social Enterprise"}
                </h4>
                <div className={s.grid}>
                  {pwcCohort
                    .filter((e) => e.year === year && e.category === category)
                    .map((entry) => {
                      const result = scores.find((r) => r.key === entry.key);
                      const score = result?.score ?? null;
                      return (
                        <article className={s.report} key={entry.key}>
                          <p className={s.recognition}>
                            {entry.winner ? "Award winner" : "Highly commended"}
                          </p>
                          <h5>{entry.name}</h5>
                          <p className={s.reportTitle}>{entry.title}</p>
                          <a
                            href={entry.pdf ?? entry.reportLink ?? entry.source}
                            target="_blank"
                            rel="noreferrer"
                          >
                            Public report / source ↗
                          </a>
                          <p className={s.edition}>
                            {entry.edition === "confirmed"
                              ? "Award edition confirmed"
                              : entry.edition === "candidate"
                                ? "Public report; award submission edition unconfirmed"
                                : "Report still to be located"}
                          </p>
                          <div className={s.score}>
                            <span>Social Impact Excellence</span>
                            {score !== null ? (
                              <strong>
                                {label(score)}
                                <small>/100</small>
                              </strong>
                            ) : (
                              <strong className={s.pending}>
                                {result?.status ?? "Pending"}
                              </strong>
                            )}
                          </div>
                          {score !== null && (
                            <div
                              className={s.track}
                              role="meter"
                              aria-valuemin={0}
                              aria-valuemax={100}
                              aria-valuenow={score}
                              aria-label="Social Impact Excellence score"
                            >
                              <i style={{ width: `${score}%` }} />
                            </div>
                          )}
                          <dl className={s.other}>
                            <div>
                              <dt>Claims Code</dt>
                              <dd>Not assessed</dd>
                            </div>
                            <div>
                              <dt>Design Review</dt>
                              <dd>Not assessed</dd>
                            </div>
                          </dl>
                        </article>
                      );
                    })}
                </div>
              </div>
            ))}
          </section>
        ))}
        <p className={s.small}>
          The cohorts contain different organisations. Comparisons are not
          evidence of year-on-year improvement by individual organisations or
          the whole UK sector. Only completed, non-provisional scores from the
          independent assessment are displayed.
        </p>
      </section>
      <section className={s.cta}>
        <div className={s.wrap}>
          <h2>
            Let’s make impact reporting <em>better for everyone.</em>
          </h2>
          <p>
            Our mission is to help organisations define, measure and report
            social impact more effectively. Start with your own free Social
            Impact Excellence Snapshot.
          </p>
          <Link href="/review">Get your free review →</Link>
        </div>
      </section>
    </main>
  );
}
