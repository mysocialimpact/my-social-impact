import { redirect } from "next/navigation";
import { PurposeEvidenceUpload } from "@/sie/components/PurposeEvidenceUpload";
import { PurposeJourney } from "@/sie/components/PurposeJourney";
import { SiteHeader } from "@/sie/components/SiteHeader";
import { requireClient } from "@/sie/lib/auth";
import { getPurposeWorkspace, userHasActivePillar, userHasCompletedSnapshot } from "@/sie/lib/database";

export const dynamic = "force-dynamic";

export default async function PurposeEvidencePage() {
  const user = await requireClient("/excellence/purpose/evidence");
  if (!await userHasCompletedSnapshot(user.id, user.organisation_id) || !await userHasActivePillar(user.id, "purpose", user.organisation_id)) redirect("/excellence/dashboard");
  const workspace = await getPurposeWorkspace(user.id, user.organisation_id);
  if (!workspace || (workspace.status !== "assessment_complete" && workspace.status !== "complete")) redirect("/excellence/purpose/assessment");
  return <div className="app-shell"><SiteHeader area="client" /><main className="page-wrap purpose-evidence-page"><PurposeJourney status={workspace.status} compact /><PurposeEvidenceUpload principalId={user.id} organisationId={user.organisation_id} initial={workspace} /></main></div>;
}
