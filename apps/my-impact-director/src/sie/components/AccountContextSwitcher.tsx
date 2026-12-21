"use client";
import {responseMessage} from "@/lib/customer-message";

import { CustomerError } from "@/components/customer-error";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { AccountContext } from "@/sie/lib/models";

export function AccountContextSwitcher({ contexts, currentId, stayOnProgress }: { contexts: AccountContext[]; currentId: string; stayOnProgress?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function switchContext(contextId: string) {
    if (contextId === currentId) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/excellence/api/account-context", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contextId })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(responseMessage(result, "Unable to switch account."));
      if (stayOnProgress) return window.location.reload();
      router.push(result.destination || "/excellence/dashboard");
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to switch account.");
      setBusy(false);
    }
  }

  if (contexts.length < 2) return null;
  return <div className="account-context-switcher">
    <label htmlFor="account-context">Switch account</label>
    <select id="account-context" value={currentId} disabled={busy} onChange={(event) => switchContext(event.target.value)}>
      {contexts.map((context) => <option value={context.id} key={context.id}>{context.type === "founder" ? "Founder Centre" : context.label}</option>)}
    </select>
    {error && <CustomerError message={error} />}
  </div>;
}
