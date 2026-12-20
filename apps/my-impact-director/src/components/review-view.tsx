"use client";
import type { Membership } from "@/lib/challenge";
import { Unwrap } from "./challenge-journey";
import { ChallengeProfile } from "./challenge-profile";
import { ChallengeWelcome } from "./challenge-welcome";
import { SnapshotEdition } from "./snapshot-edition";
import { SnapshotOffers } from "./snapshot-offers";
import { ReviewPreview } from "./review-preview";
import { reviewPreview, type ReviewPreviewData } from "@/lib/review-editorial";
import { useSearchParams } from "next/navigation";
import { ReviewLearning } from "./review-learning";
import { REPORT_VERSION } from "@/lib/report-methodology";
import type { Processing } from "@/lib/review-timing";
import { Feedback } from "./feedback";
import { perspectives } from "@/lib/review-proposition";
import { isOnboardingTest } from "@/lib/onboarding-test";
import { AssessmentCheckout } from "./assessment-checkout";
import { PageHero } from "./page-hero";
import Link from "next/link";
import {
  ReviewExperience,
  selectReviewView,
  type ExperienceReview,
} from "./review-experience";
import { Arrow } from "./icons";
import { useEffect, useRef, useState } from "react";
import { api, useSession } from "./session";
import { useReportAction } from "./action-bar";
import { SaveReview } from "./save-review";
import { ReviewResults } from "./review-results";
import type { ReviewResult } from "@/lib/pipeline";
import type { Page } from "@/lib/assessment";
type Review = {
  challenge?: Membership;
  version?: string;
  commercial_model?: string;
  processing?: Processing;
  ingestion?: ExperienceReview["ingestion"];
  full?: boolean;
  preview?: ReviewPreviewData | null;
  framework?: ExperienceReview["framework"];
  id: string;
  title: string;
  organisation: string;
  status: string;
  stage: number;
  visual_cursor: number;
  error_message: string | null;
  created_at: string;
  result: ReviewResult | null;
  pages: Page[] | null;
  expires_at: string;
};
const phases = [
  "Reading your report",
  "Reading tables, charts and scans",
  "Understanding the reporting context",
  "Building the material claims register",
  "Claims Code · Evidence",
  "Claims Code · Proportion",
  "Claims Code · Transparency",
  "Claims Code · Balance",
  "Claims Code · Learning",
  "Excellence · Purpose",
  "Excellence · Leadership",
  "Excellence · Data",
  "Excellence · Delivery",
  "Excellence · Communications",
  "Validating findings and preparing your action plan",
];
export function ReviewView({
  id,
  sourcePage,
  checkout,
  suggested,
  foundingRemaining,
}: {
  id: string;
  sourcePage?: number;
  foundingRemaining?: number | null;
  suggested?: import("@/lib/commercial-policy-types").TierValues;
  checkout?: { live: boolean; selling: boolean };
}) {
  const searchParams = useSearchParams();
  const audience = searchParams.get("audience");
  const previous = useRef<{ id: string; status: string } | null>(null);
  const [reading, setReading] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);
  const [retryError, setRetryError] = useState("");
  const setReportAction = useReportAction();
  const { user, loading, error: sessionError } = useSession(),
    [review, setReview] = useState<Review | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!user) return;
    let stopped = false,
      timer: ReturnType<typeof setTimeout>;
    let inFlight = false;
    async function refresh() {
      if (stopped || inFlight) return;
      inFlight = true;
      try {
        const d = await api(
          "/api/reviews/" +
            id +
            (sourcePage === undefined ? "" : "?sourcePage=" + sourcePage),
        );
        if (stopped) return;
        if (
          previous.current?.id === id &&
          previous.current.status !== "complete" &&
          d.status === "complete"
        ) {
          const url = new URL(location.href);
          if (!url.searchParams.has("from")) {
            url.searchParams.set("from", "completion");
            history.replaceState(null, "", url);
          }
        }
        if (
          d.framework &&
          d.framework !== "document" &&
          d.status !== "complete"
        )
          setReading(id);
        previous.current = { id, status: d.status };
        setReview(d);
        window.dispatchEvent(new Event("mid-workspace-refresh"));
        setError("");
        if (
          !["complete", "failed"].includes(d.status) ||
          (d.status === "complete" && d.delivery?.state === "pending")
        )
          timer = setTimeout(refresh, 5000);
      } catch (e) {
        if (!stopped) {
          setError(e instanceof Error ? e.message : "Please try again.");
          if (
            previous.current?.id === id &&
            previous.current.status !== "complete"
          )
            timer = setTimeout(refresh, 5000);
        }
      } finally {
        inFlight = false;
      }
    }
    const requestedRefresh = () => {
      clearTimeout(timer);
      void refresh();
    };
    window.addEventListener("mid-review-refresh", requestedRefresh);
    window.addEventListener("focus", requestedRefresh);
    void refresh();
    return () => {
      window.removeEventListener("mid-review-refresh", requestedRefresh);
      window.removeEventListener("focus", requestedRefresh);
      stopped = true;
      clearTimeout(timer);
    };
  }, [user, id, busy, sourcePage]);
  useEffect(() => {
    if (
      review?.challenge?.festive ||
      review?.preview ||
      (review?.result && user?.founder && audience === "visitor")
    )
      setReportAction({
        id,
        status: review.status,
        stage: review.stage,
        publication: true,
      });
    else if (review && !review.framework)
      setReportAction({ id, status: review.status, stage: review.stage });
  }, [id, review, setReportAction, user?.founder, audience]);
  useEffect(() => () => setReportAction(null), [id, setReportAction]);
  if (loading) return <p role="status">Opening your private review…</p>;
  if (sessionError) return <div className="alert error">{sessionError}</div>;
  if (!user)
    return (
      <>
        <PageHero>
          <h1>This review is private.</h1>
          <p>
            Return in the browser you used to upload it, or use your saved email
            link.
          </p>
        </PageHero>
        <SaveReview returning />
        <Link href="/review">Start a new review →</Link>
      </>
    );
  if (
    !error &&
    review?.id === id &&
    sourcePage === undefined &&
    review.status === "complete" &&
    review.framework !== "document" &&
    !review.preview &&
    (!review.result ||
      (review.framework && !review.result.scores?.[review.framework]))
  )
    return (
      <div className="alert" role="alert">
        This review is marked complete, but its saved result is unavailable.{" "}
        <Link href="/reviews">Return to My Progress</Link>
      </div>
    );
  if (
    review?.id === id &&
    sourcePage === undefined &&
    (reading === id ||
      (review.challenge?.festive && searchParams.get("unwrap") === "1")) &&
    !(review.status === "complete" && searchParams.get("results") === "1") &&
    review.framework &&
    review.framework !== "document"
  ) {
    const failed =
      review.status === "failed" || review.ingestion?.status === "failed";
    const ready =
      review.status === "complete" && !!(review.preview || review.result);
    if (review.challenge?.festive && !failed)
      return (
        <Unwrap
          ready={ready}
          read={review.ingestion?.status === "complete"}
          message={error || review.processing?.message}
          onOpen={() => {
            selectReviewView("results");
            setReading(null);
            window.scrollTo(0, 0);
          }}
        />
      );
    return (
      <div className="two-review immersive-review">
        <div className="review-stage">
          <ReviewLearning
            key={id}
            framework={review.framework}
            version={review.version ?? REPORT_VERSION}
            snapshot={review.commercial_model === "snapshot_v1"}
            state={ready ? "ready" : failed ? "failed" : "preparing"}
            processing={review.processing}
            connectionIssue={
              retryError ||
              (error
                ? "We couldn’t refresh the review status. Checking again shortly."
                : undefined)
            }
            failure={review.error_message || review.ingestion?.error_message}
            busy={retrying}
            onViewResults={() => {
              selectReviewView("results");
              setReading(null);
              window.scrollTo(0, 0);
            }}
            onRetry={async () => {
              setRetrying(true);
              setRetryError("");
              try {
                const target =
                  review.ingestion?.status === "failed"
                    ? review.ingestion.id
                    : id;
                await api("/api/reviews/" + target, {
                  method: "POST",
                  headers: { "content-type": "application/json" },
                  body: "{}",
                });
                window.dispatchEvent(new Event("mid-review-refresh"));
              } catch (e) {
                setRetryError(
                  e instanceof Error ? e.message : "Please try again.",
                );
              } finally {
                setRetrying(false);
              }
            }}
          />
        </div>
      </div>
    );
  }
  if (error)
    return (
      <div className="alert error" role="alert">
        {error} <button onClick={() => setBusy(!busy)}>Try again</button>
      </div>
    );
  if (review?.id !== id) return <p role="status">Loading your review…</p>;
  const founderPreview =
    user.founder && review.commercial_model === "snapshot_v1";
  const visitorPreview =
    founderPreview &&
    audience === "visitor" &&
    review.result &&
    review.result.framework
      ? reviewPreview(review.result, review.result.framework)
      : null;
  const preview = review.preview || visitorPreview;
  const edition =
    review.commercial_model === "snapshot_v1" &&
    review.framework === "excellence";
  const welcome = review.challenge?.pending ? (
    <ChallengeProfile
      membership={review.challenge}
      reviewId={id}
      organisation={review.organisation}
    />
  ) : review.challenge ? (
    <ChallengeWelcome
      membership={review.challenge}
      reviewId={id}
      preview={preview}
      score={review.result?.scores.excellence}
    />
  ) : null;
  if (edition && preview) {
    const login = visitorPreview
      ? "/reviews/" + id + "?audience=customer"
      : "/login?next=" + encodeURIComponent("/reviews/" + id + "?results=1");
    return (
      <>
        <SnapshotEdition
          extras={welcome}
          festive={review.challenge?.festive}
          reviewId={id}
          data={preview}
          foundingFullyAllocated={foundingRemaining === 0}
          title={review.title}
          organisation={review.organisation}
          account={
            <div className="se-register" id="save-progress">
              <div>
                <strong>Open your full digital report for free.</strong>
                <p>
                  Sign in to see where you can improve and read the evidence
                  behind your scores. Save your review in My Progress and return
                  any time to explore the other features in your My Impact
                  account.
                </p>
              </div>
              <Link href={login}>Sign in to save and open my report →</Link>
            </div>
          }
          offers={
            <SnapshotOffers
              hideDock
              review={id}
              login={login}
              remaining={foundingRemaining}
            />
          }
        />
        <Feedback
          from={"/reviews/" + id}
          reviewId={id}
          preview={!!visitorPreview}
        />
      </>
    );
  }
  if (review.preview || visitorPreview) {
    return (
      <>
        <ReviewPreview
          data={(review.preview || visitorPreview)!}
          perspective={
            perspectives.find((p) => p.id === review.framework)?.name ||
            "Selected review"
          }
          upgradeHref={
            visitorPreview
              ? undefined
              : "/login?next=" +
                encodeURIComponent(
                  "/reviews/" + id + "?results=1#snapshot-upgrades",
                )
          }
          href={
            visitorPreview
              ? "/reviews/" + id + "?audience=customer"
              : "/login?next=" + encodeURIComponent("/reviews/" + id)
          }
        />
        <Feedback
          from={"/reviews/" + id}
          reviewId={id}
          preview={!!visitorPreview}
        />
      </>
    );
  }
  if (review.framework && sourcePage === undefined) {
    const customerPreview = !!founderPreview && audience === "customer";
    const experienceReview = review as unknown as ExperienceReview;
    const readerReview = customerPreview
      ? {
          ...experienceReview,
          report_context: { stage: "published" as const, priorities: "" },
          siblings: experienceReview.siblings.filter((s) => s.id === id),
        }
      : experienceReview;
    const experience = (panel?: React.ReactNode) => (
      <>
        {!edition && welcome}
        <ReviewExperience
          key={review.id}
          review={readerReview}
          customerPreview={customerPreview}
          checkout={panel}
          suggested={suggested}
          foundingRemaining={foundingRemaining}
        />
        <Feedback
          from={"/reviews/" + id}
          reviewId={id}
          preview={customerPreview}
          fullReview={
            !!review.full &&
            !!user.emailVerified &&
            !!review.result &&
            review.status === "complete"
          }
        />
      </>
    );
    return (checkout || user.founder || user.founderInUserMode) &&
      user.emailVerified &&
      !user.anonymous &&
      review.status === "complete" &&
      review.framework !== "document" ? (
      <AssessmentCheckout
        key={JSON.stringify([
          id,
          user.id,
          user.founder,
          user.founderInUserMode,
        ])}
        review={id}
        organisation={
          review.organisation ||
          review.result?.context.organisation ||
          review.title
        }
        title={review.title}
        introduction={
          review.result?.editorialIntroduction || review.result?.actions.summary
        }
        live={checkout?.live ?? true}
        customerPreview={customerPreview}
        edition={edition}
        foundingRemaining={foundingRemaining}
        freeReader={!!review.full && review.commercial_model === "snapshot_v1"}
        selling={
          !!checkout?.selling &&
          !(checkout.live && isOnboardingTest(user.email))
        }
      >
        {experience}
      </AssessmentCheckout>
    ) : (
      experience()
    );
  }
  async function remove() {
    if (!window.confirm("Delete this report and its assessments permanently?"))
      return;
    try {
      await api("/api/reviews/" + id, { method: "DELETE" });
      window.location.assign("/reviews");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please try again.");
    }
  }
  if (sourcePage !== undefined) {
    const p = review.pages?.find((p) => p.page === sourcePage);
    return (
      <>
        <Link href={"/reviews/" + id} className="breadcrumb">
          ← Back to review
        </Link>
        <h1 style={{ fontSize: 40 }}>Source · Page {sourcePage}</h1>
        <p className="fine-print">
          {p
            ? (p.extraction === "ocr"
                ? "AI-transcribed scan"
                : "Extracted text") +
              ". Check the original for layout, images and transcription errors."
            : "Download the original file to inspect the cited page."}
        </p>
        <a
          className="button secondary small"
          href={`/api/reviews/${id}/source`}
        >
          Download original file
        </a>
        {p ? (
          <pre className="source-text">{p.text}</pre>
        ) : (
          <div className="alert">
            No extracted text is available for this page.
          </div>
        )}
      </>
    );
  }
  return (
    <>
      <PageHero id="review-progress">
        <div>
          <Link href="/reviews">← My saved reviews</Link>
          <p className="eyebrow">Your impact report review</p>
          <h1>{review.organisation || "A fresh perspective is on its way."}</h1>
        </div>
        <p className="hero-copy">{review.title}</p>
      </PageHero>
      <div className="toolbar">
        <a href={`/api/reviews/${id}/source`}>
          Download original report <Arrow diagonal />
        </a>
        <button className="danger-button" onClick={remove}>
          Delete report & review
        </button>
      </div>
      {review.status === "complete" && review.result ? (
        <>
          <section className="snapshot-choice-note">
            <h2>Your saved assessment.</h2>
            <p>
              This review uses the original combined methodology. Read the
              findings below or explore the complete paid reviews available for
              future reports.
            </p>
            <Link href="/pricing#ai">Compare complete review options →</Link>
          </section>
          <ReviewResults id={id} result={review.result} />
          <SaveReview id={id} />
        </>
      ) : (
        <div className="progress-card" id="processing-progress">
          {review.status === "failed" ? (
            <>
              <span className="badge failed">Needs attention</span>
              <h2>We couldn’t complete a reliable review.</h2>
              <p>{review.error_message}</p>
              <p>
                Your document is saved. No illustrative or incomplete scores
                have been published.
              </p>
              <button
                className="button primary"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  try {
                    await api("/api/reviews/" + id, { method: "POST" });
                  } catch (e) {
                    setError(
                      e instanceof Error ? e.message : "Please try again.",
                    );
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                Retry from the saved stage
              </button>
              <p className="fine-print">
                Still having trouble?{" "}
                <a href="mailto:marcus@mysocialimpact.org?subject=Impact%20review%20help">
                  Contact My Social Impact
                </a>
                .
              </p>
            </>
          ) : (
            <>
              <div className="spinner" aria-hidden="true" />
              <h2>Good insight starts with the evidence.</h2>
              <p>
                We’re reading your report and checking the evidence carefully.
                This can take several minutes. You can return to this page in
                the same browser; no account is needed.
              </p>
              <div role="status" aria-live="polite">
                <p className="progress-stage">
                  {phases[review.stage] || "Preparing your review"}
                  {review.stage === 1 && review.pages
                    ? ` · ${Math.min(review.visual_cursor, review.pages.length)}/${review.pages.length} pages`
                    : ""}
                </p>
                <progress
                  value={review.stage}
                  max={15}
                  aria-label="Processing stages completed"
                />
              </div>
              {review.error_message && (
                <div className="alert">{review.error_message}</div>
              )}
              <ol className="progress-list">
                {[
                  ["Read & map the document", 2],
                  ["Identify context & material claims", 4],
                  ["Review the Social Impact Claims Code", 9],
                  ["Review Social Impact Excellence", 14],
                  ["Validate & prepare recommendations", 15],
                ].map(([name, end], i) => (
                  <li
                    className={
                      review.stage < Number(end) &&
                      (!i || review.stage >= Number([0, 2, 4, 9, 14][i]))
                        ? "active"
                        : ""
                    }
                    key={name}
                  >
                    <span>
                      {review.stage >= Number(end)
                        ? "✓"
                        : String(i + 1).padStart(2, "0")}
                    </span>
                    {name}
                  </li>
                ))}
              </ol>
            </>
          )}
        </div>
      )}
      <Feedback
        from={"/reviews/" + id}
        reviewId={id}
        fullReview={
          !!review.full &&
          !!user.emailVerified &&
          !!review.result &&
          review.status === "complete"
        }
      />
      <p className="fine-print">
        Scheduled deletion:{" "}
        {new Date(review.expires_at).toLocaleDateString("en-GB")}. You can
        delete it sooner using the control above.
      </p>
    </>
  );
}
