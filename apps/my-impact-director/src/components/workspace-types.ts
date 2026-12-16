import {
  assessmentProgressDetail,
  assessmentProgressLabel,
  paidAssessmentAnchor,
  type PaidAssessmentProgress,
} from "@/lib/paid-assessment-progress";
import type { Framework } from "@/lib/rubric";
export type AssessmentState = {
  id: string;
  framework: Framework;
  level?: "everyday" | "advanced" | "ultimate" | "human";
  status: string;
  has_result: boolean;
  viewed: boolean;
  score: number | null;
  version?: string;
  completedAt?: string;
  delivery: "pending" | "accepted" | "failed" | null;
};
export type Workspace = {
  commercial_model?: "snapshot_v1" | "legacy";
  free_perspective?: "claims" | "excellence" | null;
  paid_assessments?: PaidAssessmentProgress[];
  id: string;
  root_id: string;
  title: string;
  organisation: string;
  reporting_period: string | null;
  created_at: string;
  expires_at: string;
  can_delete: boolean;
  full: boolean;
  assessments: AssessmentState[];
};
export const stateLabel = (a?: AssessmentState) =>
  !a
    ? "Available"
    : a.status === "complete" && a.has_result
      ? "Completed"
      : a.status === "failed" || a.status === "complete"
        ? "Interrupted"
        : a.status === "running"
          ? "Reviewing"
          : "Preparing review";
export const stateAction = (a?: AssessmentState) =>
  !a
    ? "Start review"
    : stateLabel(a) === "Completed"
      ? "View results"
      : stateLabel(a) === "Interrupted"
        ? a.status === "failed"
          ? "Retry review"
          : "Resolve issue"
        : "View progress";

export function snapshotAccess(workspace: Workspace, framework: Framework) {
  if (workspace.commercial_model !== "snapshot_v1") return null;
  const review = workspace.assessments.find(
    (a) => a.framework === workspace.free_perspective,
  );
  if (review && framework !== workspace.free_perspective)
    return {
      reviewId: stateLabel(review) === "Completed" ? review.id : undefined,
      label: "Available",
      action: "See options",
      explore: true,
      href:
        stateLabel(review) === "Completed"
          ? "/reviews/" +
            review.id +
            "?results=1&from=library#snapshot-upgrades"
          : "/pricing#ai",
    };
  if (!review)
    return {
      label: "Available",
      explore: framework === "report",
      action: framework === "report" ? "See options" : "Choose perspective",
      href:
        framework === "report"
          ? "/pricing#ai"
          : "/reviews/" + workspace.root_id + "#choose-review",
    };
  return null;
}

export function paidAssessmentAccess(
  workspace: Workspace,
  framework: Framework,
  completedOnly = false,
) {
  const paid = workspace.paid_assessments?.find(
    (job) =>
      job.framework === framework &&
      (!completedOnly || job.generation === "completed"),
  );
  if (!paid) return null;
  return {
    ...paid,
    label: assessmentProgressLabel(paid.generation),
    detail: assessmentProgressDetail(
      paid.generation,
      paid.completedSections,
      paid.framework,
    ),
    action:
      paid.generation === "completed"
        ? "View results"
        : paid.generation === "interrupted"
          ? "Resume or retry"
          : "View progress",
    href: `/reviews/${paid.reviewId}?results=1&from=library#${paidAssessmentAnchor(paid.orderId, framework)}`,
  };
}
