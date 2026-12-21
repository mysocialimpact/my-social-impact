import { CustomerError } from "@/components/customer-error";
import { PaidDashboard } from "./paid-dashboard";
import { useEffect, useState, useRef } from "react";
import { ProcessingStatus } from "./processing-status";
import { ReviewLearning, type LearningPositions } from "./review-learning";
import { CreativeCaveat } from "./creative-caveat";
import { REPORT_VERSION } from "@/lib/report-methodology";
import type { PurchasedReport } from "@/lib/paid-assessments";
import { assessmentTierNames } from "@/lib/assessment-pricing";
import { REVIEW_ORDER, frameworkNames } from "@/lib/rubric";
import { HumanReviewDelivery } from "./human-review-operations";
import {
  assessmentProgressLabel,
  stopReasons,
  paidAssessmentAnchor,
} from "@/lib/paid-assessment-progress";

export function PaidAssessmentReports({
  reports: history,
  reviewId,
  human,
  archived = false,
  comparison,
  founderRecord = false,
  onRetry,
}: {
  reports: PurchasedReport[];
  reviewId: string;
  human: boolean;
  archived?: boolean;
  comparison?: PurchasedReport[];
  founderRecord?: boolean;
  onRetry?: (report: PurchasedReport) => Promise<void>;
}) {
  const reports = [...history].sort(
    (a, b) =>
      REVIEW_ORDER.indexOf(a.framework!) - REVIEW_ORDER.indexOf(b.framework!),
  );
  const [learning, setLearning] = useState("");
  const [positions, setPositions] = useState<LearningPositions>({
    excellence: 0,
    claims: 0,
    report: 0,
  });
  const restored = useRef("");
  useEffect(() => {
    if (founderRecord) return;
    const hash = location.hash;
    if (
      (!hash.startsWith("#paid-assessment-") &&
        hash !== "#assessment-comparison") ||
      restored.current === hash
    )
      return;
    const target = document.getElementById(hash.slice(1));
    if (target) {
      restored.current = hash;
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: "start" });
    }
  }, [reports, founderRecord]);
  const source = (page: number) =>
    founderRecord ? "#source-pdf" : `/reviews/${reviewId}/source?page=${page}`;
  return (
    <div
      className="purchased-perspectives"
      id={archived ? "archived-paid-reports" : "private-paid-reports"}
    >
      <PaidDashboard reports={reports} reviewId={reviewId} />
      {!reports.some((r) => r.status === "needs_help") &&
        reports.some((report) => report.status === "preparing") && (
          <p>
            You can leave this page. Your assessment will keep running and you
            can return through My Progress.
          </p>
        )}
      {human && <HumanReviewDelivery reviewId={reviewId} />}
      <AssessmentComparison
        reports={comparison ?? reports}
        reviewId={reviewId}
      />
      {reports.map((report) => {
        const key = [report.orderId, report.tier, report.framework].join("-");
        return (
          <PaidPerspective
            key={key}
            report={report}
            reviewId={reviewId}
            source={source}
            learning={learning === key}
            onLearn={() => setLearning(key)}
            onClose={() => setLearning("")}
            positions={positions}
            onPositionChange={setPositions}
            onRetry={onRetry}
          />
        );
      })}
    </div>
  );
}
function PaidPerspective({
  reviewId,
  report,
  source,
  learning,
  onLearn,
  onClose,
  positions,
  onPositionChange,
  onRetry,
}: {
  report: PurchasedReport;
  reviewId: string;
  source: (page: number) => string;
  learning: boolean;
  onLearn: () => void;
  onClose: () => void;
  positions: LearningPositions;
  onPositionChange: (positions: LearningPositions) => void;
  onRetry?: (report: PurchasedReport) => Promise<void>;
}) {
  const [waiting, setWaiting] = useState(report.status === "preparing");
  const [retrying, setRetrying] = useState(false);
  const [retryError, setRetryError] = useState("");
  const result = useRef<HTMLDivElement>(null);
  function viewResults() {
    onClose();
    setWaiting(false);
    requestAnimationFrame(() => result.current?.focus());
  }
  return (
    <article
      id={
        report.orderId && report.framework
          ? paidAssessmentAnchor(report.orderId, report.framework)
          : undefined
      }
      tabIndex={-1}
    >
      <p className="snapshot-label">
        {assessmentTierNames[report.sourceTier ?? report.tier]} · Private
        assessment
        {report.founder && " · Founder mode"}
      </p>
      <h3>
        {report.framework
          ? frameworkNames[report.framework]
          : "Your assessment"}
      </h3>
      {report.status === "ready" && report.completedAt && (
        <p>
          Completed{" "}
          {new Date(report.completedAt).toLocaleDateString("en-GB", {
            timeZone: "Africa/Kampala",
          })}
          {report.methodologyVersion
            ? ` · Methodology ${report.methodologyVersion}`
            : ""}
        </p>
      )}
      {report.historical && (
        <p>
          Archived Advanced AI assessment. Its original findings and score
          limitations are shown below.
        </p>
      )}
      {report.generation && report.generation !== "completed" && (
        <strong className="paid-generation-label">
          {assessmentProgressLabel(report.generation)}
        </strong>
      )}
      {report.status === "ready" && waiting && (
        <div className="paid-ready">
          <strong role="status">Your results are ready.</strong>{" "}
          <button className="button primary" onClick={viewResults}>
            View results
          </button>
        </div>
      )}
      {report.status === "preparing" && !learning && report.processing && (
        <ProcessingStatus progress={report.processing} />
      )}
      {report.status === "preparing" && report.framework && !learning && (
        <button
          className="button secondary small paid-explore"
          onClick={onLearn}
        >
          Explore the methodology slides →
        </button>
      )}
      {learning && report.framework && report.status !== "needs_help" && (
        <div className="paid-learning">
          <button onClick={onClose}>Close methodology</button>
          <ReviewLearning
            framework={report.framework}
            version={report.methodologyVersion ?? REPORT_VERSION}
            state={report.result ? "ready" : "preparing"}
            processing={report.processing}
            savedPositions={positions}
            onPositionChange={onPositionChange}
            embedded
            onViewResults={viewResults}
            onRetry={() => {}}
            busy={false}
          />
        </div>
      )}
      {report.result ? (
        <div tabIndex={-1} ref={result}>
          {report.scores && (
            <section
              aria-label="Assessment score"
              className="paid-perspective-score"
            >
              <p>
                <strong>
                  {report.scores.overall === null
                    ? "Overall score withheld"
                    : `Overall score ${report.scores.overall}/100`}
                </strong>
              </p>
              {report.scores.principles.length > 0 && (
                <p>
                  {report.scores.coverage} of {report.scores.total} criteria
                  scored
                </p>
              )}
              <p>{report.scores.explanation}</p>
            </section>
          )}
          {report.framework === "report" && (
            <CreativeCaveat
              version={
                report.methodologyVersion ??
                report.result.methodologyVersion ??
                "2.1.0"
              }
            />
          )}
          <p>{report.result.summary}</p>
          {report.result.designAudit && (
            <details>
              <summary>Editorial checks and page coverage</summary>
              <p>{report.result.designAudit.editorial.verdict}</p>
              <p>{report.result.designAudit.editorial.scoreExplanation}</p>
              <p>
                Inspected {report.result.designAudit.inspectedPages.length} of{" "}
                {report.result.designAudit.totalPages} physical PDF pages.
                Unseen layouts are outside this review.
              </p>
              {report.result.designAudit.observations.map((o) => (
                <p key={o.page}>
                  <a href={source(o.page)}>PDF page {o.page}</a> ·{" "}
                  {o.description}
                </p>
              ))}
            </details>
          )}
          {report.result.sections.map((section) => {
            const grade = report.scores?.principles.find(
              (p) => p.name === section.principle,
            );
            return (
              <details key={section.principle}>
                <summary>
                  {section.priority ? `Priority ${section.priority} · ` : ""}
                  {section.principle}
                  {grade &&
                    (grade.score === null
                      ? " · Score withheld"
                      : ` · ${grade.score}/${grade.maximum}`)}
                  {grade && grade.score != null && (
                    <span className="paid-grade" aria-hidden="true">
                      <i
                        style={{
                          width: (grade.score * 100) / grade.maximum + "%",
                        }}
                      />
                    </span>
                  )}
                </summary>
                <p>{section.finding}</p>
                <p>
                  <strong>Evidence limitation</strong> · {section.uncertainty}
                </p>
                <p>
                  <strong>Recommended change</strong> · {section.action}
                </p>
                {section.challenge && (
                  <p>
                    <strong>Alternative interpretation</strong> ·{" "}
                    {section.challenge}
                  </p>
                )}
                {section.example && (
                  <p>
                    <strong>Illustrative improvement</strong> ·{" "}
                    {section.example}
                  </p>
                )}
                <details>
                  <summary>View supporting evidence</summary>{" "}
                  <SectionEvidence section={section} source={source} />
                </details>
              </details>
            );
          })}
          <p>
            <a href="/bespoke-solutions?from=report#conversation">
              Need a tool to act on these findings? Talk to Pinky · £50 kickoff
              →
            </a>
          </p>
        </div>
      ) : report.status === "needs_help" ? (
        <div>
          <CustomerError
            unexpected
            message={
              report.stopReason
                ? stopReasons[report.stopReason][1]
                : "We couldn’t finish this assessment."
            }
          >
            <span>
              Your order is saved. You don’t need to upload or pay again.
            </span>
          </CustomerError>
          {!report.qualityHold &&
          !report.stopReason &&
          onRetry &&
          report.orderId &&
          report.framework ? (
            <button
              type="button"
              className="button secondary"
              disabled={retrying}
              onClick={async () => {
                setRetrying(true);
                setRetryError("");
                try {
                  await onRetry(report);
                } catch (e) {
                  setRetryError(
                    e instanceof Error
                      ? e.message
                      : "Could not retry this assessment.",
                  );
                } finally {
                  setRetrying(false);
                }
              }}
            >
              {retrying ? "Queuing retry…" : "Retry assessment"}
            </button>
          ) : (
            <a href={"/feedback?from=/reviews/" + reviewId}>
              Contact us about this assessment.
            </a>
          )}
          {retryError && <CustomerError message={retryError} />}
        </div>
      ) : !report.processing ? (
        <p role="status">
          Preparing this assessment. You can return to it in My Progress.
        </p>
      ) : null}
    </article>
  );
}

