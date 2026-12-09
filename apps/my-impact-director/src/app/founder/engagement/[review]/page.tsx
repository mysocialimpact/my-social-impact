import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireFounderPage } from "@/lib/founder-page";
import {
  engagementRecord,
  engagementHistory,
  relationship,
  engagementFeedback,
} from "@/lib/founder-engagement";
import { engagementTime, sourceLabels } from "@/lib/engagement-options";
import { reportStages } from "@/lib/report-context";
import { frameworkNames, type Framework } from "@/lib/rubric";
import { FollowupEditor } from "@/components/followup-editor";
import { EngagementInspection } from "@/components/engagement-inspection";
import { ProfileSource } from "@/components/founder-profile-actions";
import {
  assessmentTierNames,
  type AssessmentTier,
} from "@/lib/assessment-pricing";
export const metadata = { title: "Assessment record · Founder Dashboard" };
export default async function AssessmentRecord({
  params,
}: {
  params: Promise<{ review: string }>;
}) {
  const { review } = await params,
    actor = await requireFounderPage(
      "/founder/engagement/" + encodeURIComponent(review),
    );
  if (!z.uuid().safeParse(review).success) notFound();
  const r = await engagementRecord(review);
  if (!r) notFound();
  const person = String(r.person),
    [profile, history, feedback] = await Promise.all([
      relationship(person),
      engagementHistory(person, review),
      engagementFeedback(person, review),
    ]);
  if (!profile) notFound();
  const own = r.canonical_owner === actor.id,
    perspective = frameworkNames[r.framework as Framework] || "Combined review";
  const timeline = [
    ...history,
    {
      at: r.uploaded,
      label:
        r.consent_version === "founder-invitation-v1"
          ? "Shared review saved"
          : "Report uploaded",
    },
    { at: r.started, label: "Assessment started" },
    ...(r.completed || r.processing === "failed"
      ? [
          {
            at: r.updated_at,
            label: r.completed ? "Assessment completed" : "Assessment failed",
          },
        ]
      : []),
    ...(r.first_viewed_at &&
    !history.some((e) => e.label === "Digital review viewed")
      ? [{ at: r.first_viewed_at, label: "First recorded review view" }]
      : []),
  ].sort(
    (a, b) =>
      new Date(String(b.at)).getTime() - new Date(String(a.at)).getTime(),
  );
  return (
    <div className="crm">
      <header className="crm-head">
        <Link href="/founder/engagement">← Customer engagement</Link>
        <h1>{String(r.org || r.title || "Assessment record")}</h1>
        <p>
          {String(r.title)} · {perspective}
        </p>
      </header>
      <main className="crm-content">
        <div className="crm-summary">
          {Object.entries({
            Customer: profile.name || "Name unavailable",
            Email: profile.verified
              ? profile.email
              : "Verified address unavailable",
            Source: sourceLabels[r.source as keyof typeof sourceLabels],
            "Report stage":
              reportStages[r.stage as keyof typeof reportStages] ||
              "Not recorded",
            Processing: String(r.processing),
            "Headline score":
              r.overall != null
                ? String(Math.round(Number(r.overall))) + "/100"
                : "Not available",
            Intelligence:
              assessmentTierNames[r.tier as AssessmentTier] || "Free review",
            Uploaded: engagementTime(r.uploaded),
            Completed: r.completed
              ? engagementTime(r.updated_at)
              : "Not recorded",
          }).map(([l, v]) => (
            <div key={l}>
              <small>{l}</small>
              <strong>{v}</strong>
            </div>
          ))}
        </div>
        {!!r.registered && (
          <p>
            <Link href={"/founder/people/" + encodeURIComponent(person)}>
              Open customer profile →
            </Link>
          </p>
        )}
        <section id="source-pdf">
          <h2>Original PDF</h2>
          {own || r.pdf_permission ? (
            <ProfileSource
              url={
                own
                  ? "/api/reviews/" + review + "/source"
                  : "/api/founder/source/" + r.report
              }
            />
          ) : (
            <p>The owner has not shared the PDF with the founding team.</p>
          )}
        </section>
        <EngagementInspection
          review={review}
          permitted={Boolean(own || r.assessment_permission)}
          record={profile}
          title={String(r.title)}
          perspective={perspective}
          offerBundle={r.commercial_model === "snapshot_v1" && !r.tier && !own}
          outreach={r.source === "outreach"}
        />
        <FollowupEditor record={profile} />
        <section>
          <h2>Review feedback</h2>
          {!feedback.length && <p>No feedback recorded for this assessment.</p>}
          {feedback.map((f) => (
            <article className="crm-entry" key={String(f.id)}>
              <Link href={"/admin?feedback=" + f.id + "#feedback-learning"}>
                {engagementTime(f.created_at)} · Open feedback →
              </Link>
              <strong>
                {[
                  f.rating ? f.rating + "/5" : null,
                  f.report_score != null
                    ? "Report score " + f.report_score
                    : null,
                  reportStages[f.report_stage as keyof typeof reportStages],
                  f.section,
                  f.theme,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </strong>
              {!!f.comment && <p>{String(f.comment)}</p>}
              {!!f.upgrade_barrier && (
                <p>Upgrade barrier · {String(f.upgrade_barrier)}</p>
              )}
              <small>
                {f.reply_consent
                  ? "Reply requested"
                  : "No reply permission recorded"}
              </small>
            </article>
          ))}
        </section>
        <section>
          <h2>Recorded activity</h2>
          <ol className="crm-history">
            {timeline.map((e, i) => (
              <li key={i}>
                <time>{engagementTime(e.at)}</time>
                <span>
                  {String(e.label)}
                  {"detail" in e && e.detail ? " · " + String(e.detail) : ""}
                </span>
              </li>
            ))}
          </ol>
        </section>
      </main>
    </div>
  );
}
