"use client";
import { assessmentTierNames } from "@/lib/assessment-pricing";
import { assessmentProgressActive } from "@/lib/paid-assessment-progress";
import Link from "next/link";
import { PerspectiveOptions } from "./perspective-options";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { api } from "./session";
import {
  type Workspace,
  type AssessmentState,
  stateLabel,
  stateAction,
  snapshotAccess,
  paidAssessmentAccess,
} from "./workspace-types";
import { FRAMEWORKS, frameworkNames, type Framework } from "@/lib/rubric";
import { displayScore } from "@/lib/publication";
import "./report-library.css";
const Viewer = dynamic(() => import("./source-reader"), {
  ssr: false,
  loading: () => <p role="status">Opening reader…</p>,
});
type Item = Omit<Workspace, "assessments"> & {
  founder_source_consent?: boolean;
  can_share_source?: boolean;
  processing_status?: string;
  updated_at: string;
  comparison?: {
    id: string;
    title: string;
    reporting_period: string;
    score: number;
    framework: Framework;
  }[];
  assessments: (AssessmentState & {
    summary?: string;
    recommendations?: { title: string; detail: string }[];
  })[];
};
const names = {
  claims: "Claims Code",
  excellence: "Excellence",
  report: "Design Review",
};
const date = (v: string) =>
  new Date(v).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
function Score({
  a,
  fallback,
  snapshot,
}: {
  a?: AssessmentState;
  fallback?: string;
  snapshot?: boolean;
}) {
  const label = fallback ?? stateLabel(a);
  const score =
    !fallback && label === "Completed" && a?.score != null
      ? displayScore(a.score)
      : null;
  return (
    <span
      className="lib-score"
      style={score ? { borderColor: score.colour } : undefined}
    >
      {!fallback && label === "Completed" && a?.level && (
        <small>
          {a.level === "everyday"
            ? snapshot
              ? "Free snapshot"
              : "Everyday AI"
            : assessmentTierNames[a.level]}{" "}
        </small>
      )}
      {score ? (
        <>
          <strong>{score.percent}</strong>/100
        </>
      ) : (
        label
      )}
    </span>
  );
}
function useResource<T>(
  url: string,
  revision: number,
  poll: (value: T) => boolean,
) {
  const [state, setState] = useState<{
    url: string;
    value?: T;
    error?: string;
  }>();
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    let polling = false;
    async function refresh() {
      try {
        const value = await api(url, { signal: controller.signal });
        if (active) {
          setState({ url, value });
          polling = poll(value);
          if (polling) timer = setTimeout(refresh, 12000);
        }
      } catch (e) {
        if (active && polling) timer = setTimeout(refresh, 12000);
        else if (active)
          setState({
            url,
            error: e instanceof Error ? e.message : "Please try again.",
          });
      }
    }
    void refresh();
    return () => {
      active = false;
      controller.abort();
      clearTimeout(timer);
    };
  }, [url, revision, poll]);
  return state?.url === url ? state : undefined;
}
const pending = (item: Item) =>
  item.paid_assessments?.some((job) =>
    assessmentProgressActive(job.generation),
  ) ||
  item.assessments.some((a) => ["queued", "running"].includes(a.status)) ||
  item.processing_status === "queued" ||
  item.processing_status === "running";
const pollList = (page: { rows: Item[]; hasNext: boolean }) =>
  page.rows.some(pending);
