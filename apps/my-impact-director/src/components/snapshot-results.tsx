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
import { paidLevels, perspectives } from "@/lib/review-proposition";
import "./snapshot-results.css";

export function SnapshotScores({
  result,
  framework,
  models,
  organisation,
  title,
  shared = false,
  saved = false,
  bundle = false,
  suggested,
}: {
  result: ReviewResult;
  framework: Framework;
  models: readonly string[];
  organisation: string;
  title: string;
  shared?: boolean;
  saved?: boolean;
  bundle?: boolean;
  suggested?: TierValues;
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
          {!bundle && !shared && !saved && (
            <div className="snapshot-offer">
              <a className="snapshot-jump" href="#snapshot-upgrades">
                {bundle
                  ? "See all three perspectives"
                  : "Compare deeper reviews"}{" "}
                →
              </a>
              {bundle && suggested && (
                <span>Suggested from {money(suggested.advanced)}</span>
              )}
            </div>
          )}
        </div>
        <div className="snapshot-grade">
          {view.overall ? (
            <>
              <span>Headline score</span>
              <strong>
                {view.overall.percent}
                <small>/100</small>
              </strong>
              <b>{view.overall.label}</b>
            </>
          ) : (
            <>
              <span>Headline score</span>
              <b>{view.withheld}</b>
            </>
          )}
        </div>
      </div>
      <div className="snapshot-scores">
        <ul aria-label="Scores by assessment area">
          {view.pillars.map((pillar) => (
            <li key={pillar.name}>
              <span>{pillar.name}</span>
              <strong>
                {pillar.rating ? (
                  <>
                    {pillar.rating.percent}
                    <small>/100</small>
                  </>
                ) : (
                  "Unscored"
                )}
              </strong>
              <div className="snapshot-meter" aria-hidden="true">
                <i style={{ width: (pillar.rating?.percent ?? 0) + "%" }} />
              </div>
            </li>
          ))}
        </ul>
        <p className="snapshot-observation">
          {result.version.includes("-snapshot-v1-")
            ? result.actions.summary
            : view.verdict}
        </p>
        <details className="snapshot-caption">
          <summary>
            Score guide ·{" "}
            {models.length ? models.join(", ") : "Model unrecorded"}
          </summary>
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
}: {
  review: ExperienceReview & { result: ReviewResult };
  framework: Framework;
  checkout?: ReactNode;
  legacy?: ReactNode;
  contribution?: ReactNode;
  save: ReactNode;
  savedActions?: ReactNode;
  suggested?: TierValues;
}) {
  const commerce = useContext(ReportCommerce);
  const { user } = useSession();
  const pricing = commerce?.pricePolicy?.suggested ?? suggested;
  const bundle = review.commercial_model === "snapshot_v1";
  const paid =
    bundle &&
    !!commerce &&
    ["advanced", "ultimate", "human"].includes(commerce.level);
  const reportContext = review.full && review.report_context && (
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
  if (paid)
    return (
      <article className="snapshot-reader snapshot-purchased">
        <header className="snapshot-lead">
          <div>
            <p className="snapshot-label">
              Your complete review ·{" "}
              {paidLevels.find((p) => p.key === commerce.level)?.name}
            </p>
            <h1>{review.organisation || review.result.context.organisation}</h1>
            <p className="snapshot-title">{review.title}</p>
          </div>
        </header>
        {reportContext}
        <div id="snapshot-upgrades" data-chapter="Purchased review">
          {checkout}
        </div>
        <details className="snapshot-legacy">
          <summary>Open your original free snapshot</summary>
          <SnapshotScores
            result={review.result}
            framework={framework}
            models={review.assessmentModels || []}
            organisation={review.organisation}
            title={review.title}
            saved
          />
        </details>
        <Link href="/reviews">Return to My Reports →</Link>
      </article>
    );
  return (
    <article className="snapshot-reader">
      <SnapshotScores
        result={review.result}
        framework={framework}
        models={review.assessmentModels || []}
        organisation={review.organisation}
        title={review.title}
        bundle={bundle}
        suggested={pricing}
      />
      {reportContext}
      {review.full && !!review.result.readingNotes?.length && (
        <section
          className="snapshot-scores"
          aria-label="Working with your report"
        >
          <h2>As you develop your report</h2>
          {review.result.readingNotes.map((note) => (
            <section key={note.question} className="reading-note">
              <p className="snapshot-label">{note.focus}</p>
              <h3>{note.question}</h3>
              <p>{note.detail}</p>
              {note.evidence.map((e) => (
                <blockquote key={e.page}>
                  {e.quote}{" "}
                  <Link href={`/reviews/${review.id}/source?page=${e.page}`}>
                    PDF page {e.page}
                  </Link>
                </blockquote>
              ))}
            </section>
          ))}
        </section>
      )}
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
                <p>
                  {
                    {
                      claims: "Trust in your claims",
                      excellence: "Quality of reporting",
                      report: "Design and communication",
                    }[f]
                  }
                </p>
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
      <section className="snapshot-action" id="scores-to-action">
        <h2>
          From scores <em>to action.</em>
        </h2>
        <p>
          {bundle
            ? "A paid review traces claims across pages, examines how the design guides readers and recommends specific edits across all three perspectives."
            : "Your original findings are saved. Choose a deeper reading of this assessment."}
        </p>
      </section>
      <div id="snapshot-upgrades" data-chapter="Intelligence">
        {checkout || (
          <div className="snapshot-choice-note">
            <h2>Choose your intelligence</h2>
            <div className="snapshot-options-preview">
              {paidLevels.map((p) => (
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
            Open My Reports →
          </Link>
        </div>
        {save}
        {savedActions}
      </section>
    </article>
  );
}
