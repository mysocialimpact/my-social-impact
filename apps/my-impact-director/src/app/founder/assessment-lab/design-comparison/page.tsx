import Link from "next/link";
import { LabShell, LabSection } from "@/components/assessment-lab-shared";
import { requireFounderPage } from "@/lib/founder-page";
import {
  reportPillars,
  ARCHIVED_DESIGN_VERSION,
  REPORT_VERSION,
  reportWeightsFor,
} from "@/lib/report-methodology";
import { reportPillars as legacyPillars } from "@/lib/report-methodology-2-0-0";
import {
  liveFounderDesignComparison,
  recalculatedDesignWeightings,
  savedDesignComparison,
  weightings,
  type weightedDesignRun,
} from "@/lib/design-review-comparison";
import "./comparison.css";

export const metadata = {
  title: "Design Review comparison · Founder Dashboard",
};
const path = "/founder/assessment-lab/design-comparison";
const fmt = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 4 });
const score = (n: number | null | undefined) =>
  n == null ? "—" : fmt.format(n);
const exact = (n: number | null | undefined) =>
  n == null ? "—" : n.toFixed(2);
const delta = (n: number | null | undefined) =>
  n == null ? "—" : (n > 0 ? "+" : "") + score(n);
type Category = NonNullable<
  ReturnType<typeof weightedDesignRun>
>["categories"][number];

