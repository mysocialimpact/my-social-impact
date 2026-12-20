import Link from "next/link";
import { requireFounderPage } from "@/lib/founder-page";
import {
  pwcPath,
  pwcCohort,
  pwcContacts,
  pwcAwards2025,
  pwcAwards2026,
  pwcSocialEnterprise,
  eligibleScore,
  cohortComparison,
} from "@/lib/pwc-impact-cohort";
import { publicPwcScores } from "@/lib/pwc-public";
import { pwcReviews } from "@/lib/pwc-impact-reviews";
import { PwcQueue } from "@/components/pwc-queue";
import "./pwc.css";

export const metadata = {
  title: "PwC Impact Reporting Scores · My Impact Director",
  robots: { index: false, follow: false },
};
export default async function PwcImpactReporting() {
  const user = await requireFounderPage(pwcPath);
  const [reviews, { scores }] = await Promise.all([
    pwcReviews(user),
    publicPwcScores(),
  ]);
  const all = pwcCohort.map((entry) => ({
    ...entry,
    published: scores.find((s) => s.key === entry.key && s.score !== null),
    review: reviews.find((r) => r.source_url === entry.source),
  }));
  const assessed = all.filter(
    (e) => e.published || eligibleScore(e.review) !== null,
  );
  const summaries = [2026, 2025].map((y) =>
    cohortComparison(
      all
        .filter((e) => e.year === y && e.edition !== "web")
        .map((e) => e.review),
    ),
  );
  const compare =
    summaries[0] &&
    summaries[1] &&
    summaries[0].version === summaries[1].version &&
    summaries[0].configuration === summaries[1].configuration;
  const change = compare ? summaries[0]!.mean - summaries[1]!.mean : null;
  const scoreLabel = (n: number | null) =>
    n === null
      ? "—"
      : n
          .toFixed(2)
          .replace(/\.00$/, "")
          .replace(/(\.\d)0$/, "$1");
  return (
    <main className="pwc-benchmark">
      <Link className="pwc-back" href="/founder">
        ← Founder Dashboard
      </Link>
      {" · "}
      <Link href="/pwc-impact-reporting">View public benchmark ↗</Link>
      <header className="pwc-hero">
        <div>
          <p className="pwc-eyebrow">Building Trust Awards · 2025 &amp; 2026</p>
          <h1>
            PwC Impact
            <br />
            Reporting <em>Scores.</em>
          </h1>
          <p>
            Testing the free Social Impact Excellence snapshot against
            recognised UK reporting excellence.
          </p>
        </div>
        {/* Official reference logo from PwC UK’s website; not a collaboration mark. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brands/pwc.svg" width={106} height={80} alt="PwC" />
      </header>
      <div className="pwc-metrics">
        <div>
          <small>Organisations assessed</small>
          <strong>
            {assessed.length}
            <span> / 12</span>
          </strong>
        </div>
        {change !== null ? (
          <>
            <div>
              <small>2026 mean / 100</small>
              <strong>{scoreLabel(summaries[0]?.mean ?? null)}</strong>
            </div>
            <div>
              <small>2025 mean / 100</small>
              <strong>{scoreLabel(summaries[1]?.mean ?? null)}</strong>
            </div>
            <div>
              <small>Cohort change (points)</small>
              <strong>
                {change > 0 ? "+" : ""}
                {scoreLabel(change)}
              </strong>
            </div>
          </>
        ) : (
          <>
            <div>
              <small>Reports assessed</small>
              <strong>
                {
                  assessed.filter(
                    (e) =>
                      e.edition === "confirmed" || e.edition === "candidate",
                  ).length
                }
              </strong>
            </div>
            <div>
              <small>Web pages assessed</small>
              <strong>
                {assessed.filter((e) => e.edition === "web").length}
              </strong>
            </div>
            <div>
              <small>Scores published</small>
              <strong>{all.filter((e) => e.published).length}</strong>
            </div>
          </>
        )}
      </div>
      <p className="pwc-note">
        Year comparisons require six final report assessments per year with
        matching model settings and methodology. Web pages cover less evidence
        than full reports and are excluded from these comparisons.{" "}
        <Link href={pwcPath}>Refresh scores ↻</Link>
      </p>
      {[2026, 2025].map((year) => (
        <section key={year} className="pwc-cohort">
          <header>
            <h2>{year === 2026 ? "November 2026" : year}</h2>
            <a
              href={year === 2026 ? pwcAwards2026 : pwcAwards2025}
              target="_blank"
              rel="noreferrer"
            >
              Official award results ↗
            </a>
          </header>
          <div className="pwc-categories">
            {(["Social enterprise", "Charity"] as const).map((category) => (
              <section key={category} className="pwc-category">
                <h3>
                  {category === "Social enterprise"
                    ? "Impact in Social Enterprise"
                    : "Reporting in Charities"}
                </h3>
                {all
                  .filter((e) => e.year === year && e.category === category)
                  .map((e) => {
                    const score = e.published?.score ?? eligibleScore(e.review),
                      pillars =
                        e.published?.principles ??
                        (e.review?.status === "complete"
                          ? e.review.score?.principles
                          : undefined),
                      pending =
                        e.review?.review_id &&
                        ["queued", "running"].includes(e.review.status);
                    return (
                      <article className="pwc-report" key={e.key}>
                        <div className="pwc-report-top">
                          <div>
                            <small className={e.winner ? "pwc-winner" : ""}>
                              {e.winner ? "Winner" : "Highly commended"}
                            </small>
                            <h4>{e.name}</h4>
                          </div>
                          <div className="pwc-score">
                            {scoreLabel(score)}
                            <small> / 100</small>
                          </div>
                        </div>
                        <p>
                          {e.review?.title ?? e.title}
                          {e.review?.reporting_period && (
                            <small> · {e.review.reporting_period}</small>
                          )}
                        </p>
                        <div className="pwc-source">
                          <a
                            href={e.pdf ?? e.reportLink ?? e.source}
                            target="_blank"
                            rel="noreferrer"
                          >
                            {e.pdf ? "Public report ↗" : "Report source ↗"}
                          </a>
                          <span>
                            {e.edition === "confirmed"
                              ? "Award edition confirmed"
                              : e.edition === "candidate"
                                ? "Edition needs verification"
                                : e.edition === "web"
                                  ? "Web evidence only"
                                  : "Submission not located"}
                          </span>
                          {e.evidence && (
                            <a
                              href={e.evidence}
                              target="_blank"
                              rel="noreferrer"
                            >
                              Edition evidence ↗
                            </a>
                          )}
                        </div>
                        {score !== null && (
                          <div
                            className="pwc-progress"
                            aria-label={`Social Impact Excellence score ${score} out of 100`}
                          >
                            <div style={{ width: `${score}%` }} />
                          </div>
                        )}
                        {pillars?.length ? (
                          <div className="pwc-pillars">
                            {pillars.map((p) => (
                              <div key={p.name}>
                                <span>{p.name}</span>
                                <b>
                                  {scoreLabel(p.score)} / {p.maximum}
                                </b>
                              </div>
                            ))}
                          </div>
                        ) : null}
                        {!e.published && e.review?.score?.provisional && (
                          <p className="pwc-note">
                            Provisional: insufficient evidence for an overall
                            score.
                          </p>
                        )}
                        {e.review?.review_id && (
                          <div className="pwc-actions">
                            <Link
                              href={`/founder/assessments/${e.review.review_id}?run=${e.review.review_id}`}
                            >
                              Open original assessment →
                            </Link>
                            <Link
                              href={`/api/reviews/${e.review.review_id}/source`}
                              target="_blank"
                            >
                              Original PDF ↗
                            </Link>
                          </div>
                        )}
                        {e.published ? (
                          <div className="pwc-actions">
                            <Link href={"/pwc-impact-reporting#" + e.key}>
                              View published result →
                            </Link>
                          </div>
                        ) : pending ? (
                          <p role="status">
                            Assessment {e.review!.status}; refresh for results.
                          </p>
                        ) : e.review?.review_id &&
                          e.review.status === "complete" ? (
                          <p className="pwc-note">{e.review.version}</p>
                        ) : (
                          <PwcQueue
                            entryKey={e.key}
                            hasPdf={!!e.pdf}
                            linked={!!e.review}
                            failed={e.review?.status === "failed"}
                          />
                        )}
                      </article>
                    );
                  })}
              </section>
            ))}
          </div>
        </section>
      ))}
      <section className="pwc-contacts">
        <h2>People to speak to.</h2>
        <p>
          Share the completed evidence and invite feedback on how we can help
          improve impact reporting together.
        </p>
        <div className="pwc-contact-grid">
          {pwcContacts.map((c) => (
            <article key={c.name}>
              <h3>{c.name}</h3>
              <p>{c.role}</p>
              <small>{c.purpose}</small>
              <div>
                <a href={c.url} target="_blank" rel="noreferrer">
                  Profile ↗
                </a>
                {"email" in c && <a href={`mailto:${c.email}`}>Email ↗</a>}
              </div>
            </article>
          ))}
        </div>
        <p>
          <a href={pwcSocialEnterprise} target="_blank" rel="noreferrer">
            Social Enterprise Award and School for Social Entrepreneurs ↗
          </a>
        </p>
      </section>
      <footer>
        Private founder research · Independent My Impact Director assessments of
        public reports · PwC award recognition does not indicate endorsement.
      </footer>
    </main>
  );
}
