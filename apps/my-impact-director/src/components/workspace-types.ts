import type { Framework } from "@/lib/rubric";
export type AssessmentState = {
  id: string;
  framework: Framework;
  level?: "everyday" | "advanced" | "ultimate" | "human";
  status: string;
  has_result: boolean;
  viewed: boolean;
  score: number | null;
  delivery: "pending" | "accepted" | "failed" | null;
};
export type Workspace = {
  commercial_model?: "snapshot_v1" | "legacy";
  free_perspective?: "claims" | "excellence" | null;
  paid_bundle?: { tier: "advanced" | "ultimate" | "human"; review_id: string };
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
    ? "Not started"
    : a.status === "complete" && a.has_result
      ? "Completed"
      : a.status === "failed" || a.status === "complete"
        ? "Needs attention"
        : "Preparing";
export const stateAction = (a?: AssessmentState) =>
  !a
    ? "Start review"
    : stateLabel(a) === "Completed"
      ? "View results"
      : stateLabel(a) === "Needs attention"
        ? a.status === "failed"
          ? "Retry review"
          : "Resolve issue"
        : "View progress";

export function snapshotAccess(workspace: Workspace, framework: Framework) {
  if (workspace.commercial_model !== "snapshot_v1") return null;
  const review = workspace.assessments.find(
    (a) => a.framework === workspace.free_perspective,
  );
  if (workspace.paid_bundle)
    return {
      label: "Purchased",
      action: "Open paid review",
      href:
        "/reviews/" +
        workspace.paid_bundle.review_id +
        "?results=1&from=library#private-paid-reports",
    };
  if (review && framework !== workspace.free_perspective)
    return {
      reviewId: stateLabel(review) === "Completed" ? review.id : undefined,
      label: "Paid perspective",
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
      label: framework === "report" ? "Paid perspective" : "Free option",
      explore: framework === "report",
      action: framework === "report" ? "See options" : "Choose perspective",
      href:
        framework === "report"
          ? "/pricing#ai"
          : "/reviews/" + workspace.root_id + "#choose-review",
    };
  return null;
}
