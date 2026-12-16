import { redirect } from "next/navigation";
import { DataAssessment } from "@/sie/components/DataAssessment";
import { JourneyNavigation } from "@/sie/components/JourneyNavigation";
import { requireClient } from "@/sie/lib/auth";
import { getDataWorkspace, getOrganisationJourneyState, userHasActivePillar, userHasCompletedSnapshot } from "@/sie/lib/database";
import { accountIdentityLine } from "@/sie/lib/account-identity";

export const metadata = { title: "Data Diagnostic · Social Impact Excellence" };
export const dynamic = "force-dynamic";

export default async function DataAssessmentPage() {
  const user = await requireClient("/excellence/data/assessment");
  if (!await userHasCompletedSnapshot(user.id, user.organisation_id) || !await userHasActivePillar(user.id, "data", user.organisation_id)) redirect("/excellence/dashboard");
  const [workspace, journey] = await Promise.all([
    getDataWorkspace(user.id, user.organisation_id),
    getOrganisationJourneyState(user.id, user.organisation_id)
  ]);
  if (!workspace) redirect("/excellence/dashboard");
  return <DataAssessment principalId={user.id} organisationId={user.organisation_id} initial={workspace} accountLabel={accountIdentityLine(user)} journeyNavigation={journey ? <JourneyNavigation journey={journey} /> : null} />;
}
