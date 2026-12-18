"use client";
import { designReviewPath } from "@/lib/service-journeys";
import { perspectives } from "@/lib/review-proposition";
import { SnapshotResults } from "./snapshot-results";
import { CommercialTop } from "./report-commercial";
import { PageHero } from "./page-hero";
import { FounderInvitations } from "./review-invitation";
import { SharePublication } from "./share-publication";
import { ReportPublication } from "./report-publication";
import { ReviewMethodology } from "./report-intelligence";
import { ContributionPanel } from "./contribution-panel";
import { ReviewLearning } from "./review-learning";
import {
  isReportV2,
  reportRubricFor,
  REPORT_VERSION,
} from "@/lib/report-methodology";
import { SaveReview } from "./save-review";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { reviewJourneyPath } from "@/lib/funder-journey";
import { Arrow } from "./icons";
import Image from "next/image";
import { api, useSession } from "./session";
import { useReportAction } from "./action-bar";
import { ReviewResults } from "./review-results";
import type { ReviewResult } from "@/lib/pipeline";
import {
  type Framework,
  FRAMEWORKS,
  frameworkNames as names,
  frameworkLogos,
} from "@/lib/rubric";
export function selectReviewView(view: "learning" | "results") {
  const url = new URL(window.location.href);
  url.searchParams.set("results", view === "results" ? "1" : "0");
  if (!url.searchParams.has("from")) url.searchParams.set("from", "completion");
  url.hash = "";
  window.history.replaceState(null, "", url);
}

