// Adapted from The Ideas Shed (7bbecef), UK workshop. See INTEGRATION.md.
"use client";
import { CustomerError } from "@/components/customer-error";
import { useState, type FormEvent } from "react";
import { UK_PROJECT_TERMS as offer } from "./project-rules";
import styles from "./handoff.module.css";

type Audience = "customer" | "team";
export function PinkyHandoff({
  book,
  returnToBooking,
  defaultEmail,
  onSharedEmail,
}: {
  book: (kind: "paid" | "intro") => void;
  defaultEmail: string;
  returnToBooking?: string;
  onSharedEmail: (email: string) => void;
}) {
  const [audience, setAudience] = useState<Audience | null>(null),
    [email, setEmail] = useState(defaultEmail);
  const [consent, setConsent] = useState(false),
    [busy, setBusy] = useState(false),
    [status, setStatus] = useState("");
  function choose(mode: Audience) {
    setAudience(mode);
    setConsent(false);
    setStatus("");
  }
  const [failed,setFailed]=useState(false);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!audience || !consent || busy) return;
    setBusy(true);
    setFailed(false); setStatus("Saving your request…");
    try {
      const res = await fetch("/api/we-build/pinky/handoff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, audience, consent }),
      });
      const body = await res.json();
      if (!res.ok || !body.recorded)
        throw new Error(
          body.error || "We couldn’t confirm your request. Please try again.",
        );
      onSharedEmail(email.trim());
      if (audience === "team") {
        setStatus(
          body.delivery === "accepted"
            ? "Your enquiry is in our private review desk. Our email provider accepted the team notification."
            : "Your enquiry is in our private review desk. The team email notification is unconfirmed.",
        );
      } else if (body.delivery === "accepted") {
        setStatus(
          "Our email provider accepted your private brief link. Check your inbox and spam folder.",
        );
      } else if (body.delivery === "pending") {
        setStatus(
          "Your request was saved. Email sending is pending. You can retry with this address or print your assessment now.",
        );
      } else {
        setStatus(
          "Your request was saved. Email delivery is unconfirmed. Contact the team if your link does not arrive.",
        );
      }
    } catch (error) {
      setFailed(true); setStatus(error instanceof Error ? error.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className={styles.handoff} aria-labelledby="pinky-next">
      <div className={styles.invite}>
        <div>
          <h3 id="pinky-next">Shall we make it happen?</h3>
          <p className={styles.deposit}>
            <strong>{offer.deposit}</strong> to get started.
          </p>
          <p>{offer.prices}</p>
          <p>{offer.satisfaction}</p>
        </div>
        <div className={styles.decision}>
          {returnToBooking ? (
            <a className={styles.book} href="#project-booking">
              Return to your booking · {returnToBooking} →
            </a>
          ) : (
            <>
              <a
                className={styles.book}
                href="#project-booking"
                onClick={() => book("paid")}
              >
                Book your project — just {offer.deposit} to start →
              </a>
              <a href="#project-booking" onClick={() => book("intro")}>
                I’d like to chat it through first →
              </a>
            </>
          )}
          <p>
            Your summary will be waiting in Details. You choose how much to
            share with the team.
          </p>
        </div>
        <p className={styles.revisions}>{offer.revisions}</p>
        <details>
          <summary>Prices, eligibility and how we work</summary>
          <p>{offer.eligibility}</p>
          <p>{offer.firstLook}</p>
          <p>{offer.thirdPartyCosts}</p>
        </details>
      </div>
      <div className={styles.actions}>
        <button
          type="button"
          disabled={busy}
          aria-pressed={audience === "customer"}
          onClick={() => choose("customer")}
        >
          Email me a copy of my idea
        </button>
        <button
          type="button"
          disabled={busy}
          aria-pressed={audience === "team"}
          onClick={() => choose("team")}
        >
          Send my brief to The Ideas Shed
        </button>
      </div>
      {audience && (
        <form onSubmit={submit} className={styles.form}>
          <p>
            {audience === "customer"
              ? "Get a private link to this assessment. It expires in seven days."
              : "Ask a person to review your idea. Our team can read the assessment and conversation, and reply with a more detailed brief."}
          </p>
          <label>
            Your email address
            <input
              type="email"
              autoComplete="email"
              maxLength={254}
              required
              value={email}
              disabled={busy}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label className={styles.consent}>
            <input
              type="checkbox"
              required
              checked={consent}
              disabled={busy}
              onChange={(e) => setConsent(e.target.checked)}
            />
            <span>
              {audience === "customer"
                ? "Email my private assessment link to this address."
                : "Share my email, project assessment and conversation with The Ideas Shed for human review. Keep this enquiry for 30 days."}
            </span>
          </label>
          <button disabled={busy || !consent} type="submit">
            {audience === "customer" ? "Email my link" : "Request human review"}
          </button>
        </form>
      )}
      {status && (failed || /unconfirmed|pending/.test(status) ? <CustomerError unexpected message={status}/> : <p role="status">{status}</p>)}
      {audience && (
        <p>
          <a href="#workshop-privacy">Privacy and deletion</a>
        </p>
      )}
    </section>
  );
}
