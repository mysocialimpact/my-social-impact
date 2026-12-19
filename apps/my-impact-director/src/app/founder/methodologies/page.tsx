import Image from "next/image";
import Link from "next/link";
import { LabSection, LabShell } from "@/components/assessment-lab-shared";
import { requireFounderPage } from "@/lib/founder-page";
import { methodologyRecords } from "@/lib/founder-methodology-library";
import {
  methodologyHref,
  methodologyPath,
  activeMethodology,
} from "@/lib/methodology-definitions";
import { REVIEW_ORDER, frameworkLogos } from "@/lib/rubric";

export default async function MethodologyLibrary() {
  await requireFounderPage(methodologyPath);
  const records = await methodologyRecords();
  return (
    <LabShell subpage>
      <header className="lab-subhero">
        <Link href="/founder">Founder Dashboard</Link>
        <h1>
          Methodology <em>Library.</em>
        </h1>
        <p>
          Inspect the operational criteria, scoring rules and version history.
          Each assessment has its own intelligence record.
        </p>
        <nav className="lab-nav" aria-label="Related records">
          <Link href="/founder/assessments">
            Assessment Library and Human QA
          </Link>
          <Link href="/founder/assessment-lab">Intelligence Experiments</Link>
          <Link href="/founder/assessment-lab/design-comparison">
            Design Review Comparison
          </Link>
          <Link href={methodologyPath + "/benchmarking"}>
            Benchmark cohorts
          </Link>
        </nav>
      </header>
      {REVIEW_ORDER.map((framework) => {
        const versions = records.filter((row) => row.framework === framework);
        const active = versions.find(
          (row) => row.version === activeMethodology(framework),
        );
        if (!active) return null;
        const d = active.definition;
        return (
          <LabSection id={framework} key={framework} title={d.title}>
            <Image
              src={frameworkLogos[framework]}
              alt=""
              width={92}
              height={92}
              style={{ objectFit: "contain" }}
            />
            <p>{d.purpose}</p>
            <p>
              <Link href={methodologyHref(framework, active.version)}>
                <strong>Inspect active version {active.version} →</strong>
              </Link>
            </p>
            <p>
              {d.count} criteria across {d.categories.length} categories.{" "}
              {d.categories
                .map((category) => `${category.name} ${category.weight}%`)
                .join(" · ")}
            </p>
            <p>{d.scoring}</p>
            <div
              className="lab-scroll"
              tabIndex={0}
              aria-label={d.title + " version history"}
            >
              <table className="lab-table">
                <thead>
                  <tr>
                    <th scope="col">Version</th>
                    <th scope="col">Status</th>
                    <th scope="col">Publication</th>
                    <th scope="col">Activation</th>
                    <th scope="col">Completed</th>
                  </tr>
                </thead>
                <tbody>
                  {versions.map((row) => (
                    <tr key={row.version}>
                      <th scope="row">
                        <Link href={methodologyHref(framework, row.version)}>
                          {row.version}
                        </Link>
                      </th>
                      <td>
                        {row.version === active.version
                          ? "Active in production"
                          : "Historical"}
                      </td>
                      <td>{row.definition.publication ?? "Date unverified"}</td>
                      <td>
                        {row.activated
                          ? new Date(row.activated).toISOString().slice(0, 10)
                          : "Date unverified"}
                      </td>
                      <td>{row.completed}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </LabSection>
        );
      })}
    </LabShell>
  );
}
