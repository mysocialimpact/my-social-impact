"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "./session";
import { ReviewResults } from "./review-results";
import { PaidAssessmentReports } from "./paid-assessment-reports";
import {
  LibraryDates,
  LibraryStatus,
  libraryCost,
  libraryDuration,
  libraryScore,
} from "./assessment-library-display";
import { libraryTypes, libraryScopes } from "@/lib/assessment-library-labels";
import type {
  LibraryRun,
  RecordedNote,
} from "@/lib/founder-assessment-library";
import type { ReviewResult } from "@/lib/pipeline";
import type { PaidReport } from "@/lib/paid-assessments";
import type { PaidPerspectiveScores } from "@/lib/paid-perspective-scores";
import {
  methodologyHref,
  methodologyVersion,
} from "@/lib/methodology-definitions";
import { frameworkNames } from "@/lib/rubric";

type Result = {
  free: ReviewResult | null;
  paid: PaidReport | null;
  scores: PaidPerspectiveScores | null;
  notes: RecordedNote[];
  visual: { page: number; readable: boolean; description: string }[] | null;
};
const key = (r: LibraryRun) => r.run + ":" + r.framework;
const flags = {
  observation: "Observation",
  generous: "Too generous",
  harsh: "Too harsh",
  unsupported: "Unsupported finding",
  missed_evidence: "Missed evidence",
  useful: "Useful recommendation",
  investigate: "Investigate further",
};
const label = (r: LibraryRun) =>
  `${frameworkNames[r.framework]} · ${libraryTypes[r.tier]} · ${new Date(r.assessed).toLocaleDateString("en-GB", { timeZone: "UTC" })} · ${libraryScore(r.score)}`;
const sourceFor = (r: LibraryRun, page?: number) =>
  r.owned
    ? `/reviews/${r.review}/source${page ? "?page=" + page : ""}`
    : `/api/founder/source/${r.report}${page ? "#page=" + page : ""}`;

