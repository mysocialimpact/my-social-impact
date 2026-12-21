"use client";
import { CustomerError } from "@/components/customer-error";
import {responseMessage} from "@/lib/customer-message";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { PillarKey } from "@/sie/lib/models";

export function ProgrammePillars({ organisationId, hasMaturity, pillars }: {
  organisationId: string;
  hasMaturity: boolean;
  pillars: { key: PillarKey; label: string; active: boolean }[];
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function change(pillar: PillarKey, active: boolean) {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/excellence/api/staff/pillars", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ organisationId, pillar, active }),
      });
      if (!response.ok) throw new Error(responseMessage((await response.json()), "Could not update the programme."));
      router.refresh();
      setMessage(active ? "Pillar activated." : "Pillar deactivated.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not update the programme.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="panel">
      <h2>Programme pillars</h2>
      {hasMaturity || <p>Complete a Maturity Assessment before activating the programme.</p>}
      <ul>{pillars.map(({ key, label, active }) => <li key={key}>
        <button type="button" className="button button-secondary" disabled={busy || (!active && !hasMaturity)}
          onClick={() => void change(key, !active)}>{active ? "Deactivate" : "Activate"} {label}</button>
      </li>)}</ul>
      {message && !["Pillar activated.", "Pillar deactivated."].includes(message) ? <CustomerError message={message}/> : <p role="status">{message}</p>}
    </section>
  );
}
