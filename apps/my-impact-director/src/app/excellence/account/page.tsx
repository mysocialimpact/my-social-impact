import Link from "next/link";
import { SiteHeader } from "@/sie/components/SiteHeader";
import { OrganisationAccountPanel } from "@/sie/components/OrganisationAccountPanel";
import { requireClient } from "@/sie/lib/auth";
import { getOrganisationAccountDetails } from "@/sie/lib/database";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const user = await requireClient("/excellence/account");
  const details = await getOrganisationAccountDetails(user.id, user.organisation_id!);
  const typeLabel = user.organisation_type === "adviser" ? "Adviser Organisation" : user.organisation_type === "individual" ? "Individual Account" : "Organisation Account";
  return <div className="app-shell"><SiteHeader area="client" /><main className="page-wrap account-page"><header className="page-title"><div><p className="eyebrow">{typeLabel}</p><h1>Your <em>account.</em></h1></div><p>Your identity, current account context and authorised team access in one place.</p></header><section className="report-grid"><div className="panel"><div className="panel-header"><h2>Profile</h2></div><p><strong>{user.name}</strong><br />{user.email}</p><p><span className={`status ${user.newsletter_opt_in ? "status-active" : "status-muted"}`}>{user.newsletter_opt_in ? "Newsletter: Yes" : "Newsletter: No"}</span></p></div><div className="panel account-classification"><div className="panel-header"><h2>{user.organisation_type === "individual" ? "Account" : "Organisation"}</h2><span className="status status-active">{typeLabel}</span></div><p><strong>{user.organisation_name}</strong><br />{user.name} — {user.member_role === "owner" ? "Owner" : user.member_role === "viewer" ? "Viewer" : "Contributor"}</p>{user.organisation_type === "adviser" && <p className="team-note">This Adviser account can manage its own team and only those client relationships that are explicitly authorised. Founder administration remains separate.</p>}</div></section>{details && user.organisation_type !== "individual" && <OrganisationAccountPanel members={details.members} invitations={details.invitations} relationships={details.relationships} adviser={user.organisation_type === "adviser"} canManage={details.membershipRole === "owner" && !details.staging} />}{details?.staging && <p role="status">Private migration preview. Invitations are disabled until activation.</p>}<Link className="button button-secondary" href="/account">Manage sign-in and sign out</Link></main></div>;
}