function Rating({
  label,
  result,
  maximum,
  note,
}: {
  label: string;
  result: Category | undefined;
  maximum: number;
  note: string;
}) {
  return (
    <div className="design-rating">
      <small>{label}</small>
      {result ? (
        <p className="design-points">
          <strong>
            {score(result.normalised)}
            <span>/100</span>
          </strong>
          <span>
            {score(result.points)} / {maximum} pts
          </span>
        </p>
      ) : (
        <p>Saved score unavailable</p>
      )}
      {result && result.coverage < 5 && (
        <small>{result.coverage} of 5 criteria scored</small>
      )}
      <p>{note}</p>
    </div>
  );
}
export default async function DesignComparison() {
  const actor = await requireFounderPage(path);
  const [{ cases, legacy }, live] = await Promise.all([
    savedDesignComparison(),
    liveFounderDesignComparison(actor.id),
  ]);
  const [profit, box, capital] = cases;
  const differences = (other: typeof profit) =>
    reportPillars.map((_, i) => {
      const a = capital.last?.categories[i].points,
        b = other.last?.categories[i].points;
      return a == null || b == null ? null : a - b;
    });
  const gap = (other: typeof profit) => {
    const p = capital.last?.total,
      q = other.last?.total;
    return p == null || q == null ? null : p - q;
  };
  return (
    <LabShell subpage>
      <header className="lab-hero design-hero">
        <div>
          <p className="lab-eyebrow">Founder Dashboard · Saved assessments</p>
          <h1>
            Design Review <em>comparison.</em>
          </h1>
          <p>
            Saved results under the v{ARCHIVED_DESIGN_VERSION} weights and a
            separate recalculation under v{REPORT_VERSION}.
          </p>
          <Link href="/founder/methodologies/report/2.2.0">
            Inspect the operational methodology →
          </Link>
        </div>
        <div className="design-summary" aria-label="Assessment totals">
          {cases.map((c) => (
            <div key={c.name}>
              <h2>{c.name}</h2>
              <p>
                <span>{exact(c.first?.total)}</span> →{" "}
                <strong>{exact(c.last?.total)}</strong>
              </p>
              <small>
                {c.originalLabel} → {c.revisedLabel}
              </small>
              {c.name === "Profit Impact" && (
                <small>Original diagnostic withheld</small>
              )}
              <Link href={c.href}>Open saved record →</Link>
            </div>
          ))}
        </div>
      </header>
      {live && (
        <LabSection
          id="live-4g-capital"
          title="4G Capital · Live Founder Design Review"
        >
          <p>
            Same saved PDF. One independently scored Design Review under
            methodology {live.version}
            {live.protocol && ` · ${live.protocol}`}. Recorded AI cost{" "}
            {live.cost ? `US$${Number(live.cost).toFixed(6)}` : "pending"}
            {live.unmetered ? ` · ${live.unmetered} metering gaps` : ""}.
            {live.budget &&
              ` Approved AI limit US$${Number(live.budget).toFixed(2)}.`}{" "}
            Payment £0. Founding 50 places used 0.
            {live.complete &&
              ` Visual examination covered ${live.pages} pages and ${live.criteria ?? 0}/25 criteria were scored.`}
            {live.audit === "consistent" &&
              " The corrective audit marked the result consistent."}
          </p>
          <p>
            <Link href="/founder/assessment-lab/documents/e2587af8-d075-4dbf-8a3a-2d0293164cf2#journal">
              Read the calibration regression investigation →
            </Link>
          </p>
          <p>
            <Link
              href={`/founder/assessments/${live.review}?run=${live.id}&compare=db837672-f612-425a-abc8-e38c1a4a8afd`}
            >
              Open the live run, evidence and cost →
            </Link>
          </p>
          {live.complete && live.weighted ? (
            <div
              className="lab-scroll"
              tabIndex={0}
              aria-label="4G Capital before and after"
            >
              <table className="lab-table design-deltas">
                <thead>
                  <tr>
                    <th>Category</th>
                    <th>Original v2.1.0</th>
                    <th>Original reweighted to v2.2.0</th>
                    <th>Calibration reweighted to v2.2.0</th>
                    <th>Live v{live.version}</th>
                    <th>Live change vs calibration</th>
                  </tr>
                </thead>
                <tbody>
                  {reportPillars.map((name, i) => {
                    const old = capital.first?.categories[i];
                    const oldWeighted = capital.recalculated[0]?.categories[i];
                    const now = live.weighted?.categories[i];
                    const calibrated = capital.recalculated[1]?.categories[i];
                    return (
                      <tr key={name}>
                        <th scope="row">{name}</th>
                        <td>
                          {score(old?.normalised)}/100 · {score(old?.points)}{" "}
                          pts
                        </td>
                        <td>{score(oldWeighted?.points)} pts</td>
                        <td>
                          {score(calibrated?.normalised)}/100 ·{" "}
                          {score(calibrated?.points)} pts
                        </td>
                        <td>
                          {score(now?.normalised)}/100 · {score(now?.points)}{" "}
                          pts
                        </td>
                        <td>
                          {delta(
                            now?.points == null || calibrated?.points == null
                              ? null
                              : now.points - calibrated.points,
                          )}{" "}
                          pts
                        </td>
                      </tr>
                    );
                  })}
                  <tr>
                    <th scope="row">Overall / 100</th>
                    <td>{exact(capital.first?.total)}</td>
                    <td>{exact(capital.recalculated[0]?.total)}</td>
                    <td>{exact(capital.recalculated[1]?.total)}</td>
                    <td>
                      {live.published == null
                        ? "Withheld by final checks"
                        : exact(live.published)}
                    </td>
                    <td>
                      {delta(
                        live.published == null ||
                          live.weighted?.total == null ||
                          capital.recalculated[1]?.total == null
                          ? null
                          : live.weighted.total - capital.recalculated[1].total,
                      )}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          ) : (
            <p>
              {live.complete
                ? "The live run retained no comparable criterion scores."
                : live.stopped === "ASSESSMENT_COST_LIMIT"
                  ? `The run stopped at its AI spending limit after inspecting ${live.pages} pages.`
                  : live.stopped
                    ? `Processing stopped during a validation check (${live.stopped}). ${live.pages} pages were inspected.`
                    : `The production worker has recorded ${live.pages} inspected pages so far.`}
            </p>
          )}
        </LabSection>
      )}
      <LabSection
        id="recalculated"
        title={`Recalculated under methodology ${REPORT_VERSION}`}
      >
        <p>
          These comparisons use the existing criterion judgements with the new
          weights. The recalculated scores are shown separately from the live
          Founder assessment. The original customer results are preserved.
          Profit Impact’s v2.0.0 cannot be recalculated because it assessed
          different criteria.
        </p>
        <div
          className="lab-scroll"
          tabIndex={0}
          aria-label="Recalculated weighted scores"
        >
          <table className="lab-table design-deltas">
            <thead>
              <tr>
                <th scope="col">Category</th>
                {cases.map((c) => (
                  <th key={c.name} scope="col">
                    {c.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {reportPillars.map((name, i) => (
                <tr key={name}>
                  <th scope="row">
                    {name} · {recalculatedDesignWeightings[i]}%
                  </th>
                  {cases.map((c) => (
                    <td key={c.name}>
                      {score(c.recalculated[0]?.categories[i]?.points)} →{" "}
                      {score(c.recalculated[1]?.categories[i]?.points)}
                    </td>
                  ))}
                </tr>
              ))}
              <tr>
                <th scope="row">Total / 100</th>
                {cases.map((c) => (
                  <td key={c.name}>
                    <strong>
                      {exact(c.recalculated[0]?.total)} →{" "}
                      {exact(c.recalculated[1]?.total)}
                    </strong>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </LabSection>
      <LabSection id="categories" title="Category scores and weighted points">
        <p>
          A category score is the average of the assessable criteria on a 0–100
          scale. Its weighted points equal that share of the category weight.
          Totals use unrounded values. BoxWise’s original had one unscored copy
          criterion. Its revised review has one unscored storytelling criterion
          and one unscored data criterion.
        </p>
        <div className="design-matrix">
          {reportPillars.map((pillar, i) => (
            <section
              key={pillar}
              className="design-category"
              aria-label={pillar}
            >
              <h3>
                {pillar}
                <small>{weightings[i]}%</small>
              </h3>
              {cases.map((c) => (
                <article key={c.name}>
                  <h4>{c.name}</h4>
                  <Rating
                    label="Original"
                    result={c.first?.categories[i]}
                    maximum={weightings[i]}
                    note={c.notes[i][0]}
                  />
                  <Rating
                    label="Revised"
                    result={c.last?.categories[i]}
                    maximum={weightings[i]}
                    note={c.notes[i][1]}
                  />
                </article>
              ))}
            </section>
          ))}
        </div>
      </LabSection>
      <LabSection id="score-gap" title="Why 4G Capital scores higher">
        <p>
          4G Capital places the sample, key findings, suggested actions and
          benchmark snapshot together on pp3–6. Readers can orient themselves
          and locate the main evidence sooner. Hierarchy has the largest
          weighting, 30%, and produces the largest revised lead against both
          reports.
        </p>
        <div
          className="lab-scroll"
          tabIndex={0}
          aria-label="Revised weighted score differences"
        >
          <table className="lab-table design-deltas">
            <thead>
              <tr>
                <th>4G Capital’s lead</th>
                {reportPillars.map((p) => (
                  <th key={p} scope="col">
                    {p}
                  </th>
                ))}
                <th scope="col">Total</th>
              </tr>
            </thead>
            <tbody>
              {[profit, box].map((other) => (
                <tr key={other.name}>
                  <th scope="row">vs {other.name}</th>
                  {differences(other).map((n, i) => (
                    <td key={reportPillars[i]}>{delta(n)}</td>
                  ))}
                  <td>{delta(gap(other))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          Against BoxWise, under v2.1.0, hierarchy accounts for 4.5 of the 5.375
          points. BoxWise is ahead by 1.25 Visual Design points and the two
          reports tie on Data Presentation. Against Profit Impact, hierarchy
          contributes 6 of the 11.5 points, followed by Data Presentation at 2
          points. These are communication judgements based on layout, evidence
          access and reader effort.
        </p>
      </LabSection>
      <LabSection
        id="visual-design"
        title="Is 4G Capital’s Visual Design score defensible?"
      >
        <p>
          <strong>
            The revised 55/100, contributing 13.75 of 25 points, is defensible
            as competent execution. The original 70/100 was generous.
          </strong>{" "}
          The grid and composition earn a 3/4. Pages 3, 8, 17 and 24 use
          alignment and spacing to organise genuinely different material.
        </p>
        <p>
          The other four revised Visual Design criteria earn 2/4. Long justified
          lines and a narrow sidebar impede reading on pp5 and 16. Pages 13–16
          repeat the same visual emphasis, while pp28 and 31 leave the
          relationship between portraits and testimony unclear. The duplicated
          KUZA label on p22 and the template placeholder on p34 weaken the
          finish. BoxWise’s more purposeful changes of pace support its higher
          revised design score of 60/100.
        </p>
        <p>
          The conclusion is an editorial judgement based on the saved reviews
          and direct page checks.
        </p>
      </LabSection>
      <LabSection id="legacy" title="Profit Impact’s earlier rubric">
        <p>
          The earlier 62.25/100, from v2.0.0, used different categories and
          weights. Its original results are shown here in their saved
          categories. The like-for-like column above begins with the v2.0.1
          diagnostic of 66.75, which retained the v2.1.0 weights but was
          withheld after an editorial consistency check.
        </p>
        <dl className="design-legacy">
          {legacyPillars.map((name, i) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>
                {score(legacy?.categories[i]?.normalised)}/100 ·{" "}
                {score(legacy?.categories[i]?.points)} /{" "}
                {reportWeightsFor("2.0.0")[i]} pts
              </dd>
            </div>
          ))}
        </dl>
      </LabSection>
    </LabShell>
  );
}
