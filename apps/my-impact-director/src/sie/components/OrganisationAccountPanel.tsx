"use client";
import {responseMessage} from "@/lib/customer-message";

import { CustomerError } from "@/components/customer-error";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

type Member = { id: string; name: string; email: string; job_title: string; member_role: string };
type Invitation = { id: string; email: string; invitee_name: string; member_role: string; created_at: string; expires_at: string };
type AdviserRelationship = { id: string; name: string; slug: string; status: string };

export function OrganisationAccountPanel({ members, invitations, relationships = [], adviser = false, canManage }: { members: Member[]; invitations: Invitation[]; relationships?: AdviserRelationship[]; adviser?: boolean; canManage: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [inviteLink, setInviteLink] = useState("");

  async function createInvitation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setError(""); setInviteLink("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
    const response = await fetch("/excellence/api/account/invitations", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: form.get("name"), email: form.get("email"), memberRole: form.get("memberRole") }) });
    const result = await response.json();
    if (!response.ok) return setError(responseMessage(result, "Unable to create this invitation."));
    setInviteLink(result.invitation.url);
    formElement.reset();
    router.refresh();
    } catch {
      setError("We couldn’t confirm the change. Refresh the team list before trying again.");
    } finally { setBusy(false); }
  }

  async function cancelInvitation(invitationId: string) {
    setBusy(true); setError("");
    try {
    const response = await fetch("/excellence/api/account/invitations", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ invitationId }) });
    const result = await response.json();
    if (!response.ok) return setError(responseMessage(result, "Unable to cancel this invitation."));
    router.refresh();
    } catch {
      setError("We couldn’t confirm the change. Refresh the team list before trying again.");
    } finally { setBusy(false); }
  }

  async function copyLink() {
    try { await navigator.clipboard.writeText(inviteLink); }
    catch { setError("Copy is unavailable in this browser. Select the link and copy it manually."); }
  }

  return <section className="account-team panel">
    <div className="panel-header"><div><p className="eyebrow">People &amp; permissions</p><h2>Team members</h2></div><span>{members.length} member{members.length === 1 ? "" : "s"}</span></div>
    <ul className="account-member-list">{members.map((member) => <li key={member.id}><div><strong>{member.name}</strong><span>{member.email}{member.job_title ? ` · ${member.job_title}` : ""}</span></div><b>{member.member_role === "owner" ? "Owner" : member.member_role === "viewer" ? "Viewer" : "Contributor"}</b></li>)}</ul>
    {adviser && <div className="adviser-relationships"><p className="eyebrow">Authorised clients</p><h3>Client relationships</h3>{relationships.length ? <ul>{relationships.map((relationship) => <li key={relationship.id}><strong>{relationship.name}</strong><span>{relationship.status}</span></li>)}</ul> : <p>No client organisations have been authorised. Client access is never inferred from an email domain or Adviser status.</p>}</div>}
    {canManage && <div className="account-invitations"><div><p className="eyebrow">Owner controls</p><h3>Invite a colleague</h3><p>Create a secure, 14-day invitation link. The platform will not email it automatically; you choose how and when to share it.</p></div><form className="auth-form" onSubmit={createInvitation}><label>Name <small>Optional</small><input name="name" autoComplete="off" /></label><label>Email<input name="email" type="email" required autoComplete="off" /></label><label>Access level<select name="memberRole" defaultValue="member"><option value="member">Contributor: can complete assessments</option><option value="viewer">Viewer: can view progress, not edit</option></select></label><button className="button button-small" disabled={busy}>{busy ? "Working…" : "Create invitation link"}</button></form>
      {inviteLink && <div className="invitation-link" role="status"><strong>Invitation ready</strong><input aria-label="Secure invitation link" readOnly value={inviteLink} onFocus={(event) => event.currentTarget.select()} /><button type="button" className="button button-small button-secondary" onClick={copyLink}>Copy link</button><small>This is shown once. It has not been emailed.</small></div>}
      {invitations.length > 0 && <div className="pending-invitations"><h3>Pending invitations</h3>{invitations.map((invitation) => <div key={invitation.id}><span><strong>{invitation.invitee_name || invitation.email}</strong><small>{invitation.email} · expires {new Date(invitation.expires_at).toLocaleDateString("en-GB")}</small></span><button type="button" disabled={busy} onClick={() => cancelInvitation(invitation.id)}>Cancel</button></div>)}</div>}
    </div>}
    {error && <CustomerError message={error} />}
  </section>;
}
