"use client";
import { useState } from "react";
import { api } from "./session";

export function FoundingRequest({
  review,
  onSent,
}: {
  review: string;
  onSent?: () => void;
}) {
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");
  if (state === "sent")
    return (
      <p role="status">
        Request received. Marcus will confirm a time by email. Your appointment
        is pending confirmation.
      </p>
    );
  return (
    <form
      className="founding-request"
      onSubmit={async (e) => {
        e.preventDefault();
        if (state !== "idle") return;
        const form = new FormData(e.currentTarget);
        setState("sending");
        setError("");
        try {
          await api("/api/enquiries", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              service: "discussion",
              foundingSession: true,
              reviewId: review,
              contactConsent: true,
              shareReview: form.has("share"),
              message: form.get("times"),
            }),
          });
          setState("sent");
          onSent?.();
        } catch (e) {
          setState("idle");
          setError(e instanceof Error ? e.message : "Please try again.");
        }
      }}
    >
      <label>
        Suggest two times and your time zone
        <textarea
          name="times"
          required
          minLength={10}
          maxLength={1000}
          rows={3}
          placeholder="For example, Tuesday or Friday after 2pm UK time"
        />
      </label>
      <label>
        <input type="checkbox" name="share" /> Share my review with Marcus for
        this session (optional).
      </label>
      <label>
        <input type="checkbox" required /> Email me about this booking at my
        account address.
      </label>
      <button className="button primary" disabled={state === "sending"}>
        {state === "sending" ? "Sending…" : "Request a time with Marcus"}
      </button>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}
