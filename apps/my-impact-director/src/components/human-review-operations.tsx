"use client";
import { CustomerError } from "@/components/customer-error";
import type { PaidReport } from "@/lib/paid-assessments";
import { useEffect, useState } from "react";
type Delivery = {
  status: "booked" | "in_review" | "delivered";
  reviewer_name: string | null;
  due_at: string | null;
  completed_at: string | null;
  judgement: string | null;
  actions: string | null;
};
type Task = Delivery & {
  order_id: string;
  title: string;
  organisation: string;
  revision: number;
  minutes_spent: number | null;
  actual_cost_pence: number | null;
  paid_pence: number;
  invoice_balance_pence: number;
  ai: Record<string, PaidReport> | null;
};
const endpoint = "/api/founder/human-reviews";
const date = (value: string | null) =>
  value
    ? new Date(value).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "To be agreed";
function statusText(status: Delivery["status"]) {
  return {
    booked: "Booked",
    in_review: "With your specialist",
    delivered: "Delivered",
  }[status];
}
export function HumanReviewDelivery({ reviewId }: { reviewId: string }) {
  const [task, setTask] = useState<Delivery | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    const abort = new AbortController();
    setTask(null);
    setError(false);
    fetch("/api/human-review/" + encodeURIComponent(reviewId), {
      signal: abort.signal,
    })
      .then(async (r) => {
        if (!r.ok) throw Error();
        const data = await r.json();
        setTask(data.task);
      })
      .catch(() => {
        if (!abort.signal.aborted) setError(true);
      });
    return () => abort.abort();
  }, [reviewId]);
  if (error)
    return (
      <CustomerError message="We couldn’t check your specialist review. Refresh to try again." />
    );
  if (!task) return null;
  return (
    <section aria-label="Your specialist review" className="panel">
      <h3>Your specialist review</h3>
      <p>
        <strong>{statusText(task.status)}</strong>
        {task.reviewer_name && " · " + task.reviewer_name}
      </p>
      {task.completed_at ? (
        <>
          <p>Completed {date(task.completed_at)}</p>
          <h4>Professional judgement</h4>
          <p style={{ whiteSpace: "pre-line" }}>{task.judgement}</p>
          <h4>Recommended actions</h4>
          <p style={{ whiteSpace: "pre-line" }}>{task.actions}</p>
        </>
      ) : (
        <p>
          Your specialist’s findings and recommendations will appear here.
          Target delivery {date(task.due_at)}.
        </p>
      )}
    </section>
  );
}
function TaskEditor({ task, refresh }: { task: Task; refresh: () => void }) {
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function submit(form: HTMLFormElement, action: string) {
    setBusy(true);
    setError("");
    const f = new FormData(form),
      due = f.get("due"),
      cost = f.get("cost");
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          id: task.order_id,
          revision: task.revision,
          action,
          judgement: f.get("judgement") || "",
          actions: f.get("actions") || "",
          minutes: f.get("minutes") ? Number(f.get("minutes")) : null,
          costPence: cost ? Math.round(Number(cost) * 100) : null,
          dueAt: due
            ? new Date(String(due) + "T12:00:00Z").toISOString()
            : undefined,
          attest: f.get("attest") === "on",
        }),
      });
      if (!response.ok) {
        const data = await response.json();
        throw Error(data.error || "Could not update the review.");
      }
      refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not update the review.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <details>
      <summary>
        {task.organisation || task.title} · {statusText(task.status)} ·{" "}
        {date(task.due_at)}
      </summary>
      <p>
        {task.title} · Paid £{(task.paid_pence / 100).toFixed(2)} · Invoice
        balance £{(task.invoice_balance_pence / 100).toFixed(2)}
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submit(
            e.currentTarget,
            ((e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement)
              .value,
          );
        }}
      >
        {task.status === "booked" ? (
          <button value="start" disabled={busy}>
            Assign to me and start
          </button>
        ) : task.status === "delivered" ? (
          <>
            <p>
              {task.reviewer_name} completed this review on{" "}
              {date(task.completed_at)}.
            </p>
            <p>{task.judgement}</p>
            <p>{task.actions}</p>
          </>
        ) : (
          <>
            <a href={endpoint + "/" + task.order_id + "/source"}>
              Download assigned source PDF
            </a>
            {Object.entries(task.ai || {}).map(([name, result]) => (
              <details key={name}>
                <summary>{name} AI assessment</summary>
                <p>{result.summary}</p>
                {result.sections.map((s) => (
                  <article key={s.principle}>
                    <h4>{s.principle}</h4>
                    <p>{s.finding}</p>
                    <p>{s.uncertainty}</p>
                    <p>{s.action}</p>
                  </article>
                ))}
              </details>
            ))}
            <label>
              Target delivery date
              <input
                type="date"
                name="due"
                defaultValue={task.due_at?.slice(0, 10)}
              />
            </label>
            <label>
              Professional judgement and supporting evidence
              <textarea
                name="judgement"
                rows={5}
                maxLength={6500}
                defaultValue={task.judgement || ""}
              />
            </label>
            <label>
              Recommended actions
              <textarea
                name="actions"
                rows={3}
                maxLength={3500}
                defaultValue={task.actions || ""}
              />
            </label>
            <label>
              Specialist time (minutes)
              <input
                type="number"
                min={1}
                max={10080}
                name="minutes"
                defaultValue={task.minutes_spent ?? ""}
              />
            </label>
            <label>
              Actual delivery cost (£, if known)
              <input
                type="number"
                min={0}
                max={100000}
                step=".01"
                name="cost"
                defaultValue={
                  task.actual_cost_pence == null
                    ? ""
                    : task.actual_cost_pence / 100
                }
              />
            </label>
            <label>
              <input type="checkbox" name="attest" /> I personally reviewed the
              source and stand behind these findings.
            </label>
            <button value="save" disabled={busy}>
              Save draft
            </button>{" "}
            <button value="deliver" disabled={busy}>
              Deliver to customer’s My Reports
            </button>
          </>
        )}
        {error && <p role="alert">{error}</p>}
      </form>
    </details>
  );
}
export function HumanReviewQueue() {
  const [tasks, setTasks] = useState<Task[]>([]),
    [error, setError] = useState(""),
    [version, setVersion] = useState(0),
    [page, setPage] = useState(0),
    [loading, setLoading] = useState(true);
  useEffect(() => {
    const abort = new AbortController();
    setError("");
    setLoading(true);
    fetch(endpoint + "?page=" + page, { signal: abort.signal })
      .then(async (r) => {
        if (!r.ok) throw Error("The specialist queue is unavailable.");
        setTasks(await r.json());
      })
      .catch((e) => {
        if (!abort.signal.aborted) setError(e.message);
      })
      .finally(() => {
        if (!abort.signal.aborted) setLoading(false);
      });
    return () => abort.abort();
  }, [page, version]);
  return (
    <section className="panel" aria-label="Specialist work">
      <h2>Human review queue</h2>
      <p>Confirmed bookings, personal review and delivery to My Reports.</p>
      {loading ? (
        <p>Loading reviews…</p>
      ) : error ? (
        <p role="alert">{error}</p>
      ) : tasks.length ? (
        tasks
          .slice(0, 20)
          .map((t) => (
            <TaskEditor
              key={t.order_id + ":" + t.revision}
              task={t}
              refresh={() => setVersion((v) => v + 1)}
            />
          ))
      ) : (
        <p>No confirmed reviews on this page.</p>
      )}
      {page > 0 && (
        <button onClick={() => setPage((v) => v - 1)}>Previous reviews</button>
      )}{" "}
      {tasks.length > 20 && (
        <button onClick={() => setPage((v) => v + 1)}>More reviews</button>
      )}
    </section>
  );
}
