"use client";
import { useEffect, useMemo, useState } from "react";
import type { Processing } from "@/lib/review-timing";

function clock(seconds: number) {
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}
export function ProcessingStatus({ progress }: { progress: Processing }) {
  const receivedAt = useMemo(() => Date.now(), [progress.checkedAt]);
  const [localNow, setLocalNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setLocalNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const now = progress.checkedAt + Math.max(0, localNow - receivedAt);
  const elapsed = Math.max(
    0,
    Math.floor((now - Date.parse(progress.startedAt)) / 1000),
  );
  const quiet = now - Date.parse(progress.lastActivityAt) >= 10 * 60_000;
  const late = progress.timing && elapsed > progress.timing.usualUpper;
  return (
    <div className="processing-status">
      <div className="processing-clock">
        <span className="processing-ring" aria-hidden="true" />
        <span role="timer" aria-label="Elapsed time" aria-live="off">
          {clock(elapsed)}
        </span>
        <small>elapsed</small>
      </div>
      <strong role="status">{progress.message}</strong>
      <span>
        {progress.timing
          ? "Typically " +
            clock(progress.timing.typical) +
            " for this review (min:sec)."
          : "There isn’t a reliable timing estimate for this review yet."}
      </span>
      {quiet ? (
        <span role="status">
          No recent stage update. You can return here or{" "}
          <a href="/about#contact">contact us</a> with your review link.
        </span>
      ) : late ? (
        <span role="status">
          This is taking longer than usual. Your place is saved.
        </span>
      ) : null}
    </div>
  );
}
