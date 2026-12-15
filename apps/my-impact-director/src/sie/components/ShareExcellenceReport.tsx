"use client";

import { useState } from "react";

export function ShareExcellenceReport({ reportId }: { reportId: string }) {
  const [link, setLink] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function share(revoke: boolean) {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(`/excellence/api/reports/${reportId}/share`, { method: revoke ? "DELETE" : "POST" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not update sharing.");
      setLink(result.link || "");
      if (revoke) setMessage("Previous shared links have been revoked.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not update sharing.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="panel">
      <h2>Share this report</h2>
      <p>Anyone you give a link to can read this report for seven days. You can revoke the links at any time.</p>
      <button type="button" className="button button-secondary" disabled={busy} onClick={() => void share(false)}>Create a shared link</button>
      <button type="button" className="button button-secondary" disabled={busy} onClick={() => void share(true)}>Revoke shared links</button>
      {link && <label>Shared report link<input value={link} readOnly onFocus={(event) => event.currentTarget.select()} /></label>}
      <p role="status">{message}</p>
    </section>
  );
}
