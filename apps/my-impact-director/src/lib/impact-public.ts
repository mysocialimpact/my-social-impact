import { latestSnapshot, type Snapshot } from "./impact";

export const publicEvidenceMilestone = 50;

export async function publicImpactEvidence(): Promise<{
  snapshot?: Snapshot;
  status: "published" | "building" | "unavailable";
}> {
  const snapshot = await latestSnapshot().catch(() => undefined);
  const reports = snapshot?.measurements?.reports;
  if (
    typeof reports !== "number" ||
    !Number.isSafeInteger(reports) ||
    reports < 0
  )
    return { status: "unavailable" };
  if (reports < publicEvidenceMilestone) return { status: "building" };
  return { status: "published", snapshot };
}
