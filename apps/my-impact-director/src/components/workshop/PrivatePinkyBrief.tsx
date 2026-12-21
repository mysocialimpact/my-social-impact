// Adapted from The Ideas Shed PrivatePinkyBrief (7bbecef).
"use client";
import { CustomerError } from "@/components/customer-error";
import { useEffect, useState } from "react";

export function PrivatePinkyBrief() {
  const [brief, setBrief] = useState(""),
    [status, setStatus] = useState("Opening your private brief…"),
    [attempt, setAttempt] = useState(0);
  const [deleted, setDeleted] = useState(false);
  useEffect(() => {
    // Opening a second email link on the same page only changes its fragment.
    const changed = () => {
      setBrief("");
      setDeleted(false);
      setStatus("Opening your private brief…");
      setAttempt((n) => n + 1);
    };
    window.addEventListener("hashchange", changed);
    return () => window.removeEventListener("hashchange", changed);
  }, []);
  async function remove() {
    const token = location.hash.slice(1);
    try {
      const response = await fetch("/api/we-build/pinky/brief-link", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      if (location.hash.slice(1) !== token) return;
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
    const token = location.hash.slice(1);
    async function read() {
      try {
        const response = await fetch("/api/we-build/pinky/brief-link", {
          method: "POST",
          cache: "no-store",
          signal: controller.signal,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token }),
        });
        const body = await response.json();
        if (controller.signal.aborted || location.hash.slice(1) !== token)
          return;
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
      {status && (status==="Opening your private brief…" || deleted ? <p role="status">{status}</p> : <CustomerError message={status}/>)}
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
