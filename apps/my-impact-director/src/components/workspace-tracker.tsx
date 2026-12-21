"use client";
import { CustomerError } from "@/components/customer-error";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { assessmentTierNames } from "@/lib/assessment-pricing";
import { assessmentProgressActive } from "@/lib/paid-assessment-progress";
import { ReviewLearning, type LearningPositions } from "./review-learning";
import { REPORT_VERSION } from "@/lib/report-methodology";
import { PerspectiveOptions } from "./perspective-options";
import { usePathname } from "next/navigation";
import { api, useSession } from "./session";
import { REVIEW_ORDER, frameworkNames, type Framework } from "@/lib/rubric";
import {
  stateLabel,
  stateAction,
  snapshotAccess,
  paidAssessmentAccess,
  type Workspace,
  type AssessmentState,
} from "./workspace-types";
export function WorkspaceTracker() {
  const path = usePathname();
  // Unmount on leaving a report so no private titles, polling or sticky offsets persist.
  return path !== "/reviews" && /^\/reviews?(?:\/|$)/.test(path) ? (
    <ReportTracker />
  ) : null;
}

function ReportTracker() {
  const { user, loading } = useSession();
  const [workspace, setWorkspace] = useState<Workspace | null>(null),
    [workspaceOwner, setWorkspaceOwner] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const [expanded, setExpanded] = useState<boolean>();
  const [presentation, setPresentation] = useState<Framework | null>(null);
  const [positions, setPositions] = useState<LearningPositions>({
    excellence: 0,
    claims: 0,
    report: 0,
  });
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (presentation && !dialog.current?.open) dialog.current?.showModal();
  }, [presentation]);
  const strip = useRef<HTMLElement>(null);
  const path = usePathname();
  const id = path.match(/^\/reviews\/([0-9a-f-]{36})(?:\/|$)/i)?.[1];
  useEffect(() => {
    if (loading) return;
    if (!user) {
      setWorkspace(null);
      return;
    }
    let stopped = false,
      timer: ReturnType<typeof setTimeout>;
    let selected = false,
      refreshing = false,
      refreshRequested = false;
    async function refresh() {
      if (refreshing) {
        refreshRequested = true;
        return;
      }
      refreshing = true;
      try {
        const d = await api(
          id && selected ? "/api/workspace?review=" + id : "/api/workspace",
          id && !selected
            ? {
                method: "PUT",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({ review: id }),
              }
            : undefined,
        );
        if (!stopped) {
          setWorkspace(d.workspace || null);
          setWorkspaceOwner(user!.id);
          selected = true;
          setError("");
        }
      } catch (e) {
        if (!stopped)
          setError(
            e instanceof Error ? e.message : "Unable to refresh status.",
          );
      }
      refreshing = false;
      if (!stopped) {
        clearTimeout(timer);
        timer = setTimeout(refresh, refreshRequested ? 0 : 10000);
        refreshRequested = false;
      }
    }
    const requested = () => {
      clearTimeout(timer);
      void refresh();
    };
    window.addEventListener("mid-workspace-refresh", requested);
    window.addEventListener("mid-review-refresh", requested);
    window.addEventListener("focus", requested);
    void refresh();
    return () => {
      stopped = true;
      clearTimeout(timer);
      window.removeEventListener("mid-workspace-refresh", requested);
      window.removeEventListener("mid-review-refresh", requested);
      window.removeEventListener("focus", requested);
    };
  }, [id, path, user?.id, loading]);
  useEffect(() => {
    const el = strip.current;
    if (!el) return;
    const measure = () =>
      document.documentElement.style.setProperty(
        "--workspace-height",
        `${el.getBoundingClientRect().height}px`,
      );
    measure();
    const o = new ResizeObserver(measure);
    o.observe(el);
    return () => {
      o.disconnect();
      document.documentElement.style.removeProperty("--workspace-height");
    };
  }, [!!workspace, workspaceOwner, user?.id]);
  useEffect(() => {
    if (!workspace || workspaceOwner !== user?.id) return;
    const open = (event: Event) => {
      const { framework, order } = (
        event as CustomEvent<{ framework: Framework; order: string }>
      ).detail;
      const job = paidAssessmentAccess(workspace, framework);
      if (job?.orderId !== order || !assessmentProgressActive(job.generation))
        return;
      event.preventDefault();
      setPresentation(framework);
    };
    window.addEventListener("mid-open-presentation", open);
    return () => window.removeEventListener("mid-open-presentation", open);
  }, [workspace, workspaceOwner, user?.id]);
  async function start(f: Framework) {
    if (!workspace) return;
    if (!user || user.anonymous) {
      window.location.assign(
        `/login?mode=signup&next=${encodeURIComponent("/reviews/" + workspace.root_id)}`,
      );
      return;
    }
    setBusy(true);
    try {
      const d = await api("/api/reviews/" + workspace.root_id, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ framework: f }),
      });
      window.location.assign("/reviews/" + d.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please try again.");
      setBusy(false);
    }
  }
  if (
    !workspace ||
    workspaceOwner !== user?.id ||
    (user?.anonymous && workspace.commercial_model === "snapshot_v1")
  )
    return null;
  const ultimateReady = REVIEW_ORDER.every((f) => {
    const job = paidAssessmentAccess(workspace, f);
    return job?.tier === "ultimate" && job.generation === "completed";
  });
  const showAssessments =
    expanded ?? (!ultimateReady && !!workspace.paid_assessments?.length);
  const generating = REVIEW_ORDER.some((f) => {
    const job = paidAssessmentAccess(workspace, f);
    return job && assessmentProgressActive(job.generation);
  });
  const current = presentation && paidAssessmentAccess(workspace, presentation);
  function entry(f: Framework, a?: AssessmentState) {
    const paid = paidAssessmentAccess(workspace!, f);
    const access = a || paid ? null : snapshotAccess(workspace!, f);
    const label = paid?.label ?? access?.label ?? stateLabel(a);
    const olderResult =
      paid && paid.generation !== "completed"
        ? paidAssessmentAccess(workspace!, f, true)
        : null;
    const active = paid
      ? assessmentProgressActive(paid.generation)
      : label === "Preparing review" || label === "Reviewing";
    return (
      <div
        role="group"
        aria-label={frameworkNames[f]}
        className={
          "workspace-assessment state-" +
          label.toLowerCase().replaceAll(" ", "-")
        }
        key={f}
      >
        {generating ? (
          <button
            type="button"
            className="workspace-framework deck-trigger"
            aria-haspopup="dialog"
            aria-label={"Watch presentation — " + frameworkNames[f]}
            onClick={() => setPresentation(f)}
          >
            <span aria-hidden="true"></span>
            <span className="workspace-framework-long">
              {frameworkNames[f]}
            </span>
            <span className="workspace-framework-short">
              {f === "excellence"
                ? "Excellence"
                : f === "claims"
                  ? "Claims Code"
                  : "Design Review"}
            </span>
          </button>
        ) : (
          <span className="workspace-framework">
            <span className="workspace-framework-long">
              {frameworkNames[f]}
            </span>
            <span className="workspace-framework-short">
              {f === "claims"
                ? "Claims Code"
                : f === "excellence"
                  ? "Excellence"
                  : "The Impact Design Review"}
            </span>
          </span>
        )}
        <strong>
          {active && (
            <span
              className="processing-ring workspace-progress-ring"
              aria-hidden="true"
            />
          )}
          {a && !paid && workspace?.commercial_model === "snapshot_v1"
            ? "Free · "
            : ""}
          {label}
        </strong>
        {paid ? (
          <a
            href={paid.href}
            aria-label={`${paid.action} — ${frameworkNames[f]} · ${assessmentTierNames[paid.tier]}`}
          >
            {paid.action}
          </a>
        ) : a ? (
          <Link
            href={
              "/reviews/" +
              a.id +
              (label === "Completed" ? "?results=1&from=library" : "")
            }
            aria-label={`${stateAction(a)} — ${frameworkNames[f]}`}
            aria-current={path === "/reviews/" + a.id ? "page" : undefined}
          >
            {stateAction(a)}
          </Link>
        ) : access?.explore ? (
          <PerspectiveOptions
            reviewId={access.reviewId}
            framework={f}
            href={access.href}
            freePerspective={workspace!.free_perspective}
          />
        ) : access ? (
          <Link
            href={access.href}
            aria-label={access.action + " — " + frameworkNames[f]}
          >
            {access.action}
          </Link>
        ) : (
          <button
            aria-label={`Start review — ${frameworkNames[f]}`}
            disabled={busy}
            onClick={() => start(f)}
          >
            {stateAction(a)}
          </button>
        )}
        {paid && (
          <small className="workspace-assessment-detail">
            {assessmentTierNames[paid.tier]}
            {paid.detail ? ` · ${paid.detail}` : ""}
          </small>
        )}
        {paid &&
          a &&
          stateLabel(a) === "Completed" &&
          workspace?.commercial_model === "snapshot_v1" && (
            <Link
              className="workspace-assessment-detail"
              href={`/reviews/${a.id}?results=1&from=library#original-free-snapshot`}
            >
              Free Snapshot
              {a.score == null ? "" : ` · ${Math.round(a.score)}/100`}
            </Link>
          )}
        {olderResult && (
          <Link className="workspace-assessment-detail" href={olderResult.href}>
            View earlier results
          </Link>
        )}
      </div>
    );
  }
  return (
    <section
      ref={strip}
      className="workspace-tracker"
      aria-label="Your Impact Director workspace"
      data-report={workspace.id}
      data-expanded={showAssessments}
    >
      <div className="workspace-heading">
        <Link href={"/reviews/" + workspace.root_id}>MY REPORTS</Link>
        <p title={workspace.title}>
          <span className="workspace-organisation">
            {workspace.organisation || "Your report"} ·
          </span>{" "}
          <span className="workspace-document">{workspace.title}</span>
        </p>
        {generating && (
          <button
            type="button"
            aria-haspopup="dialog"
            className="study-methods"
            onClick={() => setPresentation("excellence")}
          >
            Explore all three methods →
          </button>
        )}
        <button
          className="tracker-disclosure"
          type="button"
          aria-expanded={showAssessments}
          aria-controls="workspace-assessments"
          onClick={() => setExpanded(!showAssessments)}
        >
          Review status{" "}
          <span aria-hidden="true">{showAssessments ? "−" : "+"}</span>
        </button>
      </div>
      <div
        id="workspace-assessments"
        className="workspace-assessments"
        aria-live="polite"
        aria-atomic="true"
      >
        {REVIEW_ORDER.map((f) =>
          entry(
            f,
            workspace.assessments.find((a) => a.framework === f),
          ),
        )}
      </div>
      {presentation && (
        <dialog
          ref={dialog}
          className="deck-dialog"
          aria-label="Methodology presentations"
          onClose={() => setPresentation(null)}
        >
          <ReviewLearning
            embedded
            framework={presentation}
            version={REPORT_VERSION}
            onFrameworkChange={setPresentation}
            savedPositions={positions}
            onPositionChange={setPositions}
            state={
              current?.generation === "completed"
                ? "ready"
                : current?.generation === "interrupted"
                  ? "failed"
                  : "preparing"
            }
            progressLabel={
              current
                ? current.label +
                  (current.stopReason ? " · " + current.detail : "")
                : "Your review"
            }
            onClose={() => dialog.current?.close()}
            onViewResults={() => {
              dialog.current?.close();
              if (current) location.assign(current.href);
            }}
            onRetry={() => {}}
            busy={false}
          />
        </dialog>
      )}
      {error && <CustomerError message={error} />}
    </section>
  );
}
