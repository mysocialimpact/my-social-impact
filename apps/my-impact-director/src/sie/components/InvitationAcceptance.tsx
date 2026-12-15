"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

export function InvitationAcceptance({ token, email, name, organisationName, signedInEmail }: { token: string; email: string; name: string; organisationName: string; signedInEmail?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const signedIn = Boolean(signedInEmail);
  const wrongAccount = signedIn && signedInEmail !== email;

  async function accept(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    const form = new FormData(event.currentTarget);
    const response = await fetch("/excellence/api/invitations/accept", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, name: form.get("name"), password: form.get("password") }) });
    const result = await response.json();
    setBusy(false);
    if (!response.ok) return setError(result.error || "Unable to accept this invitation.");
    router.push(result.destination || "/excellence/dashboard"); router.refresh();
  }

  return <main className="invitation-page"><section><p className="eyebrow">Organisation invitation</p><h1>Join <em>{organisationName}.</em></h1><p>This invitation gives {email} access as an authorised member of the {organisationName} account. It does not grant access to any other organisation.</p>
    {wrongAccount ? <div className="form-error" role="alert">This invitation is for {email}, but you are signed in as {signedInEmail}. Log out, then return to this link with the invited account.</div>
      : <form className="auth-form" onSubmit={accept}>{!signedIn && <><label>Name<input required name="name" defaultValue={name} autoComplete="name" /></label><label>Email<input value={email} readOnly /></label><label>Create password<input required name="password" type="password" minLength={8} maxLength={256} autoComplete="new-password" /><small>At least 8 characters.</small></label></>}<button className="button button-orange" disabled={busy}>{busy ? "Joining…" : signedIn ? `Join ${organisationName}` : "Create account and join"}</button></form>}
    {!signedIn && <p className="form-note">Already have an account for {email}? <Link href="/access?mode=login">Log in</Link>, then open this invitation again.</p>}
    {error && <p className="form-error" role="alert">{error}</p>}
  </section></main>;
}
