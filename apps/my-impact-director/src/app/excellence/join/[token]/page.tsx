import { notFound } from "next/navigation";
import { InvitationAcceptance } from "@/sie/components/InvitationAcceptance";
import { requireClient } from "@/sie/lib/auth";
import { getOrganisationInvitation } from "@/sie/lib/database";

export const dynamic = "force-dynamic";

export default async function JoinOrganisationPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[a-f0-9]{64}$/.test(token)) notFound();
  const user = await requireClient("/excellence/join/" + token);
  const invitation = await getOrganisationInvitation(token);
  if (!invitation || invitation.email !== user.email) notFound();
  return <InvitationAcceptance token={token} email={invitation.email} name={invitation.invitee_name} organisationName={invitation.organisation_name} signedInEmail={user?.email} />;
}
