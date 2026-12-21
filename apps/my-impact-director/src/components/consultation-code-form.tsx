"use client";
import { CustomerError } from "@/components/customer-error";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import type { ConsultationCode } from "@/lib/consultation-promotions";
import { api } from "./session";
type Code = Omit<ConsultationCode, "starts_at" | "ends_at"> & {
  starts_at: string;
  ends_at: string | null;
};
export function ConsultationCodeForm({ code }: { code?: Code }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState(""),
    [error, setError] = useState("");
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget,
      data = new FormData(form);
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const value = String(code?.code ?? data.get("code"))
        .trim()
        .toUpperCase();
      await api("/api/founder/promo-codes", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          code: value,
          create: !code,
          audience: String(data.get("audience") || "").trim() || null,
          discount: Math.round(Number(data.get("discount")) * 100),
          limit: data.get("limit") ? Number(data.get("limit")) : null,
          eligibility: data.get("eligibility"),
          active: data.get("active") === "on",
          starts: data.get("starts")
            ? new Date(String(data.get("starts")) + "Z").toISOString()
            : new Date().toISOString(),
          ends: data.get("ends")
            ? new Date(String(data.get("ends")) + "Z").toISOString()
            : null,
        }),
      });
      setMessage(value + " saved.");
      if (!code) form.reset();
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save this code.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={save}>
      {!code && (
        <label>
          Promo code
          <input
            name="code"
            required
            minLength={3}
            maxLength={32}
            autoCapitalize="characters"
            pattern="[A-Za-z0-9_\x2d]{3,32}"
          />
        </label>
      )}
      <label>
        Public audience (optional)
        <input
          name="audience"
          maxLength={80}
          placeholder="e.g. Social enterprises"
          defaultValue={code?.audience ?? ""}
        />
        <small>Leave blank to share the code privately.</small>
      </label>
      <label>
        Discount in pounds
        <input
          name="discount"
          required
          type="number"
          step=".01"
          min=".01"
          max="99"
          defaultValue={code ? code.discount_pence / 100 : 50}
        />
      </label>
      <label>
        Usage limit
        <input
          name="limit"
          type="number"
          min="1"
          max="100000"
          placeholder="Unlimited"
          defaultValue={code?.max_redemptions ?? ""}
        />
      </label>
      <label>
        Eligible bookings
        <select name="eligibility" defaultValue={code?.eligibility ?? "any"}>
          <option value="any">Any consultation</option>
          <option value="first_human_purchase">First consultation only</option>
        </select>
      </label>
      <label>
        Starts (UTC)
        <input
          type="datetime-local"
          name="starts"
          defaultValue={code ? code.starts_at.slice(0, 16) : ""}
        />
      </label>
      <label>
        Ends (UTC, optional)
        <input
          type="datetime-local"
          name="ends"
          defaultValue={code?.ends_at ? code.ends_at.slice(0, 16) : ""}
        />
      </label>
      <label className="promo-enabled">
        <input
          type="checkbox"
          name="active"
          defaultChecked={code?.active ?? true}
        />
        Enabled for booking
      </label>
      <button className="button primary" disabled={busy}>
        {busy ? "Saving…" : code ? "Save changes" : "Create promo code"}
      </button>
      {message && <p role="status">{message}</p>}
      {error && <CustomerError message={error} />}
    </form>
  );
}
