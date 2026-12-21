import { CustomerError } from "@/components/customer-error";
import Image from "next/image";
import type { PurchasedReport } from "@/lib/paid-assessments";
import { assessmentTierNames } from "@/lib/assessment-pricing";
import {
  paidAssessmentAnchor,
  stopReasons,
} from "@/lib/paid-assessment-progress";
import { brief, displayScore } from "@/lib/publication";
import { frameworkNames, frameworkLogos, REVIEW_ORDER } from "@/lib/rubric";
import "./paid-dashboard.css";

function rating(report: PurchasedReport) {
  const score = report.scores?.overall;
  if (score == null) return "Awaiting checks";
  if (report.framework !== "report") return displayScore(score)?.label;
  return score < 40
    ? "Poor"
    : score < 60
      ? "Significant improvement needed"
      : score < 75
        ? "Adequate, with important weaknesses"
        : score < 90
          ? "Strong professional communication"
          : "Exceptional";
}

export function PaidDashboard({
  reports,
  reviewId,
}: {
  reports: PurchasedReport[];
  reviewId: string;
}) {
  const orders = Array.from(
    new Set(
      reports
        .filter((r) => r.orderId && r.completedSections != null)
        .map((r) => r.orderId!),
    ),
  );
  return orders.map((order) => {
    const group = REVIEW_ORDER.map((f) =>
      reports.find((r) => r.orderId === order && r.framework === f),
    );
    const first = group[0];
    if (!first || !group.every((r) => r !== undefined)) return null;
    const ready = group.every(
      (r) => r.status === "ready" && r.result && r.scores?.overall != null,
    );
    const failed = group.some((r) => r.status === "needs_help");
    const reason = group.find((r) => r.stopReason)?.stopReason;
    return (
      <section
        key={order}
        className="paid-board"
        aria-label={
          assessmentTierNames[first.sourceTier ?? first.tier] + " overview"
        }
      >
        <div className="paid-board-line">
          <strong>
            {assessmentTierNames[first.sourceTier ?? first.tier]}{" "}
            {first.founder ? "· Founder mode" : ""}
          </strong>
          <span>
            {ready
              ? "Report review"
              : failed
                ? "Review incomplete"
                : "In progress"}
          </span>
        </div>
        {failed && (
          <p role="status">
            <CustomerError
              unexpected
              message={
                reason
                  ? stopReasons[reason][1]
                  : "We couldn’t complete all three assessments."
              }
            />{" "}
            Your order is saved. Please{" "}
            <a href={"/feedback?from=/reviews/" + reviewId}>
              contact us about a review or refund
            </a>
            . You don’t need to pay again.
          </p>
        )}
        {!failed && !ready && (
          <p className="paid-intro">
            While we review your report, choose a presentation to see what we
            look for. You can switch at any time.
          </p>
        )}
        <div className="paid-grid">
          {group.map((r) => {
            const framework = r.framework!;
            const learning = r.status === "preparing";
            const available = r.status === "ready" && !!r.result;
            const link = "#" + paidAssessmentAnchor(order, framework);
            return (
              <a
                key={framework}
                href={link}
                onClick={
                  learning
                    ? (e) => {
                        if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey)
                          return;
                        // Keep the inline presentation as the fallback outside a tracked workspace.
                        if (
                          !window.dispatchEvent(
                            new CustomEvent("mid-open-presentation", {
                              cancelable: true,
                              detail: { order, framework },
                            }),
                          )
                        )
                          e.preventDefault();
                      }
                    : undefined
                }
                className="paid-tile"
                data-incomplete={!available}
              >
                <span className="paid-brand">
                  <Image
                    src={frameworkLogos[framework]}
                    alt=""
                    loading="eager"
                    width={200}
                    height={74}
                    sizes="64px"
                  />
                  <strong>{frameworkNames[framework]}</strong>
                </span>
                {available && r.scores?.overall != null ? (
                  <>
                    <strong className="paid-number">
                      {r.scores!.overall}
                      <small>/100</small>
                    </strong>
                    <b>{rating(r)}</b>
                    <span className="paid-bars" aria-hidden="true">
                      {r.scores!.principles.map((p) => (
                        <i key={p.name} style={{ flex: p.maximum }}>
                          <span
                            style={{
                              width: ((p.score ?? 0) * 100) / p.maximum + "%",
                            }}
                          />
                        </i>
                      ))}
                    </span>
                    <span>{r.result!.headline}</span>
                  </>
                ) : (
                  <b>
                    {r.status === "needs_help"
                      ? r.stopReason
                        ? stopReasons[r.stopReason][0]
                        : "Needs attention"
                      : available
                        ? "Ready to read"
                        : "Checking evidence"}
                  </b>
                )}
                <strong className="paid-link">
                  {learning
                    ? "Explore the slides"
                    : available
                      ? "Explore assessment"
                      : failed
                        ? "Review options"
                        : "View progress"}{" "}
                  <span aria-hidden="true">{learning ? "→" : "↓"}</span>
                </strong>
              </a>
            );
          })}
        </div>
        {ready && (
          <div className="paid-brief">
            <h3>
              What to act on <em>first.</em>
            </h3>
            {group.map((r) => (
              <div key={r.framework} className="paid-takeaway">
                <a href={"#" + paidAssessmentAnchor(order, r.framework!)}>
                  {frameworkNames[r.framework!]}{" "}
                  <span aria-hidden="true">↓</span>
                </a>
                <div>
                  <strong>Keep</strong> {r.result!.strength}
                  <br />
                  <strong>Address</strong> {r.result!.weakness}
                </div>
                <div>
                  <strong>First action</strong>{" "}
                  {brief(r.result!.sections[0].action, true)}
                </div>
              </div>
            ))}
            <p>
              These scores describe the report. They do not establish
              organisational maturity or verify outcomes.
            </p>
          </div>
        )}
      </section>
    );
  });
}
