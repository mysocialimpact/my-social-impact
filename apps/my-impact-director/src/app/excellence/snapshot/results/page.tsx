import { requireClient } from "@/sie/lib/auth";
import { getMaturityScope } from "@/sie/lib/database";
import { SnapshotResultsGate } from "@/sie/components/SnapshotResultsGate";
import { accountIdentityLine } from "@/sie/lib/account-identity";

export const metadata = { title: "Your assessment results · Social Impact Excellence" };
export const dynamic = "force-dynamic";
export default async function SnapshotResultsPage() {
  const user = await requireClient("/excellence/snapshot/results");
  return <SnapshotResultsGate scope={await getMaturityScope(user.id,user.organisation_id)} userId={user?.id} accountLabel={user ? accountIdentityLine(user) : undefined} />;
}
