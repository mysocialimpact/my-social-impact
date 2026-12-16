"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { usd, duration, qty } from "@/lib/assessment-lab-format";
import {
  compareExperiments,
  frameworkLabels,
  labCriteria,
  labPrinciples,
  labPath,
  type LabExperiment,
  type ScoreRow,
} from "@/lib/assessment-lab-types";

const methodology = Object.keys(
  frameworkLabels,
) as (keyof typeof frameworkLabels)[];
const coverage = (x: LabExperiment) =>
  x.data.scores?.reportedCoverage ??
  (x.data.scores?.scoredCriteria == null
    ? "Unknown"
    : `${x.data.scores.scoredCriteria}/${x.data.scores.totalCriteria ?? "unknown"}`);

export function LabCompare({ experiments }: { experiments: LabExperiment[] }) {
  const historical = experiments.filter((x) => x.data.scores?.overall);
  const featured = historical.filter((x) =>
    x.data.provenance?.startsWith(
      "Founder-supplied BoxWise benchmark comparison.",
    ),
  );
  const [selected, setSelected] = useState(
    (featured.length >= 2 ? featured : historical).slice(0, 3).map((x) => x.id),
  );
  const [filter, setFilter] = useState("all");
  const [differencesOnly, setDifferencesOnly] = useState(false);
  const runs = selected.flatMap(
    (id) => experiments.find((x) => x.id === id) ?? [],
  );
  const baseline = runs[0];
  const pairs = useMemo(
    () =>
      Object.fromEntries(
        runs.slice(1).map((x) => [x.id, compareExperiments(baseline, x)]),
      ),
    [runs, baseline],
  );
  const groups = [
    {
      key: "principles" as const,
      title: "Principle scores",
      canonical: labPrinciples,
    },
    {
      key: "criteria" as const,
      title: "Criterion scores and evidence",
      canonical: labCriteria,
    },
  ];
  return (
    <div className="lab-comparison">
      <fieldset className="lab-select-runs">
        <legend>Choose up to four experiments</legend>
        {experiments.map((x) => (
          <label key={x.id}>
            <input
              type="checkbox"
              checked={selected.includes(x.id)}
              disabled={!selected.includes(x.id) && selected.length >= 4}
              onChange={(event) =>
                setSelected((old) =>
                  event.target.checked
                    ? [...old, x.id]
                    : old.filter((id) => id !== x.id),
                )
              }
            />
            <span>
              {x.name}
              <small>
                {x.documentTitle} · {x.documentVersion}
              </small>
            </span>
          </label>
        ))}
      </fieldset>
      {!runs.length ? (
        <p>Select experiments to compare.</p>
      ) : (
        <>
          <div className="lab-legend" aria-label="Series order">
            {runs.map((x, i) => (
              <Link key={x.id} href={`${labPath}/experiments/${x.id}`}>
                <span className={`series-dot series-${i}`} />
                {x.name}
              </Link>
            ))}
          </div>
          <div className="lab-charts">
            {methodology.map((f) => (
              <div key={f} className="lab-chart">
                <h3>{frameworkLabels[f]}</h3>
                {runs.map((x, i) => {
                  const score = x.data.scores?.overall?.[f];
                  const shown =
                    score == null
                      ? "—"
                      : Number.isInteger(score)
                        ? String(score)
                        : score.toFixed(2);
                  return (
                    <div className="lab-chart-line" key={x.id}>
                      <div className="lab-bar-track">
                        <span
                          title={`${x.name} · ${score ?? "Unknown"}`}
                          className={`series-${i}`}
                          style={{ width: `${score ?? 0}%` }}
                        />
                      </div>
                      <Link
                        aria-label={`${shown} · ${x.name}`}
                        href={`${labPath}/experiments/${x.id}`}
                      >
                        {shown}
                      </Link>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
          <div
            className="lab-scroll"
            tabIndex={0}
            aria-label="Comparison table"
          >
            <table className="lab-table">
              <thead>
                <tr>
                  <th scope="col">Measure</th>
                  {runs.map((x) => (
                    <th key={x.id} scope="col">
                      <Link href={`${labPath}/experiments/${x.id}`}>
                        {x.name}
                      </Link>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[
                  ["Criterion coverage", (x: LabExperiment) => coverage(x)],
                  [
                    "Processing time",
                    (x: LabExperiment) =>
                      duration(x.data.elapsedSeconds, x.data.approximateTime),
                  ],
                  [
                    "Estimated AI usage",
                    (x: LabExperiment) => usd(x.data.estimatedUsd),
                  ],
                  [
                    "Actual expenditure",
                    (x: LabExperiment) => usd(x.data.actualUsd),
                  ],
                  [
                    "API calls / retries",
                    (x: LabExperiment) =>
                      `${x.data.calls ?? "Unknown"} / ${x.data.retries ?? "unknown"}`,
                  ],
                  [
                    "Manual intervention",
                    (x: LabExperiment) =>
                      x.data.manual == null
                        ? "Unknown"
                        : x.data.manual
                          ? "Required"
                          : "None",
                  ],
                  [
                    "Validation / reliability",
                    (x: LabExperiment) =>
                      x.data.failures?.join("; ") ||
                      (x.state === "failed" ? "Failed" : "Unknown"),
                  ],
                  [
                    "Rubric / scoring basis",
                    (x: LabExperiment) =>
                      [
                        x.data.rubricVersion,
                        ...new Set(Object.values(x.data.scores?.basis ?? {})),
                      ]
                        .filter(Boolean)
                        .join(" · ") || "Unknown",
                  ],
                  [
                    "Human-rated recommendation practicality",
                    (x: LabExperiment) =>
                      x.recommendationQuality == null
                        ? "Unassessed"
                        : `${qty(x.recommendationQuality)}/5`,
                  ],
                  [
                    "Recommendation evidence",
                    (x: LabExperiment) => x.data.recommendations || "Unknown",
                  ],
                ].map(([label, read]) => (
                  <tr key={label as string}>
                    <th scope="row">{label as string}</th>
                    {runs.map((x) => (
                      <td key={x.id}>
                        {(read as (x: LabExperiment) => string)(x)}
                      </td>
                    ))}
                  </tr>
                ))}
                {runs.length > 1 && (
                  <tr>
                    <th scope="row">
                      Criterion agreement with first experiment
                    </th>
                    {runs.map((x, i) => {
                      const p = pairs[x.id];
                      return (
                        <td key={x.id}>
                          {i === 0 ? (
                            "Reference column"
                          ) : p?.joint ? (
                            <>
                              {p.exact}/{p.joint} exact
                              <br />
                              {p.withinOne}/{p.joint} within one point
                              {p.incompatible > 0 && (
                                <>
                                  <br />
                                  {p.incompatible} incompatible scores
                                </>
                              )}
                            </>
                          ) : p?.incompatible ? (
                            `${p.incompatible} incompatible scores`
                          ) : (
                            "Matching score records unavailable"
                          )}
                        </td>
                      );
                    })}
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {runs
            .filter((x) => x.data.reportedAgreement)
            .map((x) => {
              const r = x.data.reportedAgreement!;
              return (
                <p className="lab-callout" key={x.id}>
                  <strong>Reported BoxWise agreement.</strong> {r.exact}/
                  {r.joint} exact and {r.withinOne}/{r.joint} within one point
                  with {r.comparison}. The historical source reports these
                  figures. Agreement measures concordance. Accuracy requires
                  evidence and independent judgement.
                </p>
              );
            })}
          <div className="lab-filters">
            <label>
              Methodology{" "}
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              >
                <option value="all">All methodologies</option>
                {methodology.map((f) => (
                  <option key={f} value={f}>
                    {frameworkLabels[f]}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <input
                type="checkbox"
                checked={differencesOnly}
                onChange={(e) => setDifferencesOnly(e.target.checked)}
              />{" "}
              Only differences of two points or more
            </label>
          </div>
          {groups.map(({ key, title, canonical }) => {
            const idOf = (row: Pick<ScoreRow, "framework" | "id">) =>
              row.framework + ":" + row.id;
            const rows = new Map(canonical.map((row) => [idOf(row), row]));
            const scoreMaps = runs.map(
              (x) =>
                new Map(
                  (x.data.scores?.[key] ?? []).map((row) => [idOf(row), row]),
                ),
            );
            scoreMaps.forEach((map) =>
              map.forEach((row, id) => {
                if (!rows.has(id))
                  rows.set(id, {
                    id: row.id,
                    framework: row.framework,
                    label: row.label ?? row.id,
                  });
              }),
            );
            const visible = [...rows].filter(
              ([id, row]) =>
                (filter === "all" || row.framework === filter) &&
                (!differencesOnly ||
                  (key === "criteria" &&
                    runs
                      .slice(1)
                      .some(
                        (x) => Math.abs(pairs[x.id]?.differences[id] ?? 0) >= 2,
                      ))),
            );
            if (differencesOnly && key === "principles") return null;
            return (
              <details
                className="lab-detail"
                key={key}
                open={differencesOnly || undefined}
              >
                <summary>
                  {title} <span>{visible.length}</span>
                </summary>
                {!visible.length ? (
                  <p>No matching material differences.</p>
                ) : (
                  <div className="lab-scroll" aria-label={title} tabIndex={0}>
                    <table className="lab-table">
                      <thead>
                        <tr>
                          <th scope="col">
                            {key === "criteria" ? "Criterion" : "Principle"}
                          </th>
                          {runs.map((x) => (
                            <th key={x.id} scope="col">
                              {x.name}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {visible.map(([id, row]) => (
                          <tr key={id}>
                            <th scope="row">
                              <small>{frameworkLabels[row.framework]}</small>
                              {row.label}
                            </th>
                            {runs.map((x, i) => {
                              const result = scoreMaps[i].get(id);
                              const delta =
                                key === "criteria"
                                  ? pairs[x.id]?.differences[id]
                                  : undefined;
                              return (
                                <td
                                  key={x.id}
                                  className={
                                    delta !== undefined && Math.abs(delta) >= 2
                                      ? "lab-material"
                                      : undefined
                                  }
                                >
                                  {result ? (
                                    <details>
                                      <summary>
                                        {result.score == null
                                          ? "Unscored"
                                          : `${result.score}/${result.maximum}`}
                                        {delta !== undefined &&
                                          delta !== 0 &&
                                          ` (${delta > 0 ? "+" : ""}${delta})`}
                                      </summary>
                                      <ScoreEvidence item={result} />
                                    </details>
                                  ) : (
                                    <span aria-label="Score unavailable">
                                      —
                                    </span>
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </details>
            );
          })}
        </>
      )}
    </div>
  );
}

export function ScoreEvidence({ item }: { item: ScoreRow }) {
  return (
    <>
      {item.rationale && <p>{item.rationale}</p>}
      {item.visualPages?.length ? (
        <p>Visual pages {item.visualPages.join(", ")}</p>
      ) : null}
      {item.evidence?.map((e, i) => (
        <blockquote key={`${e.page}-${i}`}>
          Page {e.page}
          {e.quote && <> · {e.quote}</>}
        </blockquote>
      ))}
      {!item.rationale &&
        !item.visualPages?.length &&
        !item.evidence?.length && <p>Evidence detail unavailable.</p>}
    </>
  );
}
