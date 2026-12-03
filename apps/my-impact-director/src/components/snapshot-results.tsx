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
  return (
    <header
      className="snapshot-cover"
      id="assessment-scores"
      data-chapter="Snapshot"
    >
      <div className="snapshot-lead">
        <div>
          <p className="snapshot-label">
            {shared
              ? "Shared impact report snapshot"
              : "Your free impact report snapshot"}
          </p>
          <h1>{organisation || result.context.organisation || title}</h1>
          <p className="snapshot-title">{title || result.context.title}</p>
          <p className="snapshot-perspective">
            {perspectives.find((p) => p.id === framework)!.name}
          </p>
          {!shared && !saved && (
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
        <p className="snapshot-caption">
          {identity[framework].note} Area scores show the percentage of
          available points earned.
        </p>
        <p className="snapshot-observation">
          {result.version.includes("-snapshot-v1-")
            ? result.actions.summary
            : view.verdict}
        </p>
        {!!result.limitations?.length && (
          <details className="snapshot-caption">
            <summary>Assessment limitations</summary>
            <ul className="snapshot-limitations">
              {result.limitations.map((line, index) => (
                <li key={index}>{line}</li>
              ))}
            </ul>
          </details>
        )}
        <p className="snapshot-caption">
          {models.length
            ? `Assessed with ${models.join(", ")}.`
            : "The model used for this assessment was not recorded."}{" "}
          AI findings reflect what the report discloses.
        </p>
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
      {legacy}
      <section
        className="snapshot-breadth"
        id="perspectives"
        data-chapter="Perspectives"
      >
        <h2>
          {bundle ? (
            <>
              One perspective assessed.
              <br />
              <em>See the complete picture.</em>
            </>
          ) : (
            <>
              Your report, <em>three perspectives.</em>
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
                    ? "Your snapshot"
                    : saved
                      ? "Saved assessment"
                      : bundle
                        ? "Included in a paid review"
                        : "Another perspective"}
                </span>
                <h3>{perspective.name}</h3>
                <p>{perspective.question}</p>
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
            ? "Your snapshot shows how your report scores. A paid review examines the evidence across all three perspectives, explains the findings and gives you practical changes to make. Ultimate adds a prioritised improvement plan."
            : "Open your original assessment to explore the evidence behind your scores. Your upgrade options show the extra analysis available for this report."}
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
        <h2>Your reporting history.</h2>
        <p>
          Return to this assessment or bring your next reporting period to My
          Reports.
        </p>
        <Link className="button secondary" href="/reviews">
          Open My Reports →
        </Link>
        {save}
        {savedActions}
      </section>
    </article>
  );
}
