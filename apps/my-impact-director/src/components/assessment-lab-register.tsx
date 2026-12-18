"use client";
import { useState } from "react";
import Link from "next/link";
import {
  experimentStates,
  labPath,
  type LabExperiment,
} from "@/lib/assessment-lab-types";
import { duration, kampala, usd } from "@/lib/assessment-lab-format";
export function LabRegister({
  experiments,
  initialSearch = "",
}: {
  experiments: LabExperiment[];
  initialSearch?: string;
}) {
  const [search, setSearch] = useState(initialSearch);
  const [status, setStatus] = useState("all");
  const [kind, setKind] = useState("all");
  const visible = experiments.filter(
    (x) =>
      (status === "all" || x.state === status) &&
      (kind === "all" || x.kind === kind) &&
      [x.name, x.documentTitle, x.data.model, x.data.provider]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase().trim()),
  );
  return (
    <>
      <div className="lab-filters">
        <label>
          Search experiments
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            type="search"
            placeholder="Document, experiment or model"
          />
        </label>
        <label>
          Status
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="all">All states</option>
            {experimentStates.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          Record type
          <select value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="all">All types</option>
            {["historical", "external", "prototype", "human"].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="lab-scroll" tabIndex={0} aria-label="Experiment register">
        <table className="lab-table">
          <thead>
            <tr>
              {[
                "Experiment",
                "Status",
                "Model",
                "Time",
                "Estimated use",
                "Run date",
              ].map((l) => (
                <th key={l} scope="col">
                  {l}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((x) => (
              <tr key={x.id}>
                <th scope="row">
                  <Link href={`${labPath}/experiments/${x.id}`}>{x.name}</Link>
                  <small>
                    {x.documentTitle} · {x.documentVersion}
                    {x.data.reference && " · Reference"}
                  </small>
                </th>
                <td>
                  <span className="lab-status" data-status={x.state}>
                    {x.state}
                  </span>
                </td>
                <td>{x.data.model ?? "Unknown"}</td>
                <td>
                  {duration(x.data.elapsedSeconds, x.data.approximateTime)}
                </td>
                <td>{usd(x.data.estimatedUsd)}</td>
                <td>{kampala(x.data.conductedAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!visible.length && <p>No experiments match these filters.</p>}
    </>
  );
}
