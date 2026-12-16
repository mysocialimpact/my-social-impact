import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireFounderPage } from "@/lib/founder-page";
import {
  availableNativeRuns,
  boxwiseDocument,
  labAssets,
  labDocument,
  labExperiments,
  labJournal,
} from "@/lib/assessment-lab-data";
import { labPath } from "@/lib/assessment-lab-types";
import {
  LabShell,
  LabSection,
  AssetList,
  JournalEntries,
} from "@/components/assessment-lab-shared";
import { LabRegister } from "@/components/assessment-lab-register";
import { LabCompare } from "@/components/assessment-lab-comparison";
import {
  AssetForm,
  ExperimentForms,
  JournalForm,
  NativeImport,
} from "@/components/assessment-lab-forms";

export default async function BenchmarkDocument({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await requireFounderPage(`${labPath}/documents/${encodeURIComponent(id)}`);
  if (!z.uuid().safeParse(id).success) notFound();
  const [doc, experiments, assets, journal, native] = await Promise.all([
    labDocument(id),
    labExperiments(id),
    labAssets(id),
    labJournal(id),
    id === boxwiseDocument ? availableNativeRuns() : [],
  ]);
  if (!doc) notFound();
  const references = experiments.filter(
    (x) => x.data.reference || x.kind === "human",
  );
  return (
    <LabShell subpage>
      <header className="lab-subhero">
        <p className="lab-eyebrow">Benchmark document · {doc.version}</p>
        <h1>{doc.title}</h1>
        <p>
          {doc.organisation}
          {doc.organisation && " · "}
          {doc.pages ? `${doc.pages} physical pages` : "Page count unknown"}
        </p>
        {doc.source && <p className="lab-prose">{doc.source}</p>}
        {doc.description && <p>{doc.description}</p>}
      </header>
      <LabSection id="files" title="Original and research files">
        <AssetList items={assets} />
        <AssetForm documentId={id} assets={assets} />
      </LabSection>
      <LabSection id="reference" title="Reference and human assessments">
        {references.length ? (
          <ul className="lab-list">
            {references.map((x) => (
              <li key={x.id}>
                <Link href={`${labPath}/experiments/${x.id}`}>{x.name}</Link>
                <span>
                  {x.kind === "human"
                    ? "Human assessment"
                    : "Benchmark reference"}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p>
            No reference or human report scores have been recorded for this
            version.
          </p>
        )}
      </LabSection>
      <LabSection id="experiments" title="Assessment experiments">
        <LabRegister experiments={experiments} />
        {native.map(({ id, tier }) => (
          <NativeImport key={id} id={id} tier={tier} />
        ))}
        <ExperimentForms documents={[doc]} documentId={id} />
      </LabSection>
      <LabSection id="compare" title="Compare this document’s results">
        <LabCompare experiments={experiments} />
      </LabSection>
      <LabSection id="journal" title="Research findings">
        <JournalEntries entries={journal} />
        <JournalForm
          documents={[doc]}
          experiments={experiments}
          documentId={id}
        />
      </LabSection>
    </LabShell>
  );
}
