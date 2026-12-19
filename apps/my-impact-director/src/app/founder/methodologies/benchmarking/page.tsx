import Link from "next/link";
import { LabSection, LabShell } from "@/components/assessment-lab-shared";
import { requireFounderPage } from "@/lib/founder-page";
import { benchmarkCohorts } from "@/lib/founder-methodology-library";
import {
  methodologyHref,
  methodologyPath,
} from "@/lib/methodology-definitions";
import { frameworkNames } from "@/lib/rubric";

export default async function Benchmarking() {
  await requireFounderPage(methodologyPath + "/benchmarking");
  const cohorts = await benchmarkCohorts();
  return (
    <LabShell subpage>
      <header className="lab-subhero">
        <Link href={methodologyPath}>← Methodology Library</Link>
        <h1>
          Benchmark <em>cohorts.</em>
        </h1>
        <p>
          Original scored assessments are grouped by methodology, exact saved
          intelligence configuration and assessment tier. Only eligible
          consented customer reports qualify.
        </p>
      </header>
      <LabSection id="published" title="Original assessment scores">
        <p>
          Each distinct source document counts once per cohort. A mean is shown
          after five comparable reports with a verified intelligence
          configuration. Differences in cohort means are descriptive and may
          reflect which reports entered each cohort.
        </p>
        {cohorts.length ? (
          <div className="lab-scroll" tabIndex={0}>
            <table className="lab-table">
              <thead>
                <tr>
                  <th>Methodology</th>
                  <th>Intelligence</th>
                  <th>Tier</th>
                  <th>Reports</th>
                  <th>Mean / 100</th>
                </tr>
              </thead>
              <tbody>
                {cohorts.map((c, i) => (
                  <tr key={i}>
                    <td>
                      <Link href={methodologyHref(c.framework, c.version)}>
                        {frameworkNames[c.framework]} {c.version}
                      </Link>
                    </td>
                    <td>
                      {c.intelligence} · {c.model} · {c.effort}
                      {c.config_id && (
                        <p>
                          <Link
                            href={`/founder/assessments?methodology=${c.framework}&version=${c.version}&intelligence=${c.config_id}`}
                          >
                            Configuration {c.config_id.slice(0, 12)} →
                          </Link>
                        </p>
                      )}
                    </td>
                    <td>{c.tier}</td>
                    <td>{c.reports}</td>
                    <td>{c.average ?? "Insufficient comparable evidence"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p>No scored, consented cohorts recorded yet.</p>
        )}
      </LabSection>
      <LabSection id="comparison" title="Other evidence">
        <ul>
          <li>
            <Link href="/founder/assessment-lab/design-comparison">
              Recalculated Design Review scores
            </Link>{" "}
            use compatible historical anchors and a different weighting.
          </li>
          <li>
            <Link href="/founder/assessment-lab">Intelligence Experiments</Link>{" "}
            compare new intelligence on matched documents.
          </li>
          <li>
            <Link href="/founder/assessments">Human Quality Assurance</Link>{" "}
            records reviewer judgements with the underlying assessment.
          </li>
        </ul>
      </LabSection>
    </LabShell>
  );
}
