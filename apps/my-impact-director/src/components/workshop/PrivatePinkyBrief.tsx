// Adapted from The Ideas Shed PrivatePinkyBrief (7bbecef).
"use client";
import { useEffect, useState } from "react";

export function PrivatePinkyBrief() {
  const [brief, setBrief] = useState(""),
    [status, setStatus] = useState("Opening your private brief…"),
    [attempt, setAttempt] = useState(0);
  const [deleted, setDeleted] = useState(false);
  async function remove() {
    try {
      const response = await fetch("/api/we-build/pinky/brief-link", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: location.hash.slice(1) }),
      });
      if (!response.ok) throw new Error();
      setBrief("");
      setDeleted(true);
      setStatus("Your copy and private link have been deleted.");
      history.replaceState(null, "", location.pathname);
    } catch {
      setStatus("Deletion could not be confirmed. Please retry.");
    }
  }
  useEffect(() => {
    const controller = new AbortController();
    async function read() {
      try {
        const response = await fetch("/api/we-build/pinky/brief-link", {
          method: "POST",
          cache: "no-store",
          signal: controller.signal,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token: location.hash.slice(1) }),
        });
        const body = await response.json();
        if (response.ok) {
          setBrief(body.brief);
          setStatus("");
        } else setStatus(body.error);
      } catch {
        if (!controller.signal.aborted)
          setStatus("Your brief could not be opened. Please try again.");
      }
    }
    void read();
    return () => controller.abort();
  }, [attempt]);
  return (
    <>
      {status && <p role="status">{status}</p>}
      {brief ? (
        <>
          <p style={{ whiteSpace: "pre-wrap" }}>{brief}</p>
          <button onClick={() => window.print()}>Print or save my brief</button>
          <details>
            <summary>Delete this copy</summary>
            <p>
              This removes the emailed copy and deactivates its link. Any
              enquiry or booking you requested separately has its own record.
            </p>
            <button onClick={() => void remove()}>
              Delete my private copy
            </button>
          </details>
        </>
      ) : (
        !deleted && (
          <button onClick={() => setAttempt((n) => n + 1)}>Open again</button>
        )
      )}
    </>
  );
}
