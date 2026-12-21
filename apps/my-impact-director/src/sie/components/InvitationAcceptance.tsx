"use client";
import {responseMessage} from "@/lib/customer-message";

import { CustomerError } from "@/components/customer-error";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export function InvitationAcceptance({ token, email, organisationName }: {
  token: string; email: string; organisationName: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function accept(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/excellence/api/invitations/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      if (!response.ok) throw new Error(responseMessage((await response.json()), "Unable to accept this invitation."));
      router.push("/excellence/dashboard");
      router.refresh();
    } catch (error) {
      setError(error instanceof Error ? error.message : "Unable to accept this invitation.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="invitation-page">
      <section>
        <p className="eyebrow">Organisation invitation</p>
        <h1>Join <em>{organisationName}.</em></h1>
        <p>Your MID account ({email}) will gain member access to this organisation.</p>
        <form className="auth-form" onSubmit={accept}>
          <button className="button button-orange" disabled={busy}>
            {busy ? "Joining…" : `Join ${organisationName}`}
          </button>
        </form>
        {error && <CustomerError message={error} />}
      </section>
    </main>
  );
}