function AssessmentComparison({
  reports,
  reviewId,
}: {
  reports: PurchasedReport[];
  reviewId: string;
}) {
  const comparisons = (["excellence", "claims", "report"] as const)
    .map((framework) => {
      const candidates = reports.filter(
        (r) => r.framework === framework && r.result,
      );
      const levels = new Set<string>();
      const versions = candidates.filter((r) => {
        const level = r.sourceTier ?? r.tier;
        if (levels.has(level)) return false;
        levels.add(level);
        return true;
      });
      return { framework, versions };
    })
    .filter(({ versions }) => versions.length > 1);
  if (!comparisons.length) return null;
  return (
    <section
      tabIndex={-1}
      id="assessment-comparison"
      className="assessment-comparison"
      aria-labelledby="assessment-comparison-title"
    >
      <h3 id="assessment-comparison-title">Compare intelligence levels</h3>
      {comparisons.map(({ framework, versions }) => (
        <details key={framework}>
          <summary>{frameworkNames[framework]}</summary>
          {versions.some(
            (r) =>
              !r.methodologyVersion ||
              r.methodologyVersion !== versions[0].methodologyVersion,
          ) && (
            <p>
              Methodology versions differ or were not recorded. Review the
              evidence and criteria before comparing scores.
            </p>
          )}
          <div className="assessment-comparison-grid">
            {versions.map((report) => (
              <section key={report.orderId ?? report.tier}>
                <h4>{assessmentTierNames[report.sourceTier ?? report.tier]}</h4>
                <p>
                  {report.scores?.overall == null
                    ? "Overall score withheld"
                    : `${report.scores.overall}/100`}
                  {report.methodologyVersion
                    ? ` · Methodology ${report.methodologyVersion}`
                    : ""}
                </p>
                <p>{report.result?.summary}</p>
                {report.result?.sections.map((section) => (
                  <details key={section.principle}>
                    <summary>{section.principle}</summary>
                    <p>{section.finding}</p>
                    <p>{section.uncertainty}</p>
                    <p>{section.action}</p>
                    {section.challenge && <p>{section.challenge}</p>}
                    {section.example && <p>{section.example}</p>}
                    <ul>
                      {section.criteria?.map((criterion) => (
                        <li key={criterion.id}>
                          <strong>{criterion.question}</strong> ·{" "}
                          {criterion.score == null
                            ? "Unscored"
                            : `${criterion.score}/4`}
                          <p>{criterion.rationale}</p>
                          {criterion.evidence.map((evidence) => (
                            <blockquote key={evidence.page + evidence.quote}>
                              {evidence.quote}{" "}
                              <a
                                href={`/reviews/${reviewId}/source?page=${evidence.page}`}
                              >
                                PDF page {evidence.page}
                              </a>
                            </blockquote>
                          ))}
                        </li>
                      ))}
                    </ul>
                  </details>
                ))}
                {report.orderId && (
                  <a
                    href={"#" + paidAssessmentAnchor(report.orderId, framework)}
                  >
                    Open full assessment
                  </a>
                )}
              </section>
            ))}
          </div>
        </details>
      ))}
    </section>
  );
}