const pollDetail = (d: { workspace: Item }) => pending(d.workspace);
export function ReportLibrary({ founder }: { founder: boolean }) {
  const [input, setInput] = useState(""),
    [q, setQ] = useState(""),
    [filter, setFilter] = useState("all"),
    [page, setPage] = useState(1),
    [selected, select] = useState(""),
    [revision, reload] = useState(0);
  useEffect(() => {
    const timer = setTimeout(() => {
      if (q !== input.trim()) {
        setPage(1);
        setQ(input.trim());
        select("");
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [input, q]);
  const state = useResource(
    "/api/library?" + new URLSearchParams({ q, filter, page: String(page) }),
    revision,
    pollList,
  );
  const [focusTarget, setFocusTarget] = useState("");
  useEffect(() => {
    if (focusTarget) {
      document.getElementById(focusTarget)?.focus();
      setFocusTarget("");
    }
  }, [focusTarget, selected]);
  const selectionQueue = useRef(Promise.resolve());
  function openReport(reportId: string) {
    select(reportId);
    setFocusTarget("library-detail");
    selectionQueue.current = selectionQueue.current
      .then(async () => {
        await api("/api/workspace", {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ review: reportId }),
        });
        window.dispatchEvent(new Event("mid-workspace-refresh"));
      })
      .catch(() => {
        /* The detail still verifies access independently. */
      });
  }
  function close() {
    setFocusTarget("row-" + selected);
    select("");
  }
  return (
    <div
      id="saved-reports"
      data-chapter="Saved reports"
      className={"report-lib " + (selected ? "has-selection" : "")}
    >
      <header className="lib-head">
        <div>
          <p>Private workspace</p>
          <h1>
            My reports<span>.</span>
          </h1>
        </div>
        <div>
          {founder && <Link href="/founder">Founder dashboard</Link>}
          <Link className="button primary" href="/review">
            Review a draft or finished report →
          </Link>
        </div>
      </header>
      <div className="lib-layout">
        <section className="lib-list" aria-label="Your report library">
          <label htmlFor="library-search">Search your library</label>
          <input
            id="library-search"
            type="search"
            placeholder="Report, organisation or date"
            value={input}
            maxLength={160}
            onChange={(e) => setInput(e.target.value)}
          />
          <div className="lib-filters" aria-label="Filter reports">
            {[
              ["all", "All"],
              ["progress", "In progress"],
              ["completed", "Completed"],
            ].map(([key, label]) => (
              <button
                key={key}
                aria-pressed={filter === key}
                onClick={() => {
                  setFilter(key);
                  setPage(1);
                  select("");
                }}
              >
                {label}
              </button>
            ))}
          </div>
          <p className="lib-caption">
            {filter === "completed"
              ? "Reports with completed assessments"
              : filter === "progress"
                ? "Assessments or document processing in progress"
                : "Most recently updated first"}
          </p>
          {state?.error ? (
            <p role="alert">
              {state.error}{" "}
              <button onClick={() => reload((n) => n + 1)}>Retry</button>
            </p>
          ) : !state?.value ? (
            <p role="status">Loading reports…</p>
          ) : (
            <>
              {!state.value.rows.length && (
                <p>
                  {q || filter !== "all"
                    ? "No matching reports."
                    : "Your library is empty. Upload a report to get started."}
                </p>
              )}
              {state.value.rows.map((w) => (
                <button
                  id={"row-" + w.root_id}
                  className="lib-row"
                  key={w.id}
                  aria-expanded={selected === w.root_id}
                  onClick={() => openReport(w.root_id)}
                >
                  <span className="lib-title">
                    <small>
                      {w.organisation || "Organisation unavailable"}
                    </small>
                    <strong>{w.title}</strong>
                    <small>
                      {w.reporting_period || "Period unavailable"} · Uploaded{" "}
                      {date(w.created_at)}
                    </small>
                  </span>
                  <span className="lib-indicators">
                    {FRAMEWORKS.map((f) => (
                      <span key={f}>
                        <small>{names[f]}</small>
                        <Score
                          a={w.assessments.find((a) => a.framework === f)}
                          snapshot={w.commercial_model === "snapshot_v1"}
                          fallback={
                            paidAssessmentAccess(w, f)?.label ??
                            (w.assessments.some((a) => a.framework === f)
                              ? undefined
                              : snapshotAccess(w, f)?.label)
                          }
                        />
                      </span>
                    ))}
                  </span>
                </button>
              ))}
              {(page > 1 || state.value.hasNext) && (
                <nav className="lib-paging" aria-label="Report pages">
                  <button
                    disabled={page === 1}
                    onClick={() => {
                      select("");
                      setPage(page - 1);
                    }}
                  >
                    ← Previous
                  </button>
                  <span>Page {page}</span>
                  <button
                    disabled={!state.value.hasNext}
                    onClick={() => {
                      select("");
                      setPage(page + 1);
                    }}
                  >
                    Next →
                  </button>
                </nav>
              )}
            </>
          )}
        </section>
        {selected && (
          <section
            id="library-detail"
            tabIndex={-1}
            className="lib-detail"
            aria-label="Report details"
          >
            <button className="lib-back" onClick={close}>
              ← Report library
            </button>
            <Detail
              key={selected}
              id={selected}
              onRemove={() => {
                select("");
                setPage(1);
                reload((n) => n + 1);
              }}
            />
          </section>
        )}
      </div>
    </div>
  );
}
function Detail({ id, onRemove }: { id: string; onRemove: () => void }) {
  const [view, setView] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [revision, reload] = useState(0);
  const state = useResource("/api/library?review=" + id, revision, pollDetail),
    w = state?.value?.workspace;
  if (!w)
    return (
      <p role="status">
        {state?.error || "Opening report…"}{" "}
        {state?.error && (
          <button onClick={() => reload((n) => n + 1)}>Retry</button>
        )}
      </p>
    );
  const source = "/api/reviews/" + id + "/source";
  async function start(framework: Framework) {
    setBusy(true);
    try {
      const d = await api("/api/reviews/" + id, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ framework }),
      });
      window.location.assign("/reviews/" + d.id);
    } catch (e) {
      setError(String(e));
      setBusy(false);
    }
  }
  return (
    <>
      <div className="lib-cover">
        <p>{w.organisation || "Organisation unavailable"}</p>
        <h2>{w.title}</h2>
        <p>{w.reporting_period || "Reporting period unavailable"}</p>
      </div>
      <p>
        Uploaded {date(w.created_at)} · Updated {date(w.updated_at)}
      </p>
      {w.processing_status && (
        <p>
          Document preparation ·{" "}
          {w.processing_status === "complete"
            ? "Complete"
            : w.processing_status === "failed"
              ? "Needs attention"
              : "In progress"}
        </p>
      )}
      <div className="lib-source">
        <button onClick={() => setView(!view)} aria-expanded={view}>
          {view ? "Close PDF" : "Read original PDF"}
        </button>
        <a href={source} download>
          Download original
        </a>
      </div>
      {w.can_share_source && (
        <label className="checkbox">
          <input
            type="checkbox"
            checked={!!w.founder_source_consent}
            disabled={busy}
            onChange={async (e) => {
              setBusy(true);
              try {
                await api(source.replace(/source$/, "founder-source"), {
                  method: "POST",
                  headers: { "content-type": "application/json" },
                  body: JSON.stringify({ allow: e.target.checked }),
                });
                reload((n) => n + 1);
              } catch (e) {
                setError(String(e));
              } finally {
                setBusy(false);
              }
            }}
          />
          Allow the Founder to read my original PDF. You can withdraw permission
          here.
        </label>
      )}
      {view && <Viewer url={source} />}
      {FRAMEWORKS.map((f) => {
        const a = w.assessments.find((a) => a.framework === f),
          done = stateLabel(a) === "Completed";
        const entry =
          typeof window !== "undefined" &&
          new URLSearchParams(location.search).get("from") === "pricing"
            ? "pricing"
            : "library";
        const href = a
          ? "/reviews/" + a.id + (done ? "?results=1&from=" + entry : "")
          : "";
        const paid = paidAssessmentAccess(w, f);
        const access = a || paid ? null : snapshotAccess(w, f);
        return (
          <article key={f}>
            <h3>{frameworkNames[f]}</h3>
            <Score
              a={a}
              snapshot={w.commercial_model === "snapshot_v1"}
              fallback={paid?.label ?? access?.label}
            />{" "}
            {paid ? (
              <>
                <Link href={paid.href}>{paid.action} →</Link>
                <p>
                  {assessmentTierNames[paid.tier]}
                  {paid.detail ? ` · ${paid.detail}` : ""}
                </p>
                {done && (
                  <Link
                    href={
                      href +
                      (w.commercial_model === "snapshot_v1"
                        ? "#original-free-snapshot"
                        : "")
                    }
                  >
                    {w.commercial_model === "snapshot_v1"
                      ? "View free snapshot"
                      : "View original assessment"}{" "}
                    →
                  </Link>
                )}
              </>
            ) : a ? (
              <Link href={href}>{stateAction(a)} →</Link>
            ) : access?.explore ? (
              <PerspectiveOptions
                reviewId={access.reviewId}
                framework={f}
                href={access.href}
                freePerspective={w.free_perspective}
              />
            ) : access ? (
              <Link href={access.href}>{access.action} →</Link>
            ) : (
              <button disabled={busy} onClick={() => start(f)}>
                Start review →
              </button>
            )}
            {!paid && done && a?.level && (
              <p>
                <Link href={href + "#snapshot-upgrades"}>
                  {a.level === "human"
                    ? "Review next steps"
                    : "Explore upgrades"}{" "}
                  →
                </Link>
              </p>
            )}
            {done && a?.summary && <p>{a.summary}</p>}
            {done && !!a?.recommendations?.length && (
              <details>
                <summary>Priority recommendations</summary>
                <ol>
                  {a.recommendations.slice(0, 3).map((r, i) => (
                    <li key={i}>
                      <strong>{r.title}</strong> {r.detail}
                    </li>
                  ))}
                </ol>
              </details>
            )}
            {a?.delivery && <small>Report email · {a.delivery}</small>}
          </article>
        );
      })}
      {!!w.comparison?.length && (
        <section className="lib-comparison">
          <h3>Compare reporting periods</h3>
          <p>
            {frameworkNames[w.comparison[0].framework]} scores for{" "}
            {w.organisation}, using the same model, rubric and full criterion
            coverage. The figures describe what each report disclosed.
          </p>
          <ul>
            {w.comparison.map((c) => (
              <li key={c.id}>
                <Link href={"/reviews/" + c.id + "?results=1&from=library"}>
                  {c.reporting_period} · {c.title}
                </Link>
                <strong>{Math.round(c.score)}/100</strong>
                <progress
                  aria-label={c.reporting_period + " score"}
                  value={c.score}
                  max={100}
                />
              </li>
            ))}
          </ul>
        </section>
      )}
      <p>Available until {date(w.expires_at)}</p>
      {w.can_delete && (
        <button
          disabled={busy}
          onClick={async () => {
            if (!confirm("Delete this document and its reviews permanently?"))
              return;
            setBusy(true);
            try {
              await api("/api/reviews/" + id, { method: "DELETE" });
              onRemove();
            } catch (e) {
              setError(String(e));
              setBusy(false);
            }
          }}
        >
          Delete document &amp; reviews
        </button>
      )}
      {error && <p role="alert">{error}</p>}
    </>
  );
}
