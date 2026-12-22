"use client";
import { useEffect, useState } from "react";
import { CustomerError } from "../customer-error";
import { meetingLabel } from "./booking-calendar";
import { money } from "./project-rules";
import { bookingPath, projectStage, type ProjectRecord } from "./progress";

function RecordDetails({ project: p }: { project: ProjectRecord }) {
  const booked = p.status === "confirmed" && !!p.meetUrl;
  const paid =
    p.kind === "paid" &&
    (p.status === "confirmed" || p.status === "paid_pending_calendar");
  const closed = ["expired", "cancelled", "refunded"].includes(p.status);
  return (
    <details>
      <summary>
        {projectStage(p)} · {meetingLabel(p.slot)}
      </summary>
      {paid && (
        <p>
          {money(p.deposit)} deposit paid · {money(p.total)} agreed total ·{" "}
          {p.balancePaid ? "Balance paid" : money(p.balance) + " balance"}
        </p>
      )}
      {p.status === "paid_pending_calendar" && (
        <p>
          Your payment is verified. Please check the same booking. Don’t pay
          again.
        </p>
      )}
      {p.brief && (
        <details>
          <summary>View shared brief and notes</summary>
          <p style={{ whiteSpace: "pre-wrap" }}>{p.brief}</p>
        </details>
      )}
      {!closed && (
        <a href={bookingPath(p.id)}>
          {booked ? "View confirmation →" : "Check this reservation →"}
        </a>
      )}
      {booked && (
        <>
          {p.meetUrl?.startsWith("https://meet.google.com/") && (
            <a href={p.meetUrl}>Open Google Meet ↗</a>
          )}
          <a
            href={
              "mailto:marcus@mysocialimpact.org?subject=" +
              encodeURIComponent("Request a meeting change · " + p.id)
            }
          >
            Request a change by email →
          </a>
        </>
      )}
      <small>Reference {p.id}</small>
    </details>
  );
}
export function ProjectHistory({
  scope,
  legacy,
}: {
  scope: string;
  legacy: string[];
}) {
  const [items, set] = useState<ProjectRecord[]>();
  const [error, fail] = useState(false);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/we-build/projects/progress", {
      headers: { "x-workshop-account": scope },
      cache: "no-store",
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(28000)]),
    })
      .then(async (r) => {
        if (!r.ok) throw Error();
        const data = await r.json();
        if (!Array.isArray(data.projects)) throw Error();
        if (!controller.signal.aborted) set(data.projects);
      })
      .catch(() => {
        if (!controller.signal.aborted) fail(true);
      });
    return () => controller.abort();
  }, [scope, attempt]);
  const older = legacy.filter((id) => !items?.some((p) => p.id === id));
  return (
    <div className="project-history">
      {error ? (
        <CustomerError
          unexpected
          message="We couldn’t check your bookings. If you’ve paid, don’t pay again."
        >
          <button
            onClick={() => {
              fail(false);
              retry((n) => n + 1);
            }}
          >
            Retry booking history
          </button>
        </CustomerError>
      ) : !items ? (
        <span role="status">Checking project records…</span>
      ) : items.length === 0 && !older.length ? (
        <p>
          No bookings yet. Your shared brief, payment and meeting will appear
          here.
        </p>
      ) : null}
      {items?.map((p) => (
        <RecordDetails key={p.id} project={p} />
      ))}
      {(items || error) &&
        older.map((id) => (
          <a key={id} href={bookingPath(id)}>
            Open booking on this browser · {id.slice(0, 8)} →
          </a>
        ))}
    </div>
  );
}
