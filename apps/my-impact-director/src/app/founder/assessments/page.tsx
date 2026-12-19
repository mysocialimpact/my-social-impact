import Link from "next/link";
import {
  assessmentLibraryPath as path,
  libraryScopes,
  libraryStatuses,
  libraryTypes,
  librarySort,
  listLibrary,
} from "@/lib/founder-assessment-library";
import { requireFounderPage } from "@/lib/founder-page";
import {
  LibraryDates,
  LibraryMeasures,
  LibraryScores,
  LibraryStatus,
} from "@/components/assessment-library-display";
import "./library.css";
import { LabRegister } from "@/components/assessment-lab-register";
import { labExperiments } from "@/lib/assessment-lab-data";
import "../assessment-lab/lab.css";

export const metadata = { title: "Assessment Library · Founder Dashboard" };
const perspectives = {
  excellence: "Social Impact Excellence",
  claims: "Social Impact Claims Code",
  report: "The Impact Design Review",
};
const field = (
  name: string,
  label: string,
  items: Record<string, string>,
  value: string,
) => (
  <label>
    {label}
    <select name={name} defaultValue={value}>
      <option value="">Any</option>
      {Object.entries(items).map(([v, l]) => (
        <option key={v} value={v}>
          {l}
        </option>
      ))}
    </select>
  </label>
);
export default async function AssessmentLibrary({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireFounderPage(path),
    { rows, filters: f } = await listLibrary(user.id, await searchParams);
  const total = rows[0]?.total ?? 0;
  const experiments = f.scope === "experiment" ? await labExperiments() : null;
  function url(params: Partial<typeof f>) {
    return `${path}?${new URLSearchParams(
      Object.fromEntries(
        Object.entries({ ...f, ...params })
          .filter(([, v]) => v !== "")
          .map(([k, v]) => [k, String(v)]),
      ),
    )}`;
  }
  return (
    <main className="founder-library">
      <header className="founder-library-hero">
        <div>
          <Link href="/founder">← Founder Dashboard</Link>
          <h1>
            Assessment <em>Library.</em>
          </h1>
        </div>
        <Link href="/founder/assessment-lab">Intelligence Experiments →</Link>
      </header>
      <nav className="founder-library-scopes" aria-label="Assessment ownership">
        {Object.entries(libraryScopes).map(([k, label]) => (
          <Link
            key={k}
            href={url({ scope: k as typeof f.scope, page: 1 })}
            aria-current={k === f.scope ? "page" : undefined}
          >
            {label}
          </Link>
        ))}
      </nav>
      <form action={path} className="founder-library-filters">
        <input type="hidden" name="scope" value={f.scope} />
        <div className="founder-library-search-row">
          <label className="founder-library-search">
            Search assessments
            <input
              type="search"
              name="q"
              defaultValue={f.q}
              placeholder="Report, organisation or verified account"
              maxLength={150}
            />
          </label>
          <label>
            Sort by
            <select name="sort" defaultValue={f.sort}>
              {Object.entries(librarySort).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </label>
          <button className="button primary">Search</button>
        </div>
        <details
          open={Boolean(
            f.methodology ||
            f.type ||
            f.status ||
            f.model ||
            f.from ||
            f.to ||
            f.version ||
            f.intelligence,
          )}
        >
          <summary>Filter assessments</summary>
          <div className="founder-library-filter-fields">
            {field("methodology", "Methodology", perspectives, f.methodology)}
            <label>
              Methodology version{" "}
              <input
                name="version"
                maxLength={24}
                defaultValue={f.version}
                placeholder="For example, 2.2.0"
              />
            </label>
            <label>
              Intelligence configuration{" "}
              <input
                name="intelligence"
                maxLength={64}
                defaultValue={f.intelligence}
                placeholder="Protocol or configuration ID"
              />
            </label>
            {field("type", "Assessment type", libraryTypes, f.type)}
            {field("status", "Status", libraryStatuses, f.status)}
            <label>
              AI model
              <input
                name="model"
                defaultValue={f.model}
                placeholder="For example, Sol"
                maxLength={80}
              />
            </label>
            <label>
              From
              <input name="from" type="date" defaultValue={f.from} />
            </label>
            <label>
              To
              <input name="to" type="date" defaultValue={f.to} />
            </label>
            <button className="button secondary">Apply filters</button>
          </div>
        </details>
      </form>
      <p className="founder-library-count">
        {total.toLocaleString("en-GB")} matching report{" "}
        {total === 1 ? "entry" : "entries"}
      </p>
      <section className="founder-library-list" aria-label="Assessment results">
        {!rows.length && (
          <p>No assessments on this page. Try a different search or filter.</p>
        )}
        {rows.map((row) => (
          <Link
            className="founder-library-row"
            key={row.group_id + row.tier + row.scope}
            href={path + "/" + row.review + "?run=" + row.group_id}
          >
            <span className="founder-library-identity">
              <small>{row.organisation || "Organisation unavailable"}</small>
              <strong>{row.title}</strong>
              <span>
                {libraryTypes[row.tier]} · {libraryScopes[row.scope]}
              </span>
              <LibraryDates
                uploaded={row.uploaded}
                assessed={row.assessed}
                period={row.reporting_period}
              />
            </span>
            <LibraryScores scores={row.scores} />
            <span className="founder-library-row-aside">
              <LibraryStatus status={row.status} />
              <small>{row.initiated || "Initiator unavailable"}</small>
              <LibraryMeasures {...row} />
            </span>
          </Link>
        ))}
      </section>
      {experiments && (
        <section className="founder-library-history lab">
          <h2>Benchmarking and calibration records</h2>
          <LabRegister experiments={experiments} initialSearch={f.q} />
        </section>
      )}
      {(f.page > 1 || f.page * 24 < total) && (
        <nav
          className="founder-library-pagination"
          aria-label="Assessment pages"
        >
          {f.page > 1 && (
            <Link href={url({ page: f.page - 1 })}>← Previous</Link>
          )}
          <span>Page {f.page}</span>
          {f.page * 24 < total && (
            <Link href={url({ page: f.page + 1 })}>Next →</Link>
          )}
        </nav>
      )}
    </main>
  );
}
