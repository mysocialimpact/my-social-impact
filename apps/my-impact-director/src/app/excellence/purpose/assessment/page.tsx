import { redirect } from "next/navigation";
import { PurposeAssessment } from "@/sie/components/PurposeAssessment";
import { JourneyNavigation } from "@/sie/components/JourneyNavigation";
import { requireClient } from "@/sie/lib/auth";
import { getOrganisationJourneyState, getPurposeWorkspace, userHasActivePillar, userHasCompletedSnapshot } from "@/sie/lib/database";
import { accountIdentityLine } from "@/sie/lib/account-identity";

export const metadata = { title: "Purpose Assessment · Social Impact Excellence" };
export const dynamic = "force-dynamic";

export default async function PurposeAssessmentPage() {
  const user = await requireClient("/excellence/purpose/assessment");
  if (!await userHasCompletedSnapshot(user.id, user.organisation_id) || !await userHasActivePillar(user.id, "purpose", user.organisation_id)) redirect("/excellence/dashboard");
  const [workspace, journey] = await Promise.all([
    getPurposeWorkspace(user.id, user.organisation_id),
    getOrganisationJourneyState(user.id, user.organisation_id)
  ]);
  if (!workspace) redirect("/excellence/dashboard");
  return <PurposeAssessment principalId={user.id} organisationId={user.organisation_id} initial={workspace} accountLabel={accountIdentityLine(user)} journeyNavigation={journey ? <JourneyNavigation journey={journey} /> : null} />;
}
