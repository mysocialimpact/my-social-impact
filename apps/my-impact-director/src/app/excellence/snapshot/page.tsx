import { requireClient } from "@/sie/lib/auth";
import { redirect } from "next/navigation";
import { SnapshotAssessment } from "@/sie/components/SnapshotAssessment";
import { JourneyNavigation } from "@/sie/components/JourneyNavigation";
import { getMaturityScope, getAssessmentDraftForUser, getCompletedSnapshotReportForCurrentRound, getOrganisationJourneyState } from "@/sie/lib/database";
import { accountIdentityLine } from "@/sie/lib/account-identity";

export const metadata = { title: "Impact Maturity Assessment · Social Impact Excellence" };
export const dynamic = "force-dynamic";

export default async function SnapshotPage() {
  const user = await requireClient("/excellence/snapshot");
  const [completedReportId, serverDraft, journey, scope] = await Promise.all([
    getCompletedSnapshotReportForCurrentRound(user.id, user.organisation_id),
    getAssessmentDraftForUser(user.id, user.organisation_id),
    getOrganisationJourneyState(user.id, user.organisation_id),
    getMaturityScope(user.id, user.organisation_id)
  ]);
  if (completedReportId) redirect(`/excellence/reports/${completedReportId}`);
  return <SnapshotAssessment scope={scope} organisationName={user?.organisation_name || undefined} accountLabel={user ? accountIdentityLine(user) : undefined} userId={user?.id} serverDraft={serverDraft} journeyNavigation={journey ? <JourneyNavigation journey={journey} /> : null} />;
}
