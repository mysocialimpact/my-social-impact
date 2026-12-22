"use client";
import { useState } from "react";
import { api } from "./session";
export function MeetingInvoiceButton({ id }: { id: string }) {
  const [status, setStatus] = useState(""),
    [busy, lock] = useState(false);
  return (
    <>
      <button
        className="button primary"
        disabled={busy}
        onClick={async () => {
          lock(true);
          try {
            await api("/api/founder/meeting-invoices", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ id }),
            });
            setStatus("Marked delivered. The balance is queued for MooBooks.");
          } catch (e) {
            setStatus(e instanceof Error ? e.message : "Please retry.");
            lock(false);
          }
        }}
      >
        Mark delivered for invoicing
      </button>{" "}
      <span role="status">{status}</span>
    </>
  );
}

export function MeetingCheckoutCheck() {
  const [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <>
      <button
        className="button secondary"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          try {
            const status = await api("/api/founder/meeting-checkout-check", {
              method: "POST",
            });
            if (status.verified)
              setMessage(
                "Stripe opened and expired a £50 checkout. No payment was taken.",
              );
          } catch (e) {
            setMessage(e instanceof Error ? e.message : "Please retry.");
          } finally {
            setBusy(false);
          }
        }}
      >
        Check Stripe connection
      </button>
      <p role="status">{message}</p>
    </>
  );
}
