"use client";
import { PaidAssessmentReports } from "./paid-assessment-reports";
import type { PurchasedReport } from "@/lib/paid-assessments";
import { useState } from "react";
import { api } from "./session";
import { FollowupDraft, type Relationship } from "./followup-editor";
import { ReviewResults } from "./review-results";
import { editorialNotes } from "@/lib/review-editorial";
import { ScoreAreas } from "./review-preview";
import { reviewPreview } from "@/lib/review-editorial";
import type { ReviewResult } from "@/lib/pipeline";
export function EngagementInspection({
  review,
  permitted,
  record,
  title,
  perspective,
  offerBundle,
  outreach,
}: {
  review: string;
  permitted: boolean;
  record: Relationship;
  title: string;
  perspective: string;
  offerBundle: boolean;
  outreach: boolean;
}) {
  const [details, setDetails] = useState<{
      paid?: PurchasedReport[];
      result: ReviewResult | null;
      report_context?: { priorities?: string };
    } | null>(null),
    [reason, setReason] = useState(""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  const r = details?.result,
    fw = r?.framework;
  const note = r?.editorialIntroduction || r?.actions.summary;
  return (
    <>
      <section id="assessment">
        <h2>Digital assessment</h2>
        {permitted ? (
          <>
            {!details ? (
              <form
                className="crm-note"
                onSubmit={async (e) => {
                  e.preventDefault();
                  setBusy(true);
                  try {
                    setDetails(
                      await api("/api/admin/" + review, {
                        method: "POST",
                        headers: { "content-type": "application/json" },
                        body: JSON.stringify({ reason }),
                      }),
                    );
                    setMessage("");
                  } catch (err) {
                    setMessage(String(err));
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                <label>
                  Reason for opening the assessment
                  <input
                    required
                    minLength={10}
                    maxLength={500}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                  />
                </label>
                <button className="button secondary" disabled={busy}>
                  Open digital assessment and record access
                </button>
                <p role="status">{message}</p>
              </form>
            ) : (
              <>
                <button onClick={() => setDetails(null)}>
                  Close assessment
                </button>
                {details.report_context?.priorities && (
                  <p>
                    <strong>Author’s comments</strong> ·{" "}
                    {details.report_context.priorities}
                  </p>
                )}
                {!!details.paid?.length && (
                  <PaidAssessmentReports
                    founderRecord
                    reviewId={review}
                    reports={details.paid}
                    human={false}
                  />
                )}
                {r && fw && r.version.includes("-snapshot-v1-") ? (
                  <>
                    <p>{note}</p>
                    <div className="snapshot-scores">
                      <ScoreAreas areas={reviewPreview(r, fw).areas} />
                    </div>
                    {editorialNotes(r, fw).map((n) => (
                      <article key={n.question}>
                        <h3>{n.heading}</h3>
                        <p>{n.detail}</p>
                        {!!n.evidence.length && (
                          <details>
                            <summary>View supporting evidence</summary>
                            {n.evidence.map((e, i) => (
                              <blockquote key={i}>
                                {e.quote} · PDF page {e.page}
                              </blockquote>
                            ))}
                          </details>
                        )}
                      </article>
                    ))}
                    <details>
                      <summary>Read the full assessment breakdown</summary>
                      <ReviewResults admin id={review} result={r} />
                    </details>
                  </>
                ) : r ? (
                  <ReviewResults admin id={review} result={r} />
                ) : (
                  <p>Assessment results are pending.</p>
                )}
              </>
            )}
          </>
        ) : (
          <p>
            Detailed findings and the author’s comments require current owner
            permission.
          </p>
        )}
      </section>
      <FollowupDraft
        key={String(!!details)}
        record={record}
        title={title}
        perspective={perspective}
        finding={note}
        offerBundle={offerBundle}
        outreach={outreach}
      />
    </>
  );
}
