import { ChallengeProfile } from "./challenge-profile";
import { ChallengeWelcome } from "./challenge-welcome";
import Image from "next/image";
import { ExcellenceJourney, SnapshotEdition } from "./snapshot-edition";
import { SnapshotOffers } from "./snapshot-offers";
import { SnapshotPath } from "./snapshot-path";
import { SharePublication } from "./share-publication";
import { PerspectiveOptions } from "./perspective-options";
import {
  editorialNotes,
  reviewPreview,
  snapshotPillars,
} from "@/lib/review-editorial";
import { ScoreAreas } from "./review-preview";
import { reportStages } from "@/lib/report-context";
import Link from "next/link";
import { useContext, type ReactNode } from "react";
import { useSession } from "./session";
import { ReportCommerce } from "./report-commercial";
import type { TierValues } from "@/lib/commercial-policy-types";
import { money } from "@/lib/review-offers";
import type { ExperienceReview } from "./review-experience";
import type { ReviewResult } from "@/lib/pipeline";
import { publication, identity } from "@/lib/publication";
import { type Framework } from "@/lib/rubric";
import {
  bundleProposition,
  paidLevels,
  perspectives,
} from "@/lib/review-proposition";
import "./snapshot-results.css";

export function SnapshotScores({
  result,
  framework,
  organisation,
  title,
  shared = false,
}: {
  result: ReviewResult;
  framework: Framework;
  organisation: string;
  title: string;
  shared?: boolean;
}) {
  const view = publication(result, framework);
  const name = perspectives.find((p) => p.id === framework)!.name;
  return (
    <header
      className="snapshot-cover"
      id="assessment-scores"
      data-chapter="Snapshot"
    >
      <div className="snapshot-lead">
        <div>
          <p className="snapshot-label">
            {shared ? "Shared impact report snapshot" : "Your free snapshot"}
          </p>
          <h1>{organisation || result.context.organisation || title}</h1>
          <p className="snapshot-title">
            {title || result.context.title} <span>· {name}</span>
          </p>
          <p className="editorial-welcome">
            {result.version.includes("-snapshot-v1-")
              ? result.editorialIntroduction || result.actions.summary
              : view.verdict}
          </p>
        </div>
        <div className="snapshot-grade">
          {view.overall ? (
            <>
              <span>Report score</span>
              <strong>
                {view.overall.percent}
                <small>/100</small>
              </strong>
              <b>{view.overall.label}</b>
            </>
          ) : (
            <>
              <span>Report score</span>
              <b>{view.withheld}</b>
            </>
          )}
        </div>
      </div>
      <div className="snapshot-scores">
        <ScoreAreas
          areas={view.pillars.map((p) => ({
            name: p.name,
            percent: p.rating?.percent ?? null,
          }))}
        />
        <details className="snapshot-caption">
          <summary>How to read these scores</summary>
          <p>
            Area scores show the percentage of available points earned.{" "}
            {identity[framework].note}
          </p>
          {!!result.limitations?.length && (
            <ul className="snapshot-limitations">
              {result.limitations.map((line, index) => (
                <li key={index}>{line}</li>
              ))}
            </ul>
          )}
        </details>
      </div>
    </header>
  );
}

