"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import type { ReviewPreviewData } from "@/lib/review-editorial";
import { rubrics } from "@/lib/rubric";
import { ReportPath } from "./snapshot-path";
import "./snapshot-edition.css";

type Finding = ReviewPreviewData["strengths"][number] & {
  evidence?: { page: number; quote: string }[];
};

function mark(name: string) {
  const pillar = rubrics.excellence.find(([title]) => title === name);
  return (
    pillar && (
      <Image
        src={"/brand/excellence/" + pillar[0].toLowerCase() + "-icon.png"}
        alt=""
        width={84}
        height={84}
      />
    )
  );
}

function ScoreDial({
  rating,
  label,
}: {
  rating: ReviewPreviewData["rating"];
  label: string;
}) {
  return (
    <div className="se-dial" aria-live="polite">
      <svg aria-hidden="true" viewBox="0 0 300 300">
        {Array.from({ length: 100 }, (_, i) => (
          <path
            key={i}
            transform={"rotate(" + (i * 3.6 + 1.8) + " 150 150)"}
            d={i % 5 === 0 ? "M150 2V36" : "M150 8V31"}
            strokeWidth="5"
            stroke={i < (rating?.percent ?? 0) ? "#ff6128" : "#35405a"}
            style={{ animationDelay: i * 6 + "ms" }}
          />
        ))}
      </svg>
      <div>
        <span>{label}</span>
        {rating ? (
          <>
            <strong>
              {rating.percent}
              <small>/100</small>
            </strong>
            <b>{rating.label}</b>
          </>
        ) : (
          <b>Insufficient evidence to score</b>
        )}
      </div>
    </div>
  );
}

