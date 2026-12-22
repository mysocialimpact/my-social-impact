"use client";
import { useRef, useState } from "react";
import { api } from "./session";
import { onboardingTestAddress } from "@/lib/onboarding-test";

export function OnboardingTests({ recent }: { recent: string[] }) {
  const [ids, setIds] = useState(recent);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const pending = useRef("");
  const locked = useRef(false);
  async function create() {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    setMessage("");
    pending.current ||= crypto.randomUUID();
    try {
      const { id } = await api("/api/founder/onboarding", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: pending.current }),
      });
      setIds((list) => [id, ...list.filter((v) => v !== id)].slice(0, 5));
      pending.current = "";
      setMessage("Your new test identity is ready.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Please try again.");
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }
  return (
    <section id="onboarding" className="crm-rehearsal">
      <div>
        <h2>Test customer onboarding</h2>
        <p>
          Create a fresh email alias to try signing up as a customer.
          Verification emails go to marcus@mysocialimpact.org. These accounts
          appear under Tests &amp; Unclassified.
        </p>
        <button
          type="button"
          className="button primary"
          onClick={create}
          disabled={busy}
        >
          {busy ? "Creating…" : "Create test identity"}
        </button>
        <p role="status">{message}</p>
      </div>
      {ids.length > 0 && (
        <div>
          <h3>Open in a private window</h3>
          <p>
            Copy a sign-up link into a private window. Open the email
            confirmation in that same window to keep your Founder session
            separate.
          </p>
          <ul>
            {ids.map((id) => (
              <li key={id}>
                <a href={`/login?rehearsal=${id}&next=/review`}>
                  {onboardingTestAddress(id)}
                </a>{" "}
                <button
                  type="button"
                  className="text-link"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(
                        new URL(
                          `/login?rehearsal=${id}&next=/review`,
                          window.location.origin,
                        ).href,
                      );
                      setMessage(
                        "Sign-up link copied. Paste it into a private window.",
                      );
                    } catch {
                      setMessage("Use the address link’s Copy link option.");
                    }
                  }}
                >
                  Copy sign-up link
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
