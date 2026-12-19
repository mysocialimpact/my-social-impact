import Link from "next/link";
import { requireFounderPage } from "@/lib/founder-page";
import {
  labDocuments,
  labExperiments,
  labJournal,
  labScenarios,
} from "@/lib/assessment-lab-data";
import {
  configurationHistory,
  productionMetrics,
  readLiveConfiguration,
} from "@/lib/assessment-lab-production";
import { labPath } from "@/lib/assessment-lab-types";
import { kampala, usd } from "@/lib/assessment-lab-format";
import {
  LabShell,
  LabNav,
  LabSection,
  JournalEntries,
} from "@/components/assessment-lab-shared";
import { ProductionCards } from "@/components/assessment-lab-production";
import { LabRegister } from "@/components/assessment-lab-register";
import { LabCompare } from "@/components/assessment-lab-comparison";
import { LabCommercial } from "@/components/assessment-lab-commercial";
import {
  DocumentForm,
  ExperimentForms,
  JournalForm,
} from "@/components/assessment-lab-forms";

export default async function AssessmentLab() {
  const actor = await requireFounderPage(labPath);
  const [documents, experiments, journal, scenarios, config, metrics] =
    await Promise.all([
      labDocuments(),
      labExperiments(),
      labJournal(),
      labScenarios(actor.id),
      readLiveConfiguration(true),
      productionMetrics(),
    ]);
  const history = await configurationHistory(config?.environment);
  const reference = experiments.find((x) => x.data.reference);
  return (
    <LabShell>
      <header className="lab-hero">
        <div>
          <Link href="/founder/assessments">← Assessment Library</Link>
          <p className="lab-eyebrow">Founder research workspace</p>
          <h1>
            Intelligence <em>Experiments.</em>
          </h1>
          <p>
            Track how the assessment engine works, compare its intelligence
            against evidence and model the cost of delivering it.
          </p>
          <a href="#production" className="lab-button">
            Inspect the engine
          </a>
        </div>
        <aside className="lab-hero-panel">
          <div className="lab-indicator">
            <span />
            {config?.environment === "production"
              ? "Production observed"
              : config
                ? `${config.environment} configuration`
                : "Verification pending"}
          </div>
          {reference ? (
            <Link
              href={`${labPath}/experiments/${reference.id}`}
              className="lab-hero-reference"
            >
              <span>Reference benchmark</span>
              <strong>{reference.documentTitle}</strong>
              <small>
                {reference.data.scores?.scoredCriteria ?? "—"} criteria scored ·{" "}
                {reference.data.scores?.inspectedPages ?? "—"} pages
                inspected{" "}
              </small>
            </Link>
          ) : null}
          <dl>
            <div>
              <dt>Document versions</dt>
              <dd>{documents.length}</dd>
            </div>
            <div>
              <dt>Experiment records</dt>
              <dd>{experiments.length}</dd>
            </div>
          </dl>
        </aside>
      </header>
      <LabNav />
      <p>
        <Link href="/founder/methodologies">Methodology Library →</Link>
        {" · "}
        <Link href="/founder/assessment-lab/design-comparison">
          Compare Profit Impact, BoxWise and 4G Capital →
        </Link>
      </p>
      <LabSection
        id="production"
        kicker="Deployed engine"
        title="Current Production Configuration"
      >
        {config?.environment !== "production" && (
          <p className="lab-callout">
            This environment shows its own effective configuration. Production
            verification requires the production deployment.
          </p>
        )}
        <ProductionCards config={config} metrics={metrics} />
      </LabSection>
      <LabSection id="library" title="Benchmark document library">
        <div className="lab-document-grid">
          {documents.map((d) => (
            <Link
              className="lab-document-card"
              key={d.id}
              href={`${labPath}/documents/${d.id}`}
            >
              <span className="lab-eyebrow">
                {d.organisation || "Benchmark document"}
              </span>
              <strong>{d.title}</strong>
              <span>
                {d.version} ·{" "}
                {d.pages ? `${d.pages} physical pages` : "Page count unknown"}
                <span aria-hidden="true"> ↗</span>
              </span>
            </Link>
          ))}
        </div>
        <DocumentForm />
      </LabSection>
      <LabSection id="experiments" title="Experiment register">
        <LabRegister experiments={experiments} />
        <ExperimentForms documents={documents} configurationId={config?.id} />
      </LabSection>
      <LabSection id="compare" title="Compare assessments">
        <LabCompare experiments={experiments} />
      </LabSection>
      <LabSection id="commercial" title="Commercial modelling">
        <LabCommercial initial={scenarios} />
      </LabSection>
      <LabSection id="proposed" title="Proposed configurations">
        <p>
          <strong>Release candidate</strong> · GPT-6.1 Sol at Medium reasoning
          for Claims Code, Excellence and Design. Parallel methodology scoring
          with a shared document preparation step, durable page renders and
          bounded visual surveys for long reports.
        </p>
        <p>
          <strong>BoxWise benchmark experiment</strong> · 65 of 65 criteria, 230
          matching excerpts and 36 of 36 Design pages. Estimated model spend was
          $0.581. Individual requests took 71 seconds for Claims Code, 76
          seconds for Excellence and 142 seconds for Design. The two latest
          calls cost $0.484. These measurements came from the isolated
          benchmark. The live production metrics above come from deployed
          customer processing.
        </p>
        <p>
          <strong>4G Capital release rehearsal</strong> · Founder mode in
          isolated staging. Sol Medium scored 65 of 65 criteria and visually
          reviewed all 43 PDF pages. Claims Code scored 57.5, Excellence 56.25,
          and Design 68.25. Five calls cost an estimated $0.8917, including the
          two Design survey groups. Checkout confirmation to the final recorded
          result took 6 minutes 5 seconds, including rendering and staged
          dispatch. No AI retries were required.
        </p>
        <div className="lab-document-grid">
          {experiments
            .filter((x) => x.kind === "prototype")
            .map((x) => (
              <Link
                className="lab-document-card"
                key={x.id}
                href={`${labPath}/experiments/${x.id}#live-comparison`}
              >
                <span className="lab-eyebrow">{x.state} experiment</span>
                <strong>{x.name}</strong>
                <span>
                  {x.data.expectedCalls ?? "Unknown"} planned calls ·{" "}
                  {usd(x.data.estimatedUsd)} estimated
                </span>
              </Link>
            ))}
        </div>
        <a href="#experiments">Configure a new experiment</a>
      </LabSection>
      <LabSection id="history" title="Configuration history">
        <p>
          Each observed build and effective policy has its own record.
          Historical experiments may link their exact configuration when that
          information is available.
        </p>
        <div
          className="lab-scroll"
          tabIndex={0}
          aria-label="Configuration history"
        >
          <table className="lab-table">
            <thead>
              <tr>
                {[
                  "Configuration",
                  "Revision",
                  "Environment",
                  "First observed",
                  "Last verified",
                ].map((s) => (
                  <th scope="col" key={s}>
                    {s}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {history.map((c) => (
                <tr key={c.id}>
                  <th scope="row">
                    <Link href={`${labPath}/configuration/${c.id}`}>
                      {c.codeHash.slice(0, 10)}
                    </Link>
                  </th>
                  <td>{c.revision?.slice(0, 10) ?? "Unverified"}</td>
                  <td>{c.environment}</td>
                  <td>{kampala(c.firstVerifiedAt)}</td>
                  <td>{kampala(c.verifiedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!history.length && (
          <p>There are no verified configurations for this environment yet.</p>
        )}
        <JournalForm
          documents={documents}
          experiments={experiments}
          configurationId={config?.id}
        />
      </LabSection>
      <LabSection id="journal" title="Research journal">
        <JournalEntries entries={journal} />
        <JournalForm documents={documents} experiments={experiments} />
      </LabSection>
    </LabShell>
  );
}