export function AssessmentLibraryDetail({
  history,
  initialReview,
  initialRun,
}: {
  history: LibraryRun[];
  initialReview: string;
  initialRun?: string;
}) {
  const initial =
    history.find((r) => r.run === initialRun && r.framework === "report") ??
    history.find((r) => r.run === initialRun) ??
    history.find(
      (r) => r.review === initialReview && r.framework === "report",
    ) ??
    history.find((r) => r.review === initialReview)!;
  const [left, setLeft] = useState(key(initial)),
    [right, setRight] = useState("");
  const chosen = history.find((r) => key(r) === left) ?? initial;
  const compare = history.find((r) => key(r) === right);
  function open(id: string) {
    const next = history.find((r) => key(r) === id);
    setLeft(id);
    if (next?.framework !== compare?.framework || id === right) setRight("");
  }
  return (
    <>
      <section className="founder-library-history">
        <h2>Saved assessments</h2>
        <div className="founder-library-history-list">
          {history.map((r) => (
            <button
              key={key(r)}
              type="button"
              onClick={() => open(key(r))}
              aria-pressed={left === key(r)}
            >
              <span>
                <strong>{frameworkNames[r.framework]}</strong>
                <small>
                  {libraryTypes[r.tier]} · {libraryScopes[r.scope]}
                </small>
                <small>
                  {new Date(r.assessed).toLocaleDateString("en-GB", {
                    timeZone: "UTC",
                  })}{" "}
                  ·{" "}
                  {r.models.length ? r.models.join(", ") : "Model unavailable"}
                </small>
              </span>
              <span>
                <strong>{libraryScore(r.score)}</strong>
                <LibraryStatus status={r.status} />
              </span>
            </button>
          ))}
        </div>
      </section>
      <div className="founder-library-compare">
        <label>
          Inspect assessment
          <select value={left} onChange={(e) => open(e.target.value)}>
            {history.map((r) => (
              <option key={key(r)} value={key(r)}>
                {label(r)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Compare with
          <select value={right} onChange={(e) => setRight(e.target.value)}>
            <option value="">Choose a saved assessment</option>
            {history
              .filter(
                (r) => r.framework === chosen.framework && key(r) !== left,
              )
              .map((r) => (
                <option key={key(r)} value={key(r)}>
                  {label(r)}
                </option>
              ))}
          </select>
        </label>
      </div>
      <div
        className="founder-library-review-grid"
        data-compare={Boolean(compare)}
      >
        <Inspection key={"left:" + left} run={chosen} />
        {compare && <Inspection key={"right:" + right} run={compare} />}
      </div>
    </>
  );
}

function Inspection({ run }: { run: LibraryRun }) {
  const [result, setResult] = useState<Result>();
  const [customer, setCustomer] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [criterion, setCriterion] = useState("");
  const path = "/api/founder/assessments/" + run.run;
  async function inspect() {
    setBusy(true);
    setMessage("");
    try {
      setResult(
        await api(path, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ action: "inspect", framework: run.framework }),
        }),
      );
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to open this assessment.",
      );
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    setCriterion("");
  }, [run.run, run.framework]);
  const freeScore = result?.free?.scores[run.framework];
  const paidCriteria =
    result?.paid?.sections.flatMap((s) => s.criteria ?? []) ?? [];
  const tests = freeScore?.principles.flatMap((p) => p.tests) ?? [];
  const evidence = result?.visual?.length
    ? result.visual
    : (result?.paid?.designAudit?.observations ??
      result?.free?.visualInspection?.observations);
  const process = result?.free?.assessmentProcess;
  const limitations =
    result?.free?.limitations ??
    result?.paid?.sections.map((s) => s.uncertainty).filter(Boolean);
  return (
    <section className="founder-library-inspection">
      <header>
        <div>
          <small>
            {libraryTypes[run.tier]} · {libraryScopes[run.scope]}
          </small>
          <h2>{frameworkNames[run.framework]}</h2>
        </div>
        <strong className="founder-library-head-score">
          {libraryScore(run.score)}
          <small>/100</small>
        </strong>
      </header>
      <p>
        <LibraryStatus status={run.status} />{" "}
        {run.published && <span>Publication link recorded</span>}
        {run.viewed && (
          <span>
            {" "}
            Result viewed{" "}
            {new Date(run.viewed).toLocaleDateString("en-GB", {
              timeZone: "UTC",
            })}
          </span>
        )}
      </p>
      {run.score == null && run.calculated != null && (
        <p>
          Calculated {libraryScore(run.calculated)}/100 · withheld from
          publication
        </p>
      )}
      <LibraryDates
        uploaded={run.uploaded}
        assessed={run.assessed}
        period={run.reporting_period}
      />
      <dl className="founder-library-facts">
        <div>
          <dt>Model</dt>
          <dd>{run.models.join(", ") || "Unknown"}</dd>
        </div>
        <div>
          <dt>Scoring reasoning</dt>
          <dd>
            {run.scoring_reasoning ||
              run.reasoning?.join(", ") ||
              process?.configuration?.scoring?.reasoningEffort ||
              "Unknown"}
          </dd>
        </div>
        <div>
          <dt>Source version</dt>
          <dd>{run.source_version || "Unknown"}</dd>
        </div>
        <div>
          <dt>Methodology</dt>
          <dd>
            {(() => {
              const version = methodologyVersion(
                run.framework,
                run.methodology,
              );
              return version ? (
                <Link href={methodologyHref(run.framework, version)}>
                  {version} · View criteria
                </Link>
              ) : (
                run.methodology || "Unverified"
              );
            })()}
          </dd>
        </div>
        <div>
          <dt>Intelligence configuration</dt>
          <dd>
            <Link
              href={`/founder/assessments/${run.review}/intelligence?run=${run.run}&framework=${run.framework}`}
            >
              {typeof run.intelligence_config?.protocol === "string"
                ? run.intelligence_config.protocol
                : run.intelligence_id
                  ? "Historical saved configuration"
                  : "Recorded history and gaps"}{" "}
              →
            </Link>
          </dd>
        </div>
        <div>
          <dt>Prompt revision</dt>
          <dd>{run.prompt_version || "Run-specific revision unavailable"}</dd>
        </div>
        <div>
          <dt>Recorded AI spend</dt>
          <dd>
            {libraryCost(run.cost)}
            {run.unmetered > 0 && ` · ${run.unmetered} unmetered events`}
          </dd>
        </div>
        <div>
          <dt>
            {run.run !== run.review && run.metered_span_ms
              ? "Metered run span"
              : "Elapsed processing"}
          </dt>
          <dd>
            {libraryDuration(
              run.run !== run.review && run.metered_span_ms
                ? run.metered_span_ms
                : run.duration,
            )}
          </dd>
        </div>
        <div>
          <dt>Images inspected</dt>
          <dd>
            {run.framework !== "report"
              ? "—"
              : (run.visual_pages?.length ?? run.pages ?? "Unknown")}
          </dd>
        </div>
        <div>
          <dt>Recorded render width</dt>
          <dd>{run.pixels ? `${run.pixels}px` : "Unknown"}</dd>
        </div>
      </dl>
      <div className="founder-library-actions">
        {run.source && <a href={sourceFor(run)}>Open original PDF →</a>}
        {run.view &&
          run.status === "completed" &&
          (!result ? (
            <button
              className="button primary"
              type="button"
              disabled={busy}
              onClick={() => void inspect()}
            >
              Inspect assessment intelligence
            </button>
          ) : run.owned ? (
            <Link
              href={`/reviews/${run.review}?results=1${run.run === run.review ? "" : "#paid-assessment-" + run.run + "-" + run.framework}`}
            >
              View customer experience →
            </Link>
          ) : (
            <button
              className="button secondary"
              type="button"
              onClick={() => setCustomer(!customer)}
            >
              {customer
                ? "Inspect assessment intelligence"
                : "View customer experience"}
            </button>
          ))}
      </div>
      {!run.source && (
        <p className="founder-library-notice">
          The account owner hasn’t shared the original PDF with the Founder.
        </p>
      )}
      {!run.view && (
        <p className="founder-library-notice">
          Detailed findings, supporting evidence and calibration notes require
          the account owner’s permission.
        </p>
      )}
      <p role="status">{message}</p>
      {result &&
        customer &&
        (result.paid ? (
          <PaidAssessmentReports
            founderRecord
            reviewId={run.review}
            human={false}
            reports={[
              {
                framework: run.framework,
                tier: run.tier === "advanced" ? "advanced" : "ultimate",
                status: "ready",
                result: result.paid,
                model: run.models[0] ?? null,
                scores: result.scores,
                orderId: run.run,
              },
            ]}
          />
        ) : (
          result.free && (
            <ReviewResults admin id={run.review} result={result.free} />
          )
        ))}
      {result && !customer && (
        <>
          {(result.free?.editorial?.verdict ||
            result.paid?.designAudit?.editorial?.verdict ||
            result.paid?.summary ||
            result.free?.actions.summary) && (
            <p className="founder-library-verdict">
              {result.free?.editorial?.verdict ||
                result.paid?.designAudit?.editorial?.verdict ||
                result.paid?.summary ||
                result.free?.actions.summary}
            </p>
          )}
          <details open>
            <summary>Criterion scores and evidence</summary>
            {paidCriteria.map((c) => (
              <article className="founder-library-criterion" key={c.id}>
                <h4>
                  {c.question} · {libraryScore(c.score)}/4
                </h4>
                <p>{c.rationale}</p>
                <Evidence
                  run={run}
                  pages={c.visualPages}
                  evidence={c.evidence}
                />
                <button
                  className="text-link"
                  type="button"
                  onClick={() => {
                    setCriterion(c.id);
                    document
                      .getElementById("qa-" + run.run)
                      ?.scrollIntoView({ block: "center" });
                  }}
                >
                  Comment on this criterion
                </button>
              </article>
            ))}
            {tests.map((c) => (
              <article className="founder-library-criterion" key={c.id}>
                <h4>
                  {c.id} · {libraryScore(c.score)}/4
                </h4>
                <p>{c.explanation}</p>
                {c.improvement && <p>{c.improvement}</p>}
                <Evidence
                  run={run}
                  pages={c.visualPages ?? []}
                  evidence={c.evidence ?? []}
                />
                <button
                  className="text-link"
                  type="button"
                  onClick={() => {
                    setCriterion(c.id);
                    document
                      .getElementById("qa-" + run.run)
                      ?.scrollIntoView({ block: "center" });
                  }}
                >
                  Comment on this criterion
                </button>
              </article>
            ))}
            {!tests.length && !paidCriteria.length && (
              <p>Criterion details were unavailable in this saved result.</p>
            )}
          </details>
          {!!result.paid?.sections.length && (
            <details>
              <summary>Findings and recommendations</summary>
              {result.paid.sections.map((section) => (
                <article key={section.principle}>
                  <h4>{section.principle}</h4>
                  <p>{section.finding}</p>
                  <p>{section.action}</p>
                  {section.example && <p>{section.example}</p>}
                </article>
              ))}
            </details>
          )}
          {result.free && (
            <details>
              <summary>Read original findings and recommendations</summary>
              <ReviewResults admin id={run.review} result={result.free} />
            </details>
          )}
          {!!limitations?.length && (
            <details>
              <summary>Assessment limitations</summary>
              <ul>
                {limitations.map((l, i) => (
                  <li key={i}>{l}</li>
                ))}
              </ul>
            </details>
          )}
          {!!evidence?.length && (
            <details>
              <summary>
                Visual evidence · {evidence.length} page observations
              </summary>
              {evidence.map((e) => (
                <article className="founder-library-criterion" key={e.page}>
                  <h4>
                    {run.source ? (
                      <a href={sourceFor(run, e.page)}>PDF page {e.page}</a>
                    ) : (
                      `PDF page ${e.page}`
                    )}
                  </h4>
                  <p>{e.description}</p>
                  {run.owned && run.run !== run.review && run.pixels && (
                    <a
                      href={`/api/founder/assessments/${run.run}/pages/${e.page}`}
                    >
                      Open saved assessment image →
                    </a>
                  )}
                </article>
              ))}
            </details>
          )}
          <details>
            <summary>Run telemetry</summary>
            <dl className="founder-library-facts">
              <div>
                <dt>Recorded provider events</dt>
                <dd>{run.calls}</dd>
              </div>
              <div>
                <dt>Input tokens</dt>
                <dd>{run.tokens_in ?? process?.inputTokens ?? "Unknown"}</dd>
              </div>
              <div>
                <dt>Output tokens</dt>
                <dd>{run.tokens_out ?? process?.outputTokens ?? "Unknown"}</dd>
              </div>
              <div>
                <dt>Reported model time</dt>
                <dd>
                  {libraryDuration(
                    run.model_ms ??
                      (process?.modelDurationMs != null
                        ? String(process.modelDurationMs)
                        : null),
                  )}
                </dd>
              </div>
              {run.scoring_reasoning &&
                run.reasoning &&
                run.reasoning.length > 1 && (
                  <div>
                    <dt>Reasoning across recorded attempts</dt>
                    <dd>{run.reasoning.join(", ")}</dd>
                  </div>
                )}
              {run.run !== run.review && run.duration && (
                <div>
                  <dt>Elapsed since order first ran</dt>
                  <dd>{libraryDuration(run.duration)}</dd>
                </div>
              )}
            </dl>
            {!!run.stages?.length && <p>{run.stages.join(" · ")}</p>}
          </details>
          <section className="founder-library-qa" id={"qa-" + run.run}>
            <h3>Human quality assurance</h3>
            {result.notes.map((n) => (
              <article key={n.id}>
                <strong>
                  {n.reviewer || "Founder"} · {flags[n.flag]}
                </strong>
                {n.score != null && (
                  <p>
                    Human {libraryScore(n.score)}/100
                    {run.score != null &&
                      ` · AI ${libraryScore(run.score)}/100 · Difference ${libraryScore(n.score - Number(run.score))} points`}
                  </p>
                )}
                {n.criterion && <small>{n.criterion}</small>}
                <p>{n.note}</p>
              </article>
            ))}
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const form = e.currentTarget,
                  values = new FormData(form),
                  score = String(values.get("score") ?? "");
                setBusy(true);
                setMessage("");
                try {
                  await api(path, {
                    method: "POST",
                    headers: { "content-type": "application/json" },
                    body: JSON.stringify({
                      action: "note",
                      framework: run.framework,
                      note: {
                        score: score === "" ? null : Number(score),
                        criterion,
                        flag: values.get("flag"),
                        note: values.get("note"),
                        reviewer: values.get("reviewer"),
                      },
                    }),
                  });
                  form.reset();
                  setCriterion("");
                  await inspect();
                } catch (error) {
                  setMessage(
                    error instanceof Error
                      ? error.message
                      : "Unable to save feedback.",
                  );
                  setBusy(false);
                }
              }}
            >
              <label>
                Practitioner name
                <input name="reviewer" maxLength={120} placeholder="Founder" />
              </label>
              <label>
                Independent score out of 100
                <input
                  name="score"
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                />
              </label>
              <label>
                Criterion
                <select
                  value={criterion}
                  onChange={(e) => setCriterion(e.target.value)}
                >
                  <option value="">Whole assessment</option>
                  {[...paidCriteria, ...tests].map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.id}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Judgement
                <select name="flag">
                  {Object.entries(flags).map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </select>
              </label>
              <label className="founder-library-qa-note">
                Professional judgement
                <textarea
                  name="note"
                  minLength={5}
                  maxLength={4000}
                  required
                  rows={3}
                />
              </label>
              <button className="button primary" disabled={busy}>
                Save human judgement
              </button>
            </form>
          </section>
        </>
      )}
    </section>
  );
}

function Evidence({
  run,
  pages,
  evidence,
}: {
  run: LibraryRun;
  pages: number[];
  evidence: { page: number; quote: string }[];
}) {
  return (
    <>
      {!!pages.length && (
        <p>
          Observed on{" "}
          {pages.map((p, i) => (
            <span key={p}>
              {i > 0 ? ", " : ""}
              {run.source ? (
                <a href={sourceFor(run, p)}>page {p}</a>
              ) : (
                `page ${p}`
              )}
            </span>
          ))}
        </p>
      )}
      {evidence.map((e, i) => (
        <blockquote key={i}>
          {e.quote} <small>PDF page {e.page}</small>
        </blockquote>
      ))}
    </>
  );
}
