"use client";

import { useState } from "react";
import { Arrow } from "@/components/icons";
import type { CohortEntry } from "@/lib/pwc-impact-cohort";
import { Trophy } from "./trophy";
import s from "./style.module.css";

type Report = CohortEntry & { score: number | null; status: string | null };

function ReportRow({ report: r }: { report: Report }) {
  const url = r.pdf ?? r.reportLink;
  return (
    <details className={s.report}>
      <summary>
        <strong>{r.name}</strong>
        <span className={s.year}>{r.year}</span>
        <span className={s.category}>{r.category}</span>
        <span className={s.recognition}>
          {r.winner ? (
            <>
              <Trophy /> Winner
            </>
          ) : (
            "Highly commended"
          )}
        </span>
        <span className={s.score}>
          {r.score === null ? (
            <span
              className={s.status}
              data-label={r.status ? "Score" : "Edition"}
            >
              {r.status ??
                (r.edition === "confirmed"
                  ? "Confirmed"
                  : r.edition === "candidate"
                    ? "Unverified"
                    : "Not located")}
            </span>
          ) : (
            <>
              <b>
                {Number(r.score.toFixed(2))}
                <small> / 100</small>
              </b>
              <meter
                min="0"
                max="100"
                value={r.score}
                aria-label="Social Impact Excellence score"
              />
            </>
          )}
        </span>
        <span className={s.toggle} aria-hidden="true" />
      </summary>
      <div className={s.detail}>
        <div>
          <h3>{r.title}</h3>
          <p>
            {r.edition === "confirmed"
              ? "Confirmed award submission."
              : r.edition === "candidate"
                ? "We haven’t verified whether this edition was submitted for the award."
                : "We’re still looking for the report submitted for this award."}
          </p>
        </div>
        <div className={s.sources}>
          {url && (
            <a href={url} target="_blank" rel="noreferrer">
              Open report{r.pdf ? " (PDF)" : ""} <Arrow diagonal />
            </a>
          )}
          <a href={r.source} target="_blank" rel="noreferrer">
            Organisation source <Arrow diagonal />
          </a>
          {r.evidence && (
            <a href={r.evidence} target="_blank" rel="noreferrer">
              Award evidence <Arrow diagonal />
            </a>
          )}
        </div>
      </div>
    </details>
  );
}

export function Explorer({ reports }: { reports: Report[] }) {
  const [year, setYear] = useState("All years");
  const [category, setCategory] = useState("");
  const [query, setQuery] = useState("");
  const [published, setPublished] = useState(false);
  const hasStatuses = reports.some((r) => r.status !== null);
  const visible = reports.filter(
    (r) =>
      (year === "All years" || String(r.year) === year) &&
      (!category || r.category === category) &&
      (!published || r.score !== null) &&
      r.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  function reset() {
    setYear("All years");
    setCategory("");
    setQuery("");
    setPublished(false);
  }
  return (
    <>
      <div className={s.filters}>
        <div className={s.years} role="group" aria-label="Award year">
          {["All years", "2026", "2025"].map((y) => (
            <button
              type="button"
              key={y}
              aria-pressed={year === y}
              onClick={() => setYear(y)}
            >
              {y}
            </button>
          ))}
        </div>
        <select
          aria-label="Organisation type"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="">All organisations</option>
          <option value="Charity">Charities</option>
          <option value="Social enterprise">Social enterprises</option>
        </select>
        <label className={s.search}>
          <svg
            aria-hidden="true"
            width="20"
            height="20"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="2"
            fill="none"
          >
            <circle cx="10" cy="10" r="7" />
            <path d="m15 15 6 6" />
          </svg>
          <input
            type="search"
            aria-label="Search organisations"
            placeholder="Search organisations"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      </div>
      <div className={s.count}>
        <span role="status">
          {visible.length} of {reports.length} organisations
        </span>
        {reports.some((r) => r.score !== null) && (
          <label>
            <input
              type="checkbox"
              checked={published}
              onChange={(e) => setPublished(e.target.checked)}
            />{" "}
            Published scores only
          </label>
        )}
        {(year !== "All years" || category || query || published) && (
          <button type="button" onClick={reset}>
            Clear filters
          </button>
        )}
      </div>
      {visible.length ? (
        <div className={s.list}>
          <div className={s.columns}>
            <span>Organisation</span>
            <span>Year</span>
            <span>Type</span>
            <span>PwC award</span>
            <span>
              {hasStatuses ? "Social Impact Excellence" : "Report edition"}
            </span>
          </div>
          <p className={s.mobile}>
            {hasStatuses ? "Social Impact Excellence scores" : "Public reports"}
          </p>
          {visible.map((report) => (
            <ReportRow key={report.key} report={report} />
          ))}
        </div>
      ) : (
        <p className={s.empty}>
          No matching organisations. Try another name or clear the filters.
        </p>
      )}
    </>
  );
}
