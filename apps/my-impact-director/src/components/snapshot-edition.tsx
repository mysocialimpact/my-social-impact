"use client";

import { resultAction } from "./challenge-activity";
import Image from "next/image";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import type {
  ReviewPreviewData,
  snapshotPillars,
} from "@/lib/review-editorial";
import { rubrics } from "@/lib/rubric";
import { brief } from "@/lib/publication";
import { ReportPath } from "./snapshot-path";
import {
  humanReviewPricePence,
  snapshotFounding50Eligibility,
  snapshotUltimateAssessments,
  ultimatePricePence,
} from "@/lib/founding-50-copy";
import { money } from "@/lib/review-offers";
import "./snapshot-edition.css";

type Finding = ReviewPreviewData["strengths"][number] & {
  pillar?: string;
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

const furtherReview: Record<string, string> = {
  Purpose:
    "How clearly your purpose connects to intended outcomes, strategic choices and the people you serve.",
  Leadership:
    "Who is accountable for impact and how governance and stakeholder feedback shape decisions.",
  Data: "How clearly you define indicators, collect evidence and explain the limits of what it shows.",
  Delivery:
    "How well your report connects activities to outcomes and explains how learning changes delivery.",
  Communications:
    "How well the report explains impact to its audiences and makes its evidence, context and limitations easy to find.",
};

function Evidence({
  review,
  items,
}: {
  review: string;
  items: NonNullable<Finding["evidence"]>;
}) {
  if (!items.length) return null;
  const pages = [...new Set(items.map((item) => item.page))].sort(
    (a, b) => a - b,
  );
  return (
    <details>
      <summary>
        View evidence · {pages.map((page) => "p. " + page).join(", ")}
      </summary>
      {items.map(({ page, quote }, i) => (
        <blockquote key={i}>
          {quote}{" "}
          <Link href={`/reviews/${review}/source?page=${page}`}>
            Source page {page} →
          </Link>
        </blockquote>
      ))}
    </details>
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
  extras,
  festive = false,
  reviewId,
  organisation,
  title,
  data,
  findings,
  opportunities,
  pillarNotes,
  limitations,
  account,
  offers,
  tools,
  archived = false,
  foundingFullyAllocated = false,
}: {
  extras?: ReactNode;
  festive?: boolean;
  reviewId: string;
  organisation: string;
  title: string;
  data: ReviewPreviewData;
  findings?: Finding[];
  opportunities?: Finding[];
  pillarNotes?: ReturnType<typeof snapshotPillars>;
  limitations?: string[];
  archived?: boolean;
  foundingFullyAllocated?: boolean;
  account: ReactNode;
  offers: ReactNode;
  tools?: ReactNode;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const area = data.areas.find((a) => a.name === selected);
  const notes = selected ? pillarNotes?.[selected] : undefined;
  const trigger = selected
    ? data.areas.findIndex((item) => item.name === selected)
    : -1;
  return (
    <article className="snapshot-reader se" id="original-free-snapshot">
      <header className="se-welcome">
        <div>
          {festive ? (
            <>
              <h1
                style={{
                  fontFamily: "var(--sans)",
                  fontStyle: "normal",
                  fontWeight: 800,
                }}
              >
                Merry Christmas!
                <br />
                Here you go.
              </h1>
              <p>
                Your free digital Social Impact Excellence review from My Impact
                Director · The Great British Impact Challenge.
              </p>
            </>
          ) : archived ? (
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
      {!archived && !festive && findings && (
        <aside className="se-founding-intro" aria-label="Ultimate AI offer">
          <Image src="/brand/marcus-warry.jpg" alt="" width={80} height={80} />
          <div>
            <span className="se-tag">Ultimate AI</span>
            <h2>{snapshotUltimateAssessments}</h2>
            {foundingFullyAllocated ? (
              <p>Founding 50 places have been allocated.</p>
            ) : (
              <p>
                Plus a{" "}
                <strong>
                  {money(humanReviewPricePence)} professional review
                </strong>{" "}
                included at no extra cost. {snapshotFounding50Eligibility}
              </p>
            )}
          </div>
          <div className="se-founding-action">
            <p className="se-offer-price">
              Just <strong>{money(ultimatePricePence)}</strong>
            </p>
            <a href="#snapshot-upgrades">See what’s included ↓</a>
          </div>
        </aside>
      )}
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
            {data.areas.map((a, index) => (
              <button
                type="button"
                id={`snapshot-pillar-${index}`}
                aria-expanded={a.name === selected}
                aria-controls="se-inspect"
                key={a.name}
                onClick={() => {
                  if (extras && a.name !== selected)
                    resultAction(reviewId, "pillar");
                  setSelected(a.name === selected ? null : a.name);
                }}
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
                <span>
                  {a.name === "Communications" ? "Communication" : a.name}
                </span>
                <strong>{a.percent ?? "Unscored"}</strong>
              </button>
            ))}
          </div>
        </div>
        <div id="se-inspect" aria-live="polite">
          {area && (
            <div className="se-criteria" key={area.name}>
              <div>
                <h3>
                  {area.name === "Communications" ? "Communication" : area.name}{" "}
                  · {area.percent === null ? "Unscored" : area.percent + "/100"}
                </h3>
                <p>
                  {area.percent === null
                    ? "The report provided too little assessable evidence for a pillar score."
                    : `Your report earned ${area.points} of ${area.maximum} assessable points for this pillar, reported as ${area.percent}/100.`}
                </p>
              </div>
              <div className="se-criterion-notes">
                {notes?.length ? (
                  notes.map((note) => (
                    <div key={note.question}>
                      <strong>
                        {note.focus === "As you revise"
                          ? "What could be clearer"
                          : "What the report demonstrates"}
                      </strong>
                      <p>
                        {note.focus === "A point to build on"
                          ? brief(note.detail)
                          : note.detail}
                      </p>
                      <Evidence review={reviewId} items={note.evidence} />
                    </div>
                  ))
                ) : data.observations?.[area.name] ? (
                  <div>
                    <strong>What the Snapshot observed</strong>
                    <p>{data.observations[area.name]}</p>
                    <a href="#save-progress">
                      Sign in to explore the evidence ↓
                    </a>
                  </div>
                ) : (
                  <p>
                    This saved Snapshot has no recorded observation for this
                    pillar.
                  </p>
                )}
                <p>
                  <strong>Ultimate AI explores</strong>{" "}
                  {furtherReview[area.name]}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelected(null);
                  document
                    .getElementById(`snapshot-pillar-${trigger}`)
                    ?.focus({ preventScroll: true });
                }}
                aria-label="Close pillar findings"
              >
                ×
              </button>
            </div>
          )}
        </div>
      </section>
      {account}
      {extras ?? (
        <aside className="se-compare">
          <div>
            <h3>How do you compare?</h3>
            <p>
              We assess against a deliberately demanding standard of excellence.
              Your score reflects what the report demonstrates. Strong practices
              may go undocumented, and the findings can help you decide what to
              show more clearly.
            </p>
          </div>
          <div>
            <p>
              For our wider reporting benchmark, we’re working towards our first{" "}
              <strong>50 eligible reports</strong> across all organisations.
              We’ll publish those comparisons once we have enough evidence to
              make them reliable.{" "}
              <Link href="/impact#evidence">See our progress →</Link>
            </p>
            <details>
              <summary>How to read your scores</summary>
              <p>
                Each pillar shows the share of available points earned, rounded
                to the nearest whole number. The overall score uses the
                underlying points. Organisational maturity and outcomes need
                separate evidence.
              </p>
              {limitations?.map((l) => (
                <p key={l}>{l}</p>
              ))}
            </details>
          </div>
        </aside>
      )}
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
                    {mark(n.pillar || n.heading)}{" "}
                    {n.heading === "Communications"
                      ? "Communication"
                      : n.heading}
                  </h3>
                  <p>{i ? n.detail : brief(n.detail)}</p>
                  <Evidence review={reviewId} items={n.evidence ?? []} />
                </article>
              ))}
            </section>
          ) : null,
        )}
      </div>
      {!archived && (
        <>
          <div id="snapshot-upgrades" data-chapter="Ultimate AI" tabIndex={-1}>
            {offers}
          </div>
          <ExcellenceJourney />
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

export function ExcellenceJourney() {
  return (
    <section id="scores-to-action" className="se-wider">
      <Image
        className="se-wider-art"
        src="/brand/excellence/hands.png"
        width={260}
        height={260}
        alt=""
      />
      <div className="se-wider-intro">
        <Image
          src="/brand/excellence.png"
          width={170}
          height={170}
          alt="Social Impact Excellence"
        />
        <div>
          <h2>
            Your report is <em>just the beginning.</em>
          </h2>
          <p>
            See how consistently your team puts impact into practice across the
            five pillars of Social Impact Excellence.
          </p>
          <div className="se-wider-pillars">
            {rubrics.excellence.map(([name]) => (
              <span key={name}>
                {mark(name)}
                {name === "Communications" ? "Communication" : name}
              </span>
            ))}
          </div>
        </div>
      </div>
      <ReportPath />
      <Link className="se-maturity-cta" href="/excellence/snapshot">
        Start your Impact Maturity Assessment →
      </Link>
    </section>
  );
}