export function SnapshotEdition({
  reviewId,
  organisation,
  title,
  data,
  findings,
  opportunities,
  limitations,
  account,
  offers,
  tools,
  archived = false,
}: {
  reviewId: string;
  organisation: string;
  title: string;
  data: ReviewPreviewData;
  findings?: Finding[];
  opportunities?: Finding[];
  limitations?: string[];
  archived?: boolean;
  account: ReactNode;
  offers: ReactNode;
  tools?: ReactNode;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const area = data.areas.find((a) => a.name === selected);
  const pillar = rubrics.excellence.find(([name]) => name === selected);
  return (
    <article className="snapshot-reader se" id="original-free-snapshot">
      <header className="se-welcome">
        <div>
          {archived ? (
            <h2>
              Your original <em>free snapshot.</em>
            </h2>
          ) : (
            <>
              <h1>
                Congratulations.
                <br />
                <em>Your free snapshot is ready.</em>
              </h1>
              <p>
                Thanks for exploring <strong>Social Impact Excellence</strong>,
                the flagship methodology from My Social Impact. See how your
                report brings your approach to impact management to life.
              </p>
            </>
          )}
        </div>
        <Image
          src="/brand/excellence.png"
          width={195}
          height={195}
          priority
          alt="Social Impact Excellence"
        />
      </header>
      <section
        id="assessment-scores"
        className="se-board"
        data-chapter="Snapshot"
        aria-label="Social Impact Excellence scores"
      >
        <div className="se-document">
          <h2>{organisation || title}</h2>
          {organisation && title && <span>{title}</span>}
        </div>
        <ScoreDial label="Report score" rating={data.rating} />
        <div className="se-panel">
          <p className="se-note">{data.note}</p>
          <div className="se-guide">
            Explore your five pillars <span>Scores out of 100</span>
          </div>
          <div className="se-pillars">
            {data.areas.map((a) => (
              <button
                type="button"
                aria-pressed={a.name === selected}
                aria-controls="se-inspect"
                key={a.name}
                onClick={() => setSelected(a.name === selected ? null : a.name)}
              >
                <span className="se-icon">
                  {mark(a.name)}
                  <svg viewBox="0 0 100 100" aria-hidden="true">
                    <circle cx="50" cy="50" r="46" stroke="#39445b" />
                    <circle
                      cx="50"
                      cy="50"
                      r="46"
                      stroke="#ff6229"
                      pathLength="100"
                      strokeDasharray={(a.percent ?? 0) + " 100"}
                      transform="rotate(-90 50 50)"
                    />
                  </svg>
                </span>
                <span>{a.name}</span>
                <strong>{a.percent ?? "Unscored"}</strong>
              </button>
            ))}
          </div>
        </div>
        <div id="se-inspect" aria-live="polite">
          {area && pillar && (
            <div className="se-criteria" key={area.name}>
              <div>
                <h3>
                  {area.name} ·{" "}
                  {area.percent === null ? "Unscored" : area.percent + "/100"}
                </h3>
                <p>What we looked for</p>
              </div>
              <ul>
                {pillar.slice(1).map((q) => (
                  <li key={q}>{q}</li>
                ))}
              </ul>
              <button
                onClick={() => setSelected(null)}
                aria-label="Close pillar questions"
              >
                ×
              </button>
            </div>
          )}
        </div>
      </section>
      <aside className="se-compare">
        <div>
          <h3>How do you compare?</h3>
          <p>
            We set the bar at excellence.{" "}
            <strong>50–60 can be a good starting point.</strong> Your score
            reflects what’s visible in this report. Good work can go
            undocumented.
          </p>
        </div>
        <div>
          <p>
            We’re a new service working towards our first{" "}
            <strong>50 eligible reports</strong>. We need more evidence for
            reliable comparisons.{" "}
            <Link href="/impact#evidence">See our progress →</Link>
          </p>
          <details>
            <summary>How to read your scores</summary>
            <p>
              Each pillar shows the share of available points earned, rounded to
              the nearest whole number. The overall score uses the underlying
              points. Organisational maturity and outcomes need separate
              evidence.
            </p>
            {limitations?.map((l) => (
              <p key={l}>{l}</p>
            ))}
          </details>
        </div>
      </aside>
      {account}
      <div className="se-findings">
        {[findings ?? data.strengths, opportunities].map((notes, i) =>
          notes?.length ? (
            <section
              key={i}
              id={i ? "report-opportunities" : "report-strengths"}
              data-chapter={i ? "Opportunities" : "Strengths"}
            >
              <h2>
                {i ? (
                  <>
                    Opportunities <em>to build on.</em>
                  </>
                ) : (
                  <>
                    What you’re <em>doing well.</em>
                  </>
                )}
              </h2>
              {notes.slice(0, 2).map((n: Finding, j) => (
                <article key={j}>
                  <h3>
                    {mark(n.heading)} {n.heading}
                  </h3>
                  <p>{n.detail}</p>
                  {!!n.evidence?.length && (
                    <details>
                      <summary>
                        View evidence ·{" "}
                        {n.evidence.map((e) => "p. " + e.page).join(", ")}
                      </summary>
                      {n.evidence.map((e, k) => (
                        <blockquote key={k}>
                          {e.quote}{" "}
                          <Link
                            href={
                              "/reviews/" + reviewId + "/source?page=" + e.page
                            }
                          >
                            PDF page {e.page} →
                          </Link>
                        </blockquote>
                      ))}
                    </details>
                  )}
                </article>
              ))}
            </section>
          ) : null,
        )}
      </div>
      {!archived && (
        <>
          <div id="snapshot-upgrades" data-chapter="Ultimate AI">
            {offers}
          </div>
          <section id="scores-to-action" className="se-wider">
            <h2>
              Beyond <em>your report.</em>
            </h2>
            <p>
              Reviewing a report is our first job. Social Impact Excellence
              defines the wider one. Take the Impact Maturity Assessment to see
              how your team puts impact at the heart of everyday decisions.
            </p>
            <ReportPath />
            <Link href="/social-impact-excellence">
              Explore the Impact Maturity Assessment →
            </Link>
          </section>
        </>
      )}
      {tools && (
        <details className="se-tools">
          <summary>Report context, sharing and support</summary>
          {tools}
        </details>
      )}
    </article>
  );
}
