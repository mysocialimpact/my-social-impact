import { InvitationClaim } from "@/components/review-invitation";
export default async function Page({
  params,
}: {
  params: Promise<{ nonce: string }>;
}) {
  return <InvitationClaim nonce={(await params).nonce} />;
}
