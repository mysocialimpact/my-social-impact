import { expectedCalls } from "@/components/assessment-lab-production";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireFounderPage } from "@/lib/founder-page";
import {
  labAssets,
  labDocument,
  labEvaluations,
  labExperiment,
  labJournal,
} from "@/lib/assessment-lab-data";
import {
  readLiveConfiguration,
  routedModel,
  products,
  productName,
} from "@/lib/assessment-lab-production";
import {
  labPath,
  frameworkLabels,
  qualityDimensions,
} from "@/lib/assessment-lab-types";
import { usd, qty, kampala, duration } from "@/lib/assessment-lab-format";
import {
  LabShell,
  LabSection,
  AssetList,
  JournalEntries,
} from "@/components/assessment-lab-shared";
import { ScoreEvidence } from "@/components/assessment-lab-comparison";
import {
  AssetForm,
  EvaluationForm,
  ExperimentStatus,
  SupplementExperiment,
  JournalForm,
} from "@/components/assessment-lab-forms";

export default async function ExperimentRecord({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const actor = await requireFounderPage(
    `${labPath}/experiments/${encodeURIComponent(id)}`,
  );
  if (!z.uuid().safeParse(id).success) notFound();
  const run = await labExperiment(id);
  if (!run) notFound();
  const [doc, assets, evaluations, journal, live] = await Promise.all([
    labDocument(run.documentId),
    labAssets(run.documentId),
    labEvaluations(id),
    labJournal(run.documentId),
    run.kind === "prototype" ? readLiveConfiguration() : null,
  ]);
  const data = run.data,
    scores = data.scores;
  const files = assets.filter((a) => a.experimentId === id);
  return (
    <LabShell subpage>
      <header className="lab-subhero">
        <p className="lab-eyebrow">
          {run.kind} experiment ·{" "}
          <span className="lab-status" data-status={run.state}>
            {run.state}
          </span>
        </p>
        <h1>{run.name}</h1>
        <p>
          <Link href={`${labPath}/documents/${run.documentId}`}>
            {run.documentTitle} · {run.documentVersion}
          </Link>
          {data.reference && " · Reference assessment"}
        </p>
        {run.configurationId && (
          <p>
            <Link href={`${labPath}/configuration/${run.configurationId}`}>
              {run.kind === "prototype"
                ? "Recorded baseline configuration"
                : "Recorded engine configuration"}{" "}
              ↗
            </Link>
          </p>
        )}
      </header>
      <LabSection id="record" title="Experiment record">
        <dl className="lab-facts">
          {[
            ["Provider", data.provider],
            ["Model version", data.model],
            ["Reasoning", data.reasoning],
            ["Prompt version", data.promptVersion],
            ["Rubric version", data.rubricVersion],
            ["Run date", kampala(data.conductedAt)],
            ["API calls", qty(data.calls)],
            ["Expected calls", qty(data.expectedCalls)],
            ["Retries", qty(data.retries)],
            [
              "Processing time",
              duration(data.elapsedSeconds, data.approximateTime),
            ],
            ["Expected processing time", duration(data.estimatedSeconds)],
            ["Input tokens", qty(data.inputTokens)],
            ["Output tokens", qty(data.outputTokens)],
            ["Reasoning tokens", qty(data.reasoningTokens)],
            ["Cached tokens", qty(data.cachedTokens)],
            ["Estimated AI cost", usd(data.estimatedUsd)],
            ["Actual expenditure", usd(data.actualUsd)],
            [
              "Manual intervention",
              data.manual == null
                ? "Unknown"
                : data.manual
                  ? "Required"
                  : "None",
            ],
            [
              "Criterion coverage",
              scores?.reportedCoverage ??
                (scores?.scoredCriteria == null
                  ? undefined
                  : `${scores.scoredCriteria} / ${scores.totalCriteria ?? "unknown"}`),
            ],
            ["Physical pages inspected", qty(scores?.inspectedPages)],
            [
              "Approval",
              run.approvedAt ? kampala(run.approvedAt) : "No approval recorded",
            ],
          ].map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value ?? "Unknown"}</dd>
            </div>
          ))}
        </dl>
        <ExperimentStatus experiment={run} />
        {(run.kind !== "prototype" || run.approvedAt) &&
          !data.provenance?.startsWith(
            "Existing application Founder order ",
          ) && <SupplementExperiment id={id} />}
        {[
          ["Hypothesis", data.hypothesis],
          ["Architecture", data.architecture],
          ["Evidence preparation", data.evidencePreparation],
          ["Verification and recovery", data.verification],
          ["Validation failures", data.failures?.join("\n")],
          ["Findings", data.findings],
          ["Recommendations", data.recommendations],
          ["Conclusions", data.conclusions],
          ["Acceptance criteria", data.acceptance],
          ["Limitations", data.limitations],
          ["Provenance", data.provenance],
        ]
          .filter(([, value]) => !!value)
          .map(([label, value]) => (
            <details
              className="lab-detail"
              key={label}
              open={
                (run.kind === "prototype" &&
                  ["Architecture", "Acceptance criteria"].includes(label!)) ||
                undefined
              }
            >
              <summary>{label}</summary>
              <p className="lab-prose">{value}</p>
            </details>
          ))}
      </LabSection>
      {run.kind === "prototype" && (
        <LabSection
          id="live-comparison"
          title="Proposal compared with the deployed engine"
        >
          <p>
            One comprehensive request per methodology is the starting
            hypothesis. A targeted repair is estimated separately and triggered
            only for failed checks.
          </p>
          <div
            className="lab-scroll"
            tabIndex={0}
            aria-label="Proposal baseline"
          >
            <table className="lab-table">
              <thead>
                <tr>
                  <th scope="col">Dimension</th>
                  <th scope="col">
                    Current engine{" "}
                    {live?.environment && `· ${live.environment}`}
                  </th>
                  <th scope="col">Proposed experiment</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">AI routing</th>
                  <td>
                    {live
                      ? products.slice(1).map((p) => (
                          <p key={p}>
                            {productName[p]} · {routedModel(live, p)}
                          </p>
                        ))
                      : "Unverified"}
                  </td>
                  <td>
                    {data.model ?? "Unknown"} · {data.reasoning ?? "Unknown"}
                  </td>
                </tr>
                <tr>
                  <th scope="row">Approach</th>
                  <td>
                    Checkpointed principle groups with separate synthesis per
                    methodology.
                  </td>
                  <td>{data.architecture ?? "Unknown"}</td>
                </tr>
                <tr>
                  <th scope="row">Initial requests</th>
                  <td>
                    {live ? expectedCalls(live, "ultimate") : "Unverified"}
                  </td>
                  <td>{qty(data.expectedCalls)}</td>
                </tr>
                <tr>
                  <th scope="row">Timing</th>
                  <td>
                    The BoxWise historical Ultimate benchmark reported about 32
                    minutes.
                  </td>
                  <td>
                    {data.estimatedSeconds != null
                      ? duration(data.estimatedSeconds, true)
                      : "Forecast unverified. Targets are under 2 minutes Advanced and under 3 minutes Ultimate."}
                  </td>
                </tr>
                <tr>
                  <th scope="row">Estimated AI usage</th>
                  <td>
                    The historical BoxWise comparison estimated $16.74 for
                    Ultimate.
                  </td>
                  <td>
                    {usd(data.estimatedUsd)}
                    {id === "ae45f43e-b110-4c55-8689-9902f33c8bbc" && (
                      <p>
                        Three calls at 35,000 input and 12,000 output tokens
                        each: Advanced $0.57, Ultimate $2.85. Cache and recovery
                        usage are excluded from this starting estimate.
                      </p>
                    )}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div className="lab-link-row">
            <Link href={`${labPath}/configuration/current?product=ultimate`}>
              Inspect current paid pipeline
            </Link>
            <Link href={`${labPath}#commercial`}>Test cost assumptions</Link>
          </div>
        </LabSection>
      )}
      <LabSection id="scores" title="Impact report scores">
        <div className="lab-charts">
          {Object.entries(frameworkLabels).map(([key, label]) => {
            const value =
              scores?.overall?.[key as keyof typeof frameworkLabels];
            return (
              <div className="lab-chart" key={key}>
                <h3>{label}</h3>
                <strong className="lab-price">
                  {value == null
                    ? "Unknown"
                    : Number.isInteger(value)
                      ? value
                      : value.toFixed(2)}
                </strong>
                {value != null && <small> / 100</small>}
              </div>
            );
          })}
        </div>
        {scores?.basis && <p>{Object.values(scores.basis).join(" · ")}</p>}
        {scores?.principles?.length || scores?.criteria?.length ? (
          (["principles", "criteria"] as const).map((level) => (
            <details key={level} className="lab-detail">
              <summary>
                {level === "principles"
                  ? "Principle results"
                  : "Criterion results"}
              </summary>
              {(scores[level] ?? []).map((row) => (
                <details
                  key={row.framework + ":" + row.id}
                  className="lab-source"
                >
                  <summary>
                    {row.label ?? row.id} ·{" "}
                    {row.score == null
                      ? "Unscored"
                      : `${row.score}/${row.maximum}`}
                  </summary>
                  <ScoreEvidence item={row} />
                </details>
              ))}
            </details>
          ))
        ) : (
          <p>
            Individual score records are awaiting the underlying source results.
          </p>
        )}
      </LabSection>
      <LabSection id="quality" title="Human evaluation of intelligence">
        <p>
          Reviewers score the assessment’s quality separately from the impact
          report.
        </p>
        {!evaluations.length && (
          <p>No human intelligence evaluations have been recorded.</p>
        )}
        {evaluations.map((e, i) => (
          <details className="lab-detail" key={i}>
            <summary>
              {e.reviewer} · {e.role}
              <time>{kampala(e.createdAt)}</time>
            </summary>
            <dl className="lab-facts">
              {Object.entries(qualityDimensions).map(([key, label]) => (
                <div key={key}>
                  <dt>{label}</dt>
                  <dd>
                    {e.scores[key as keyof typeof qualityDimensions] ??
                      "Unassessed"}
                  </dd>
                </div>
              ))}
            </dl>
            {e.notes && <p className="lab-prose">{e.notes}</p>}
            {e.goodFinding && (
              <p>
                <strong>Strong finding</strong> · {e.goodFinding}
              </p>
            )}
            {e.poorFinding && (
              <p>
                <strong>Needs improvement</strong> · {e.poorFinding}
              </p>
            )}
          </details>
        ))}
        <EvaluationForm experimentId={id} founderName={actor.name} />
      </LabSection>
      <LabSection id="files" title="Original experiment files">
        <AssetList items={files} />
        <AssetForm
          documentId={run.documentId}
          experimentId={id}
          assets={files}
        />
      </LabSection>
      <LabSection id="journal" title="Research decisions">
        <JournalEntries
          entries={journal.filter((entry) => entry.experimentId === id)}
        />
        {doc && (
          <JournalForm
            documents={[doc]}
            experiments={[run]}
            documentId={doc.id}
            experimentId={id}
          />
        )}
      </LabSection>
    </LabShell>
  );
}
