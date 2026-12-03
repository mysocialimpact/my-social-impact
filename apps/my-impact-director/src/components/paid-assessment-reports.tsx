import type { PurchasedReport } from "@/lib/paid-assessments";
import { assessmentTierNames } from "@/lib/assessment-pricing";
import { frameworkNames } from "@/lib/rubric";
import { HumanReviewDelivery } from "./human-review-operations";

export function PaidAssessmentReports({
  reports,
  reviewId,
  human,
}: {
  reports: PurchasedReport[];
  reviewId: string;
  human: boolean;
}) {
  const source = (page: number) => `/reviews/${reviewId}/source?page=${page}`;
  return (
    <div className="purchased-perspectives" id="private-paid-reports">
      {human && <HumanReviewDelivery reviewId={reviewId} />}
      {reports.map((report, index) => (
        <article key={`${report.tier}-${report.framework}-${index}`}>
          <p className="snapshot-label">
            {assessmentTierNames[report.tier]} · Private assessment
          </p>
          <h3>
            {report.framework
              ? frameworkNames[report.framework]
              : "Your assessment"}
          </h3>
          {report.result ? (
            <>
              <p>{report.result.summary}</p>
              <p className="snapshot-caption">
                {report.model
                  ? `Model used for this assessment: ${report.model}.`
                  : "The model used for this assessment was not recorded."}
              </p>
              {report.result.sections.map((section) => (
                <details key={section.principle}>
                  <summary>
                    {section.priority ? `Priority ${section.priority} · ` : ""}
                    {section.principle}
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
              ))}
            </>
          ) : report.status === "needs_help" ? (
            <p>
              Your payment is saved.{" "}
              <a href="/feedback">
                Contact us about completing this assessment.
              </a>
            </p>
          ) : (
            <p role="status">
              Preparing this assessment. You can return to it in My Reports.
            </p>
          )}
        </article>
      ))}
    </div>
  );
}