export type ExperienceReview = {
  can_invite?: boolean;
  report_context?: import("@/lib/report-context").ReportContext | null;
  commercial_model?: "snapshot_v1" | "legacy";
  free_perspective?: "claims" | "excellence" | null;
  available_free_perspectives?: ("claims" | "excellence")[];
  assessmentModels?: string[];
  id: string;
  version?: string;
  framework: "document" | Framework;
  status: string;
  stage: number;
  understanding_ready: boolean;
  full: boolean;
  emailEnabled: boolean;
  delivery?: { state: "accepted" | "pending" | "failed"; attempts: number };
  ingestion?: { id: string; status: string; error_message: string | null };
  organisation: string;
  title: string;
  error_message: string | null;
  result: ReviewResult | null;
  siblings: {
    id: string;
    framework: Framework;
    status: string;
    has_result?: boolean;
    version?: string;
  }[];
};
function EmailInvitation({
  id,
  full,
  delivery,
}: {
  id: string;
  full: boolean;
  delivery?: ExperienceReview["delivery"];
}) {
  const { user, loading: sessionLoading } = useSession();
  const [enabled, setEnabled] = useState<boolean | null>(null),
    [sent, setSent] = useState(false),
    [reusedVerification, setReusedVerification] = useState(false),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    let live = true;
    api("/api/save")
      .then((d) => {
        if (live) setEnabled(d.emailEnabled);
      })
      .catch(() => {
        if (live) setEnabled(false);
      });
    return () => {
      live = false;
    };
  }, []);
  useEffect(() => {
    if (
      !enabled ||
      sessionLoading ||
      !user?.emailVerified ||
      user.anonymous ||
      !user.email ||
      full
    )
      return;
    let active = true;
    api("/api/save", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ reviewId: id, email: user.email }),
    })
      .then((saved) => {
        if (active && saved.verified) {
          setReusedVerification(true);
          window.dispatchEvent(new Event("mid-review-refresh"));
        }
      })
      .catch(() => {
        if (active)
          setError(
            "We couldn’t connect your verified address. Please try again.",
          );
      });
    return () => {
      active = false;
    };
  }, [
    enabled,
    sessionLoading,
    user?.emailVerified,
    user?.anonymous,
    user?.email,
    full,
    id,
  ]);
  if (
    user?.emailVerified &&
    ((user?.emailVerified && !user.anonymous) || reusedVerification)
  )
    return null;
  return (
    <section className="review-email" id="email-delivery">
      <div>
        <h2>
          {(user?.emailVerified && !user.anonymous) || reusedVerification
            ? "Email confirmed."
            : "Your digital report link."}
        </h2>
        <p>
          {(user?.emailVerified && !user.anonymous) || reusedVerification
            ? "We’ll email a private link to your digital report. You can continue exploring or leave this page."
            : "Confirm your email. We’ll send a private link when your digital report is ready. You can close this page and get on with your day."}
        </p>
      </div>
      <div>
        {(user?.emailVerified && !user.anonymous) || reusedVerification ? (
          <div role="status">
            <p>
              {user?.email
                ? `Delivery address: ${user.email}`
                : "Your address is verified for this report."}
            </p>
            {delivery?.state === "accepted" ? (
              <p>
                The email service has accepted your report link for delivery.
                Check your inbox or spam folder.
              </p>
            ) : delivery?.state === "failed" ? (
              <>
                <p>
                  We’re sorry — your report is ready, but email delivery could
                  not be completed. You can open it in My Progress or retry
                  delivery.
                </p>
                <button
                  className="button primary"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    setError("");
                    try {
                      await api("/api/reviews/" + id, {
                        method: "POST",
                        headers: { "content-type": "application/json" },
                        body: JSON.stringify({ action: "retry-delivery" }),
                      });
                      setSent(true);
                      window.dispatchEvent(new Event("mid-review-refresh"));
                    } catch (e) {
                      setError(
                        e instanceof Error ? e.message : "Please try again.",
                      );
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  {sent ? "Delivery retry requested" : "Retry email delivery"}
                </button>
              </>
            ) : (
              <p>
                We’ll email a link to your digital report as soon as it’s ready.
                You can leave this page.
              </p>
            )}
          </div>
        ) : sent ? (
          <div role="status">
            <p>
              Check your inbox and confirm your address. Once confirmed, you can
              leave — we’ll send your report link when it’s ready.
            </p>
            <button className="subtle-button" onClick={() => setSent(false)}>
              Resend verification email
            </button>
          </div>
        ) : sessionLoading ? (
          <p role="status">Checking your account…</p>
        ) : user?.emailVerified && !user.anonymous ? (
          <p role="status">
            {error ||
              (enabled === false
                ? "Email delivery is currently unavailable. Your report remains available in My Progress."
                : "Connecting your verified email to this report…")}
          </p>
        ) : enabled ? (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              setError("");
              try {
                const saved = await api("/api/save", {
                  method: "POST",
                  headers: { "content-type": "application/json" },
                  body: JSON.stringify({
                    reviewId: id,
                    email:
                      user && !user.anonymous
                        ? user.email
                        : new FormData(e.currentTarget).get("email"),
                  }),
                });
                setReusedVerification(saved.verified === true);
                setSent(true);
              } catch (e) {
                setError(e instanceof Error ? e.message : "Please try again.");
              } finally {
                setBusy(false);
              }
            }}
          >
            {user && !user.anonymous ? (
              <p className="remembered-email">
                Your account email: <strong>{user.email}</strong>. Confirm it
                once for detailed report delivery.
              </p>
            ) : (
              <label>
                Email address
                <input
                  name="email"
                  defaultValue={user?.anonymous ? "" : user?.email || ""}
                  type="email"
                  autoComplete="email"
                  required
                  maxLength={254}
                />
              </label>
            )}
            <button className="button primary" disabled={busy}>
              {busy ? "Sending verification…" : "Confirm my email for delivery"}
            </button>
            <p className="fine-print">
              No marketing. Confirmed reports: 180 days. Verification links: 30
              minutes.
            </p>
          </form>
        ) : (
          <p className="email-unavailable">
            {enabled === null
              ? "Checking email delivery…"
              : "Email delivery is temporarily unavailable. Your free headline snapshot will remain available in this browser. We can’t send or unlock a detailed report by email until delivery is restored."}
          </p>
        )}
        {error && <p role="alert">{error}</p>}
      </div>
    </section>
  );
}
export function ReviewExperience({
  review: r,
  customerPreview = false,
  checkout,
  suggested,
}: {
  review: ExperienceReview;
  customerPreview?: boolean;
  checkout?: React.ReactNode;
  suggested?: import("@/lib/commercial-policy-types").TierValues;
}) {
  const { user: accountUser, loading: accountLoading } = useSession();
  const searchParams = useSearchParams();
  const fromFunders = searchParams.get("from") === "funders";
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const setAction = useReportAction();
  const framework = r.framework === "document" ? null : r.framework,
    complete = r.status === "complete" && !!r.result;
  const resultParam = searchParams.get("results");
  const results = resultParam === "1" || (complete && resultParam !== "0");
  const siblings = (r.siblings || [])
    .filter((s, i, a) => a.findIndex((x) => x.framework === s.framework) === i)
    .map((s) =>
      s.id === r.id ? { ...s, has_result: !!r.result, status: r.status } : s,
    );
  const snapshot = r.commercial_model === "snapshot_v1";
  const completedCount = siblings.filter(
    (s) => s.status === "complete" && s.has_result,
  ).length;
  const nextFramework = FRAMEWORKS.find(
    (f) =>
      !siblings.some(
        (s) => s.framework === f && s.status === "complete" && s.has_result,
      ),
  );
  useEffect(() => {
    const allDone = completedCount === 3;
    const nextAfterResults = complete && results;
    setAction({
      id: r.id,
      learning: !!framework && !results,
      publication:
        (!!framework && nextAfterResults) || (snapshot && !framework),
      status: r.status,
      stage: r.stage,
      contextTitle:
        r.status === "failed"
          ? "Your review needs attention."
          : framework
            ? complete
              ? allDone
                ? "All three reviews complete."
                : `You’ve completed ${completedCount || 1} of 3 reviews.`
              : r.full
                ? "Your report is being prepared."
                : "Your report is being prepared."
            : allDone
              ? "All three reviews complete."
              : completedCount
                ? `You’ve completed ${completedCount} of 3 reviews.`
                : "One report. Three reviews. Your progress.",
      contextDetail:
        r.status === "failed"
          ? "Retry your saved review or contact us for help."
          : framework
            ? complete
              ? r.full
                ? "Your results are ready to explore."
                : "Headline results now. Full report after email verification."
              : r.full
                ? "We’ll email you when it’s ready."
                : "Explore how we arrive at your score."
            : "Choose any review. We reuse this document.",
      primaryLabel: !framework
        ? allDone
          ? "Explore your reports"
          : completedCount
            ? "Explore your next review"
            : "Start your first free review"
        : complete
          ? nextAfterResults
            ? allDone
              ? "Explore your reports"
              : "Explore your next review"
            : "View your results"
          : r.status === "failed"
            ? "Resolve review issue"
            : "Explore the methodology",
      primaryHref: !framework
        ? allDone
          ? "/reviews"
          : "#choose-review"
        : nextAfterResults
          ? "/reviews"
          : complete
            ? "#review-results"
            : "#learning",
      onPrimary: !framework
        ? undefined
        : complete
          ? nextAfterResults
            ? undefined
            : viewResults
          : r.status === "failed"
            ? () => document.querySelector(".honest-status")?.scrollIntoView()
            : undefined,
      processingLabel: "Processing continues when you leave",
      ...(snapshot && !framework
        ? {
            contextTitle: r.free_perspective
              ? "Your free perspective is selected."
              : "Your report is ready for a perspective.",
            contextDetail: "One free snapshot per report.",
            primaryLabel: r.free_perspective
              ? "Return to your snapshot"
              : "Choose a perspective",
            primaryHref:
              r.free_perspective && siblings[0]
                ? "/reviews/" + siblings[0].id
                : "#choose-review",
          }
        : {}),
    });
  }, [
    r.id,
    r.status,
    r.stage,
    r.full,
    r.framework,
    r.result,
    complete,
    results,
    completedCount,
    nextFramework,
    setAction,
  ]);
  const recordedView = useRef("");
  useEffect(() => {
    if (!complete || !results || recordedView.current === r.id) return;
    recordedView.current = r.id;
    void api("/api/reviews/" + r.id, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "snapshot" }),
    })
      .then(() => window.dispatchEvent(new Event("mid-workspace-refresh")))
      .catch(() => {});
  }, [complete, results, r.id]);
  function viewResults() {
    selectReviewView("results");
    document.getElementById("review-results")?.scrollIntoView();
  }
  async function retrySaved(id: string) {
    setBusy(true);
    setError("");
    try {
      await api("/api/reviews/" + id, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{}",
      });
      window.location.reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please try again.");
      setBusy(false);
    }
  }
  async function choose(f: Framework) {
    if (accountLoading) return;
    if (!accountUser || (accountUser.anonymous && !snapshot)) {
      window.location.assign(
        `/login?mode=signup&next=${encodeURIComponent(reviewJourneyPath(r.id, fromFunders))}`,
      );
      return;
    }
    setBusy(true);
    setError("");
    try {
      const d = await api("/api/reviews/" + r.id, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ framework: f }),
      });
      const existing = r.siblings?.find((s) => s.id === d.id);
      window.location.assign(
        reviewJourneyPath(
          d.id,
          fromFunders,
          existing?.status === "complete" && existing.has_result,
        ),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please try again.");
      setBusy(false);
    }
  }
  function choiceLabel(f: Framework) {
    if (accountLoading) return "Checking your account…";
    const sibling = r.siblings?.find((s) => s.framework === f);
    return !sibling
      ? `Start ${names[f]} — free`
      : sibling.status === "complete" && sibling.has_result
        ? `View ${names[f]} results`
        : sibling.status === "failed" || sibling.status === "complete"
          ? `Resolve ${names[f]} review`
          : `View ${names[f]} progress`;
  }
  if (!framework && snapshot) {
    const selected = siblings.find((s) => s.framework === r.free_perspective);
    const offered = r.available_free_perspectives ?? ["claims", "excellence"];
    return (
      <section className="perspective-selection" id="choose-review">
        <header>
          <p className="snapshot-label">
            {r.organisation || "Your report"} · {r.title}
          </p>
          <h1>
            {selected ? (
              <>
                Your free <em>perspective.</em>
              </>
            ) : (
              <>
                Choose your free <em>perspective.</em>
              </>
            )}
          </h1>
          <p>
            {selected
              ? "Your choice is saved. Reopen the assessment to see progress, read your scores or explore a complete review."
              : "Choose one question to explore. You’ll see a short note about your report and its score before you sign in."}
          </p>
        </header>
        {r.status === "failed" ? (
          <div className="alert error">
            <p>{r.error_message || "Your PDF could not be prepared."}</p>
            <button
              className="button secondary"
              disabled={busy}
              onClick={() => retrySaved(r.id)}
            >
              Retry this PDF
            </button>
          </div>
        ) : (
          <div className="perspective-options">
            {perspectives
              .filter((p) => p.id !== "report")
              .map((p) => {
                const chosen = selected?.framework === p.id;
                const available =
                  !r.free_perspective &&
                  offered.includes(p.id as "claims" | "excellence");
                return (
                  <article key={p.id}>
                    <Image
                      src={"/brand/" + p.logo}
                      alt=""
                      width={60}
                      height={60}
                    />
                    <p className="snapshot-label">{p.name}</p>
                    <h2>{p.question}</h2>
                    <p>{p.pillars}</p>
                    {chosen ? (
                      <Link
                        className="button primary"
                        href={reviewJourneyPath(
                          selected.id,
                          fromFunders,
                          selected.status === "complete",
                        )}
                      >
                        {selected.status === "complete"
                          ? "Open my snapshot"
                          : "View progress"}{" "}
                        →
                      </Link>
                    ) : available ? (
                      <button
                        className="button primary"
                        disabled={busy || accountLoading}
                        onClick={() => choose(p.id)}
                      >
                        {busy ? "Opening…" : "Choose this snapshot →"}
                      </button>
                    ) : (
                      <span>
                        {r.free_perspective
                          ? "Available in the complete review"
                          : "Currently unavailable"}
                      </span>
                    )}
                  </article>
                );
              })}
          </div>
        )}
        <p className="perspective-design">
          <strong>The Impact Design Review</strong> examines design and
          communication and is included in paid reviews.
        </p>
        {error && <p role="alert">{error}</p>}
      </section>
    );
  }
  if (!framework)
    return (
      <div className="review-choice" id="choose-review">
        <PageHero>
          <div>
            {" "}
            <p className="eyebrow">
              One upload. Three methodologies. Your choice.
            </p>
            <h1>
              One report.
              <br />
              <em>Three ways to look closer.</em>
            </h1>
          </div>
          <div className="hero-copy">
            <p>
              {completedCount
                ? "Your workspace is ready. Open your results or explore another perspective. We reuse this document for each review."
                : "Choose your first free review. We’ll read and understand your document once, then apply the methodology you select."}
            </p>
            <p className="review-disclosure">
              <strong>Your reports stay in your account.</strong> Confirm your
              account email once for detailed results and report delivery.
              {!r.emailEnabled &&
                "Email delivery is currently unavailable; you can still use all three headline reviews."}
            </p>
          </div>
        </PageHero>
        {r.status === "failed" && (
          <div className="alert error">
            <h2>We’re really sorry — we couldn’t read your report.</h2>
            <p>{r.error_message}</p>
            <button
              className="button primary"
              disabled={busy || accountLoading}
              onClick={() => retrySaved(r.id)}
            >
              Retry reading the saved report
            </button>
            <Link href="/feedback?issue=upload">Help us make this better</Link>
          </div>
        )}
        <SaveReview id={r.id} />
        <div className="review-choices">
          {FRAMEWORKS.map((f) => (
            <section key={f}>
              <Image
                src={frameworkLogos[f]}
                alt={names[f]}
                width={140}
                height={140}
              />
              <h2>
                {f === "claims"
                  ? "Can your impact claims stand up to scrutiny?"
                  : f === "report"
                    ? "Does your impact report make an impact?"
                    : "What does your report reveal about how you manage impact?"}
              </h2>
              {f === "report" && (
                <p className="edit-attribution">
                  An Impact Report Excellence assessment developed by My Social
                  Impact.
                </p>
              )}
              <p>
                {f === "claims"
                  ? "Evidence. Proportion. Transparency. Balance. Learning."
                  : f === "report"
                    ? "Readability & Copy. Information Hierarchy. Visual Design. Storytelling. Data Presentation."
                    : "Purpose. Leadership. Data. Delivery. Communications."}
              </p>
              <button
                className="button primary"
                disabled={busy || accountLoading}
                onClick={() => choose(f)}
              >
                {choiceLabel(f)}
              </button>
            </section>
          ))}
        </div>
        <p role="status">
          {r.understanding_ready
            ? "Your document understanding is ready to reuse."
            : "We’re reading and indexing your document in the background."}
        </p>
        {error && <p role="alert">{error}</p>}
      </div>
    );
  return (
    <div
      className={
        "two-review two-review-" +
        framework +
        (results ? " review-result-page" : " immersive-review")
      }
    >
      {results && !complete && (
        <div className="immersive-meta">
          <Link className="review-back" href="/">
            ← Back to My Impact Director
          </Link>
          <div className="review-product-heading">
            <Image
              src={
                framework === "report"
                  ? "/brand/impact-design-review-transparent.png"
                  : frameworkLogos[framework]
              }
              alt={names[framework]}
              width={110}
              height={110}
            />
            <div>
              <p>
                Developed by{" "}
                <a href="https://mysocialimpact.org">My Social Impact</a>
              </p>
              <h1>{names[framework]}</h1>
              <p className="report-name" title={r.organisation || r.title}>
                {r.organisation || r.title}
              </p>
            </div>
          </div>
          <div className="honest-status" role="status">
            {complete ? (
              <>
                <strong>Your results are ready.</strong>{" "}
                <button onClick={viewResults}>
                  See my results <Arrow diagonal />
                </button>
              </>
            ) : r.status === "failed" || r.ingestion?.status === "failed" ? (
              <>
                <strong>
                  We’re really sorry — we couldn’t complete this review.
                </strong>{" "}
                {r.error_message || r.ingestion?.error_message}{" "}
                <button
                  disabled={busy || accountLoading}
                  onClick={() =>
                    retrySaved(
                      r.ingestion?.status === "failed" ? r.ingestion.id : r.id,
                    )
                  }
                >
                  Retry the saved review
                </button>
                <Link href={"/feedback?from=/reviews/" + r.id}>
                  Help us make this better
                </Link>
              </>
            ) : (
              <>
                <strong>
                  {r.understanding_ready
                    ? r.framework === "report"
                      ? r.stage === 16
                        ? "Inspecting rendered pages."
                        : r.stage >= 17
                          ? `Reviewing ${(isReportV2(r.version) ? reportRubricFor(r.version).map((p) => p[0]) : ["Clarity", "Storytelling", "Design", "Engagement", "Communication"])[r.stage - 17] || "your findings"}.`
                          : "Preparing your creative recommendations."
                      : "Your Impact Director is preparing your report."
                    : "Your Impact Director is reading your report."}
                </strong>{" "}
                {r.error_message ||
                  "You can leave this page; processing continues in the background."}
              </>
            )}
          </div>
        </div>
      )}
      <div id="review-results" className="review-stage">
        {complete && results && r.result ? (
          <>
            <SnapshotResults
              review={{ ...r, result: r.result }}
              framework={framework}
              suggested={suggested}
              checkout={
                snapshot ? (
                  checkout
                ) : (
                  <>
                    <CommercialTop
                      framework={framework}
                      organisation={r.organisation}
                    />
                    {checkout}
                  </>
                )
              }
              contribution={
                !accountLoading &&
                accountUser && (
                  <ContributionPanel
                    key={r.id + accountUser.id}
                    reviewId={r.id}
                  />
                )
              }
              save={
                !accountLoading &&
                (snapshot ? (
                  accountUser?.emailVerified ? (
                    <EmailInvitation
                      id={r.id}
                      full={r.full}
                      delivery={r.delivery}
                    />
                  ) : (
                    <SaveReview id={r.id} />
                  )
                ) : (
                  <EmailInvitation
                    id={r.id}
                    full={r.full}
                    delivery={r.delivery}
                  />
                ))
              }
              savedActions={
                snapshot &&
                r.full &&
                accountUser?.emailVerified && (
                  <>
                    {r.can_invite && !customerPreview && (
                      <FounderInvitations id={r.id} />
                    )}
                    <details className="snapshot-share">
                      <summary>Share this review</summary>
                      <SharePublication
                        id={r.id}
                        snapshot
                        preview={customerPreview}
                      />
                    </details>
                  </>
                )
              }
              legacy={
                !snapshot && (
                  <details className="snapshot-legacy">
                    <summary>
                      Open your original assessment and findings
                    </summary>
                    <ReportPublication
                      framework={framework}
                      result={r.result}
                      upgradeOffer={null}
                      archive
                      models={r.assessmentModels || []}
                      hasDetails={r.full}
                      canShare={r.full && !!accountUser?.emailVerified}
                      id={r.id}
                    />
                    {fromFunders && (
                      <p className="notice">
                        <Link className="text-link" href="/for-funders#talk">
                          Discuss these findings with Marcus in a 30-minute
                          funder chat →
                        </Link>
                      </p>
                    )}
                    {framework === "report" &&
                      r.result.version !== REPORT_VERSION && (
                        <div className="notice">
                          <p>
                            This is your preserved v{r.result.version}{" "}
                            assessment. The new methodology uses revised
                            pillars, weights and direct visual inspection.
                            Overall numeric publication is paused during beta
                            calibration.
                          </p>
                          <button
                            className="button secondary"
                            disabled={busy || accountLoading}
                            onClick={() => choose("report")}
                          >
                            Run the new art-director review
                          </button>
                        </div>
                      )}
                    {(r.siblings || []).some(
                      (s) => s.framework === "report" && s.id !== r.id,
                    ) &&
                      framework === "report" && (
                        <details>
                          <summary>
                            Other methodology versions for this document
                          </summary>
                          {r.siblings
                            .filter(
                              (s) => s.framework === "report" && s.id !== r.id,
                            )
                            .map((s) => (
                              <p key={s.id}>
                                <Link
                                  href={reviewJourneyPath(
                                    s.id,
                                    fromFunders,
                                    s.status === "complete",
                                  )}
                                >
                                  The Impact Design Review ·{" "}
                                  {s.version || "original version"} · {s.status}
                                </Link>
                              </p>
                            ))}
                        </details>
                      )}
                    {r.full && (
                      <details
                        className="full-review-details"
                        id="supporting-evidence"
                        data-chapter="Evidence"
                      >
                        <summary>
                          Explore the complete criterion-level assessment
                        </summary>
                        <ReviewResults id={r.id} result={r.result} appendix />
                      </details>
                    )}
                    <ReviewMethodology
                      framework={framework}
                      models={r.assessmentModels}
                      legacyDesign={r.result.version !== REPORT_VERSION}
                    />
                    {r.full && accountUser?.emailVerified && (
                      <SharePublication id={r.id} />
                    )}

                    <button
                      className="subtle-button"
                      onClick={() => {
                        selectReviewView("learning");
                        document
                          .getElementById("review-results")
                          ?.scrollIntoView();
                      }}
                    >
                      Explore the learning experience
                    </button>
                  </details>
                )
              }
            />
            <section
              className="support-cta"
              aria-labelledby="report-production-help"
            >
              <div>
                <h3 id="report-production-help">
                  Put your findings into practice.
                </h3>
                <p>
                  Purpose Works can help with writing, storytelling and design.
                  Plan a new report from £1,000 or a focused digital edition
                  from £500.
                </p>
                <p>
                  <Link href="/bespoke-solutions?from=report#conversation">
                    Need a better way to collect evidence? Explore a tool with
                    Pinky · £50 kickoff →
                  </Link>
                </p>
              </div>
              <Link href={designReviewPath + "#report-production"}>
                See report production options →
              </Link>
            </section>
          </>
        ) : (
          <ReviewLearning
            snapshot={snapshot}
            key={r.id}
            framework={framework}
            version={r.version || r.result?.version || REPORT_VERSION}
            state={
              complete
                ? "ready"
                : r.status === "failed" || r.ingestion?.status === "failed"
                  ? "failed"
                  : "preparing"
            }
            onViewResults={viewResults}
            onRetry={() =>
              retrySaved(
                r.ingestion?.status === "failed" ? r.ingestion.id : r.id,
              )
            }
            busy={busy}
            failure={r.error_message || r.ingestion?.error_message || error}
          />
        )}
      </div>
    </div>
  );
}
