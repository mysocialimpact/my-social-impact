import Link from "next/link";
import { notFound } from "next/navigation";
import { LabSection, LabShell } from "@/components/assessment-lab-shared";
import { requireFounderPage } from "@/lib/founder-page";
import { methodologyRecords } from "@/lib/founder-methodology-library";
import {
  activeMethodology,
  methodologyHref,
  methodologyPath,
} from "@/lib/methodology-definitions";

export default async function MethodologyVersion({
  params,
}: {
  params: Promise<{ framework: string; version: string }>;
}) {
  const { framework, version } = await params;
  await requireFounderPage(methodologyPath);
  if (!/^(report|claims|excellence)$/.test(framework)) notFound();
  const rows = await methodologyRecords(framework);
  const record = rows.find((row) => row.version === version);
  if (!record) notFound();
  const d = record.definition;
  const prior = rows.find((row) => row.version === d.record.previous);
  const active = activeMethodology(record.framework) === version;
  return (
    <LabShell subpage>
      <header className="lab-subhero">
        <Link href={methodologyPath}>← Methodology Library</Link>
        <h1>{d.title}</h1>
        <p>
          {framework}/{version} ·{" "}
          {active ? "Active in production" : "Historical"} · {d.count} criteria
        </p>
        <p>{d.purpose}</p>
        <Link
          href={`/founder/assessments?methodology=${framework}&version=${version}`}
        >
          Open assessment records for this version →
        </Link>
      </header>
      <LabSection id="release" title="Publication and changes">
        <p>
          {d.approval}. Publication {d.publication ?? "date unverified"}.
          Activation{" "}
          {record.activated
            ? new Date(record.activated).toISOString().slice(0, 10)
            : "date unverified"}
          .
        </p>
        <p>
          {d.record.source}{" "}
          {record.first_completed &&
            `Earliest saved completion ${new Date(record.first_completed).toISOString().slice(0, 10)}.`}
        </p>
        <p>
          {d.record.change} {d.record.reason}
        </p>
        {prior && (
          <div>
            <p>
              <Link href={methodologyHref(record.framework, prior.version)}>
                Compare with previous version {prior.version} →
              </Link>
            </p>
            <ul>
              {d.categories.map((category) => (
                <li key={category.name}>
                  {category.name} ·{" "}
                  {prior.definition.categories.find(
                    (p) => p.name === category.name,
                  )?.weight ?? "New category"}{" "}
                  → {category.weight}%
                </li>
              ))}
            </ul>
          </div>
        )}
      </LabSection>
      <LabSection id="scoring" title="Calculation, evidence and limitations">
        <p>{d.scoring}</p>
        <p>{d.missing}</p>
        <p>{d.instructions}</p>
        <p>{d.limits}</p>
        <ol start={0}>
          {d.anchors.map((anchor) => (
            <li key={anchor}>{anchor}</li>
          ))}
        </ol>
      </LabSection>
      {d.categories.map((category, i) => (
        <LabSection
          key={category.name}
          id={`category-${i + 1}`}
          title={category.name + " · " + category.weight + "%"}
        >
          {category.criteria.map((row) => (
            <details key={row.id}>
              <summary>
                {row.id} · {row.question}
              </summary>
              <p>{row.evidence}</p>
              <ol start={0}>
                {row.anchors.map((anchor) => (
                  <li key={anchor}>{anchor.replace(/^\d = /, "")}</li>
                ))}
              </ol>
            </details>
          ))}
        </LabSection>
      ))}
    </LabShell>
  );
}
