"use client";
import { useState, useRef } from "react";
import { api } from "@/components/session";
import type { Region } from "@/lib/challenge-regions";
export function Spend({ region }: { region: Region }) {
  const id = useRef(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  return (
    <details>
      <summary>Log acquisition spend</summary>
      <form
        style={{ display: "grid", gap: 12, maxWidth: 440 }}
        onSubmit={async (ev) => {
          ev.preventDefault();
          if (busy) return;
          const data = new FormData(ev.currentTarget);
          setBusy(true);
          setError("");
          try {
            id.current ||= crypto.randomUUID();
            await api("/api/founder/intelligence", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({
                action: "challenge",
                value: {
                  region,
                  id: id.current,
                  type: "spend",
                  pence: Math.round(Number(data.get("amount")) * 100),
                  note: data.get("note"),
                },
              }),
            });
            location.reload();
          } catch {
            setError(
              "Couldn’t confirm the cost. Retry this entry to check it without duplicating it.",
            );
            setBusy(false);
          }
        }}
      >
        <label>
          Amount in GBP{" "}
          <input name="amount" type="number" min="0.01" step="0.01" required />
        </label>
        <label>
          Source or invoice{" "}
          <input name="note" minLength={2} maxLength={180} required />
        </label>
        <button className="button primary" disabled={busy}>
          Record cost
        </button>
        {error && <p role="alert">{error}</p>}
      </form>
    </details>
  );
}
