import { useEffect, useState, useRef } from "react";
import { ProcessingStatus } from "./processing-status";
import { ReviewLearning } from "./review-learning";
import { REPORT_VERSION } from "@/lib/report-methodology";
import type { PurchasedReport } from "@/lib/paid-assessments";
import { assessmentTierNames } from "@/lib/assessment-pricing";
import { frameworkNames } from "@/lib/rubric";
import { HumanReviewDelivery } from "./human-review-operations";
import {
  assessmentProgressLabel,
  paidAssessmentAnchor,
} from "@/lib/paid-assessment-progress";

export function PaidAssessmentReports({
  reports,
  reviewId,
  human,
  founderRecord = false,
  onRetry,
}: {
  reports: PurchasedReport[];
  reviewId: string;
  human: boolean;
  founderRecord?: boolean;
  onRetry?: (report: PurchasedReport) => Promise<void>;
}) {
  const [learning, setLearning] = useState("");
  const restored = useRef("");
  useEffect(() => {
    if (founderRecord) return;
    const hash = location.hash;
    if (!hash.startsWith("#paid-assessment-") || restored.current === hash)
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
    <div className="purchased-perspectives" id="private-paid-reports">
      {reports.some((report) => report.status === "preparing") && (
        <p>
          You can leave this page. Your assessment will keep running and you can
          return through My Reports.
        </p>
      )}
      {human && <HumanReviewDelivery reviewId={reviewId} />}
      {reports.map((report) => {
        const key = [report.orderId, report.tier, report.framework].join("-");
        return (
          <PaidPerspective
            key={key}
            report={report}
            source={source}
            learning={learning === key}
            onLearn={() => setLearning(key)}
            onClose={() => setLearning("")}
            onRetry={onRetry}
          />
        );
      })}
    </div>
  );
}
function PaidPerspective({
  report,
  source,
  learning,
  onLearn,
  onClose,
  onRetry,
}: {
  report: PurchasedReport;
  source: (page: number) => string;
  learning: boolean;
  onLearn: () => void;
  onClose: () => void;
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
        {assessmentTierNames[report.tier]} · Private assessment
        {report.founder && " · Founder mode"}
      </p>
      <h3>
        {report.framework
          ? frameworkNames[report.framework]
          : "Your assessment"}
      </h3>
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
        <button onClick={onLearn}>Explore the methodology</button>
      )}
      {learning && report.framework && report.status !== "needs_help" && (
        <div className="paid-learning">
          <button onClick={onClose}>Close methodology</button>
          <ReviewLearning
            framework={report.framework}
            version={REPORT_VERSION}
            state={report.result ? "ready" : "preparing"}
            processing={report.processing}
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
          <p>{report.result.summary}</p>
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
                  {section.criteria ? (
                    <ul>
                      {section.criteria.map((c) => (
                        <li key={c.id}>
                          <strong>{c.question}</strong> ·{" "}
                          {c.score === null ? "Unscored" : c.score + "/4"}
                          <p>{c.rationale}</p>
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
                            <blockquote key={e.page + e.quote}>
                              {e.quote}{" "}
                              <a href={source(e.page)}>PDF page {e.page}</a>
                            </blockquote>
                          ))}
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
                </details>
              </details>
            );
          })}
        </div>
      ) : report.status === "needs_help" ? (
        <div>
          <p>Your assessment and any completed work are saved.</p>
          {onRetry && report.orderId && report.framework ? (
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
            <a href="/feedback">Contact us about this assessment.</a>
          )}
          {retryError && <p role="alert">{retryError}</p>}
        </div>
      ) : !report.processing ? (
        <p role="status">
          Preparing this assessment. You can return to it in My Reports.
        </p>
      ) : null}
    </article>
  );
}