export function SnapshotResults({
  review,
  framework,
  checkout,
  legacy,
  contribution,
  save,
  savedActions,
  suggested,
  foundingRemaining,
}: {
  review: ExperienceReview & { result: ReviewResult };
  framework: Framework;
  checkout?: ReactNode;
  legacy?: ReactNode;
  contribution?: ReactNode;
  save: ReactNode;
  savedActions?: ReactNode;
  suggested?: TierValues;
  foundingRemaining?: number | null;
}) {
  const commerce = useContext(ReportCommerce);
  const { user } = useSession();
  const pricing = commerce?.pricePolicy?.suggested ?? suggested;
  const bundle = review.commercial_model === "snapshot_v1";
  const paid =
    bundle &&
    !!commerce &&
    ["advanced", "ultimate", "human"].includes(commerce.level);
  const reportContext = review.full &&
    review.report_context &&
    review.report_context.stage !== "unspecified" && (
      <details className="reading-context">
        <summary>
          Your report context · {reportStages[review.report_context.stage]}
        </summary>
        <p>
          {review.report_context.priorities ||
            "No additional priorities supplied."}
        </p>
      </details>
    );
  const snapshot = (
    <section id="original-free-snapshot" aria-label="Original snapshot">
      <SnapshotScores
        result={review.result}
        framework={framework}
        organisation={review.organisation}
        title={review.title}
      />
      {review.full &&
        [true, false].map((strength) => {
          const notes = editorialNotes(review.result, framework).filter(
            (n) => n.strength === strength,
          );
          if (!notes.length) return null;
          return (
            <section
              key={String(strength)}
              className="review-insights"
              id={strength ? "report-strengths" : "report-opportunities"}
              data-chapter={strength ? "Strengths" : "Opportunities"}
              data-strength={strength}
            >
              <h2>
                {strength
                  ? "What you’re doing well"
                  : "Opportunities to build on"}
              </h2>
              {notes.map((note) => (
                <article key={note.question}>
                  <h3>{note.heading}</h3>
                  <div>
                    <p>{note.detail}</p>
                    {!!note.evidence.length && (
                      <details>
                        <summary>View supporting evidence</summary>
                        {note.evidence.map((e, i) => (
                          <blockquote key={i}>
                            {e.quote}{" "}
                            <Link
                              href={`/reviews/${review.id}/source?page=${e.page}`}
                            >
                              Source page {e.page}
                            </Link>
                          </blockquote>
                        ))}
                      </details>
                    )}
                  </div>
                </article>
              ))}
            </section>
          );
        })}
    </section>
  );
  const edition = () => {
    const result = review.result;
    const notes = review.full ? editorialNotes(result, framework) : [];
    return (
      <SnapshotEdition
        extras={
          review.challenge?.pending ? (
            review.full ? (
              <ChallengeProfile
                reviewId={review.id}
                membership={review.challenge}
                organisation={
                  review.organisation || result.context.organisation
                }
              />
            ) : undefined
          ) : review.challenge ? (
            <ChallengeWelcome
              membership={review.challenge}
              reviewId={review.id}
              score={result.scores.excellence}
            />
          ) : undefined
        }
        festive={review.challenge?.festive}
        archived={paid}
        foundingFullyAllocated={
          commerce?.foundingFullyAllocated ?? foundingRemaining === 0
        }
        reviewId={review.id}
        organisation={review.organisation || result.context.organisation}
        title={review.title || result.context.title}
        data={{
          ...reviewPreview(result, framework),
          note: result.editorialIntroduction || result.actions.summary,
        }}
        findings={notes.filter((n) => n.strength)}
        opportunities={notes.filter((n) => !n.strength)}
        limitations={result.limitations}
        pillarNotes={
          review.full ? snapshotPillars(result, framework) : undefined
        }
        account={
          <div id="save-progress">
            {review.full && user?.emailVerified ? (
              <div className="se-saved">
                ✓ Saved to your reporting history{" "}
                <Link href="/reviews#saved-reports">My Progress →</Link>
              </div>
            ) : null}
            {save}
          </div>
        }
        offers={
          checkout || (
            <SnapshotOffers
              hideDock={!!review.challenge}
              review={review.id}
              remaining={foundingRemaining}
              login={!user?.emailVerified ? "#keep-review" : undefined}
            />
          )
        }
        tools={
          !paid && (
            <>
              {reportContext}
              {savedActions}
              {contribution}
            </>
          )
        }
      />
    );
  };
  if (paid)
    return (
      <article className="snapshot-reader snapshot-purchased">
        {!commerce.completedUltimate && reportContext}
        <div id="snapshot-upgrades" data-chapter="Assessments">
          {checkout}
        </div>
        {commerce.completedUltimate ? (
          <>
            <div className="se snapshot-reader">
              <ExcellenceJourney />
            </div>
            {reportContext}
            <details
              className="reading-context"
              open={
                typeof window !== "undefined" &&
                location.hash === "#original-free-snapshot"
              }
            >
              <summary>Revisit your free snapshot</summary>
              {framework === "excellence" ? edition() : snapshot}
            </details>
          </>
        ) : framework === "excellence" ? (
          edition()
        ) : (
          snapshot
        )}
        {review.full && user?.emailVerified && !commerce.founderPreview && (
          <details className="snapshot-share">
            <summary>Share this review</summary>
            <SharePublication
              id={review.id}
              snapshot
              canShareUltimate={
                commerce.level === "ultimate" || commerce.level === "human"
              }
            />
          </details>
        )}
        <Link href="/reviews">Return to My Progress →</Link>
      </article>
    );
  if (bundle && framework === "excellence") return edition();
  return (
    <article className="snapshot-reader">
      {snapshot}

      {reportContext}
      {legacy}
      <section
        className="snapshot-breadth"
        id="perspectives"
        data-chapter="Perspectives"
      >
        <h2>
          {bundle ? (
            <>
              See the <em>complete picture.</em>
            </>
          ) : (
            <>
              Your three <em>perspectives.</em>
            </>
          )}
        </h2>
        <ul>
          {perspectives.map((perspective) => {
            const f = perspective.id;
            const saved = review.siblings.find(
              (s) =>
                s.framework === f && s.status === "complete" && s.has_result,
            );
            return (
              <li key={f}>
                <Image
                  src={"/brand/" + perspective.logo}
                  width={100}
                  height={100}
                  alt=""
                />
                <span className="snapshot-label">
                  {f === framework
                    ? "Assessed"
                    : saved
                      ? "Saved"
                      : bundle
                        ? "With upgrade"
                        : "Another perspective"}
                </span>
                <h3>{perspective.name}</h3>
                <p>{perspective.question}</p>
                <details>
                  <summary>How it works</summary>
                  {perspective.explanation}
                </details>
                {bundle && f !== framework && (
                  <details className="edit-sample">
                    <summary>Try an example edit</summary>
                    <small>
                      Illustrative example · separate from your report
                    </small>
                    <del>“Our programme changed everyone’s life.”</del>
                    {f === "claims" ? (
                      <ins>
                        “Six months later, 62 of 80 respondents said they felt
                        less isolated.”
                      </ins>
                    ) : f === "report" ? (
                      <ins>
                        <strong>62 of 80</strong> respondents felt less isolated
                        at six months.
                      </ins>
                    ) : (
                      <ins>
                        “We used six-month feedback to redesign follow-up
                        support.”
                      </ins>
                    )}
                  </details>
                )}
                {bundle && review.full && !saved && f !== framework && (
                  <PerspectiveOptions
                    reviewId={review.id}
                    framework={f}
                    freePerspective={framework}
                    href="#snapshot-upgrades"
                  />
                )}
                {saved && f !== framework && (
                  <Link href={`/reviews/${saved.id}?results=1&from=library`}>
                    Open results →
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </section>
      {bundle ? (
        <SnapshotPath />
      ) : (
        <section className="snapshot-action" id="scores-to-action">
          <h2>
            From scores <em>to action.</em>
          </h2>
          <p>
            Your original findings are saved. Choose a deeper reading of this
            assessment.
          </p>
          <p>
            <Link href="/bespoke-solutions?from=report#conversation">
              Missing evidence? Explore a collection tool with Pinky · £50
              kickoff →
            </Link>
          </p>
        </section>
      )}
      <div id="snapshot-upgrades" data-chapter="Intelligence">
        {checkout || (
          <div className="snapshot-choice-note">
            <h2>Choose your intelligence</h2>
            {bundle && (
              <p>
                <strong>{bundleProposition}</strong> Explore the evidence behind
                your first findings and get practical recommendations across all
                three perspectives.
              </p>
            )}
            <div className="snapshot-options-preview">
              {paidLevels
                .filter((p) => p.key === "ultimate")
                .map((p) => (
                  <section key={p.key}>
                    <h3>{p.name}</h3>
                    {pricing && (
                      <strong>{money(pricing[p.key])} suggested</strong>
                    )}
                    <p>{p.outcome}</p>
                  </section>
                ))}
            </div>
            <p>Your purchase helps keep free snapshots accessible.</p>
            {!user?.emailVerified && (
              <a className="button secondary" href="#keep-review">
                Verify my email for upgrade options
              </a>
            )}{" "}
            <Link href="/pricing#ai">Explore pricing and availability →</Link>
          </div>
        )}
      </div>
      {contribution}
      <section
        className="snapshot-save"
        id="save-progress"
        data-chapter="My reports"
      >
        <div className="snapshot-history">
          <div>
            <h2>Save your progress.</h2>
            <p>
              {user?.emailVerified
                ? "Saved to your reporting history."
                : "Keep this assessment for your next reporting period."}
            </p>
          </div>
          <Link className="button secondary" href="/reviews">
            Open My Progress →
          </Link>
        </div>
        {save}
        {savedActions}
      </section>
    </article>
  );
}
