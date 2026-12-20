"use client";
import { useEffect, useState } from "react";
import { Arrow } from "@/components/icons";
import type { CohortEntry, BenchmarkScore } from "@/lib/pwc-impact-cohort";
import { Brand, Score } from "./score";
import { Trophy } from "./trophy";
import s from "./style.module.css";

type Report = CohortEntry & {
  score: number | null;
  status: string;
  principles: BenchmarkScore["principles"];
};

function ReportRow({ report: r }: { report: Report }) {
  const url = r.pdf ?? r.reportLink;
  return (
    <details id={r.key} className={s.report} data-scored={r.score !== null}>
      <summary>
        <span className={s.identity}>
          {r.score !== null ? (
            <Brand id={r.key} name={r.name} />
          ) : (
            <strong>{r.name}</strong>
          )}
          {r.key === "breadwinners" && r.score !== null && (
            <strong>Breadwinners</strong>
          )}
          <span>
            {r.category} ·{" "}
            {r.winner ? (
              <>
                <Trophy /> Winner
              </>
            ) : (
              "Highly commended"
            )}
          </span>
          {r.edition === "web" && (
            <span>
              Webpage score ·{" "}
              {r.key === "nimbus" ? "Bristol Old Vic case study" : "Our Impact"}
            </span>
          )}
        </span>
        {r.score === null ? (
          <span className={s.status}>{r.status}</span>
        ) : (
          <Score value={r.score} />
        )}
        <span className={s.toggle} aria-hidden="true" />
      </summary>
      <div className={s.detail}>
        <h3>{r.name}</h3>
        <p>{r.title}</p>
        {r.score !== null ? (
          <div className={s.breakdown}>
            <strong>
              Social Impact Excellence · {Number(r.score.toFixed(2))} / 100
            </strong>
            {r.principles.map((p) => (
              <div key={p.name}>
                <span>{p.name}</span>
                <meter
                  aria-label={p.name}
                  value={p.score ?? undefined}
                  max={p.maximum}
                />
                <b>
                  {p.score} / {p.maximum}
                </b>
              </div>
            ))}
          </div>
        ) : (
          <p className={s.reason}>
            {r.status === "Provisional"
              ? "Too few checks had verified evidence for a final score."
              : r.edition === "unlocated"
                ? "We’re still looking for the report submitted for this award."
                : r.status === "Unavailable"
                  ? "The scoring service is temporarily unavailable."
                  : "A final assessment is not yet available for this report."}
          </p>
        )}
        {r.edition !== "unlocated" && (
          <p>
            {r.edition === "confirmed"
              ? "Confirmed award submission."
              : r.edition === "web"
                ? "This score covers the linked online impact reporting. The award submission could not be verified."
                : "We haven’t verified whether this edition was submitted for the award."}
          </p>
        )}
        <div className={s.sources}>
          {url && (
            <a href={url} target="_blank" rel="noreferrer">
              {r.edition === "web" ? "Open web evidence" : "Open report"}
              {r.pdf ? " (PDF)" : ""} <Arrow diagonal />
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

export function Explorer({
  reports,
  assessed,
  available,
  awards,
}: {
  reports: Report[];
  assessed: number;
  available: boolean;
  awards: Record<CohortEntry["year"], string>;
}) {
  const [year, setYear] = useState("All years");
  const [category, setCategory] = useState("");
  const [query, setQuery] = useState("");
  const [published, setPublished] = useState(false);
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
  // Direct links from the homepage should reveal the selected breakdown.
  useEffect(() => {
    function reveal() {
      const el = document.getElementById(location.hash.slice(1));
      if (el instanceof HTMLDetailsElement && el.closest("#results")) {
        el.open = true;
        el.scrollIntoView({ block: "nearest", behavior: "instant" });
      }
    }
    reveal();
    window.addEventListener("hashchange", reveal);
    return () => window.removeEventListener("hashchange", reveal);
  }, []);
  return (
    <>
      <div className={s.toolbar}>
        <div role="status">
          {available ? (
            <strong>
              {assessed} of {reports.length} scores published
            </strong>
          ) : (
            "Scores temporarily unavailable"
          )}
          <span>
            {visible.length === reports.length
              ? "Select an organisation for details."
              : `Showing ${visible.length} of ${reports.length} organisations`}
          </span>
        </div>
        <details className={s.filter}>
          <summary>Filter reports</summary>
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
            <input
              type="search"
              aria-label="Search organisations"
              placeholder="Search organisations"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {assessed > 0 && (
              <label>
                <input
                  type="checkbox"
                  checked={published}
                  onChange={(e) => setPublished(e.target.checked)}
                />{" "}
                Published scores only
              </label>
            )}
          </div>
        </details>
        {(year !== "All years" || category || query || published) && (
          <button type="button" onClick={reset}>
            Clear filters
          </button>
        )}
      </div>
      <div className={s.cohorts}>
        {([2026, 2025] as const).map((y) => {
          const entries = visible
            .filter((r) => r.year === y)
            .sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
          if (!entries.length) return null;
          return (
            <section key={y}>
              <header>
                <h2>{y === 2026 ? "November 2026" : "2025"}</h2>
                <a href={awards[y]} target="_blank" rel="noreferrer">
                  Award results <Arrow diagonal />
                </a>
              </header>
              {entries.map((report) => (
                <ReportRow key={report.key} report={report} />
              ))}
            </section>
          );
        })}
      </div>
      {!visible.length && (
        <p>No matching organisations. Try another name or clear the filters.</p>
      )}
    </>
  );
}
