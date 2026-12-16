import Link from "next/link";
import { notFound } from "next/navigation";
import { requireFounderPage } from "@/lib/founder-page";
import {
  configurationHistory,
  productionMetrics,
  productName,
  products,
  readLiveConfiguration,
  savedConfiguration,
  type Product,
} from "@/lib/assessment-lab-production";
import {
  labDocuments,
  labExperiments,
  labJournal,
} from "@/lib/assessment-lab-data";
import { labPath } from "@/lib/assessment-lab-types";
import { kampala } from "@/lib/assessment-lab-format";
import {
  LabShell,
  LabSection,
  JournalEntries,
} from "@/components/assessment-lab-shared";
import {
  ConfigurationDelta,
  ProductConfiguration,
} from "@/components/assessment-lab-production";
import { JournalForm } from "@/components/assessment-lab-forms";

export default async function AssessmentConfiguration({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ product?: string; compare?: string }>;
}) {
  const { id } = await params;
  await requireFounderPage(
    `${labPath}/configuration/${encodeURIComponent(id)}`,
  );
  if (id !== "current" && !/^[a-f0-9]{24}$/.test(id)) notFound();
  const selection = await searchParams;
  const product = products.includes(selection.product as Product)
    ? (selection.product as Product)
    : "free";
  const [config, metrics, docs, experiments, journal] = await Promise.all([
    id === "current" ? readLiveConfiguration(true) : savedConfiguration(id),
    id === "current" ? productionMetrics() : [],
    labDocuments(),
    labExperiments(),
    labJournal(),
  ]);
  if (!config) {
    if (id !== "current") notFound();
    return (
      <LabShell subpage>
        <h1>Current Production Configuration</h1>
        <p>This deployment’s configuration manifest is unavailable.</p>
      </LabShell>
    );
  }
  const history = await configurationHistory(config.environment);
  const prior =
    typeof selection.compare === "string" &&
    /^[a-f0-9]{24}$/.test(selection.compare) &&
    selection.compare !== config.id
      ? await savedConfiguration(selection.compare)
      : null;
  return (
    <LabShell subpage>
      <header className="lab-subhero">
        <p className="lab-eyebrow">
          {id === "current"
            ? `Current · ${config.environment}`
            : `Historical · ${config.environment}`}
        </p>
        <h1>{productName[product]}</h1>
        <p>
          Configuration {config.codeHash} · verified{" "}
          {kampala(config.verifiedAt)}
        </p>
      </header>
      <nav className="lab-nav" aria-label="Assessment products">
        {products.map((p) => (
          <Link
            key={p}
            aria-current={p === product ? "page" : undefined}
            href={`${labPath}/configuration/${id}?product=${p}`}
          >
            {productName[p]}
          </Link>
        ))}
      </nav>
      <section className="lab-section" aria-label="Selected configuration">
        <ProductConfiguration
          configuration={config}
          product={product}
          metrics={metrics.find((m) => m.tier === product)}
        />
      </section>
      <LabSection
        id="configuration-comparison"
        title="Compare configuration versions"
      >
        <form method="get" className="lab-filters">
          <input type="hidden" name="product" value={product} />
          <label>
            Version to compare
            <select name="compare" defaultValue={prior?.id ?? ""} required>
              <option value="">Choose a recorded configuration</option>
              {history
                .filter((v) => v.id !== config.id)
                .map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.codeHash.slice(0, 10)} · {kampala(v.firstVerifiedAt)}
                  </option>
                ))}
            </select>
          </label>
          <button className="lab-button" disabled={history.length < 2}>
            Compare versions
          </button>
        </form>
        {prior && <ConfigurationDelta base={prior} next={config} />}
        <h3>Associated experiments</h3>
        <ul className="lab-list">
          {experiments
            .filter((x) => x.configurationId === config.id)
            .map((x) => (
              <li key={x.id}>
                <Link href={`${labPath}/experiments/${x.id}`}>{x.name}</Link>
              </li>
            ))}
        </ul>
        <h3>Decisions and observed impact</h3>
        <JournalEntries
          entries={journal.filter((x) => x.configurationId === config.id)}
        />
        <JournalForm
          documents={docs}
          experiments={experiments}
          configurationId={config.id}
        />
      </LabSection>
    </LabShell>
  );
}