export function SectionEvidence({
  section,
  source,
}: {
  section: NonNullable<PurchasedReport["result"]>["sections"][number];
  source: (page: number) => string;
}) {
  return (
    <>
      {" "}
      {section.criteria ? (
        <ul className="paid-criteria">
          {section.criteria.map((c) => (
            <li key={c.id}>
              <details>
                <summary>
                  {c.question} ·{" "}
                  <span>
                    {c.status === "not_applicable"
                      ? "Not applicable"
                      : c.status === "unassessable"
                        ? "Insufficient evidence"
                        : c.status === "not_demonstrated"
                          ? "Not demonstrated · 0/4"
                          : c.score === null
                            ? "Unscored"
                            : c.score + "/4"}
                  </span>
                </summary>
                {c.limitation && <p>{c.limitation}</p>}
                <p>{c.rationale}</p>
                {c.improvement && (
                  <aside>
                    <strong>Suggested change</strong>
                    <p>{c.improvement}</p>
                  </aside>
                )}
                {c.anchorReason && c.anchorReason !== c.rationale && (
                  <p>
                    <strong>Why this score</strong> · {c.anchorReason}
                  </p>
                )}
                {c.visualPages.length > 0 && (
                  <p>
                    Inspected PDF pages{" "}
                    {c.visualPages.map((n, i) => (
                      <span key={n}>
                        {i > 0 && ", "}
                        <a href={source(n)}>{n}</a>
                      </span>
                    ))}
                  </p>
                )}
                {c.evidence.map((e) => (
                  <details className="ur-source" key={e.page + e.quote}>
                    <summary>Read extract · PDF page {e.page}</summary>
                    <blockquote>
                      {e.quote}{" "}
                      <a href={source(e.page)}>Open PDF page {e.page} →</a>
                    </blockquote>
                  </details>
                ))}
              </details>
            </li>
          ))}
        </ul>
      ) : (
        section.evidence.map((e) => (
          <blockquote key={e.page + e.quote}>
            {e.quote} <a href={source(e.page)}>PDF page {e.page}</a>
          </blockquote>
        ))
      )}
    </>
  );
}
