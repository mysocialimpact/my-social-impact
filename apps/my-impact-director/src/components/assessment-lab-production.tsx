import { paidReasoning } from "@/lib/paid-model";
import Link from "next/link";
import { REVIEW_ORDER } from "@/lib/rubric";
import { labPath, frameworkLabels } from "@/lib/assessment-lab-types";
import { duration, gbp, kampala, qty, usd } from "@/lib/assessment-lab-format";
import {
  productEconomics,
  productName,
  products,
  routedModel,
  type DeploymentMetrics,
  type LiveConfiguration,
  type Product,
} from "@/lib/assessment-lab-production";

const value = (c: LiveConfiguration, k: string) => {
  const value = c.manifest.values[k];
  return typeof value === "number" || typeof value === "string" ? value : null;
};
const display = (x: unknown) => (x == null ? "Unverified" : String(x));
const amount = (pence: number | null | undefined) =>
  pence == null ? "Unknown" : gbp(pence / 100);
const effort = (c: LiveConfiguration, p: Product) =>
  p === "free"
    ? value(c, "snapshotReasoning")
    : c.manifest.sources["src/lib/paid-model.ts"]
      ? paidReasoning(routedModel(c, p), p)
      : value(c, `${p}Reasoning`);
export function expectedCalls(c: LiveConfiguration, p: Product) {
  if (p === "free")
    return value(c, "ocrPages") && value(c, "snapshotTokens")
      ? "1 scoring call · optional OCR call"
      : "Unverified";
  if (p === "ultimate" && c.manifest.values.compact)
    return `3 parallel scoring calls, with visual survey stages as needed · ${display(value(c, "ultimateCallLimit"))} maximum including retries`;
  const batch = value(c, "batch");
  if (
    typeof batch !== "number" ||
    !batch ||
    c.manifest.values.paidBatchesWired !== true ||
    !c.runtime.methods
  )
    return "Unverified";
  const fixed = REVIEW_ORDER.reduce(
    (sum, f) => sum + Math.ceil(c.runtime.methods![f].principles / batch) + 1,
    0,
  );
  const visualBatch = value(c, "visualEvidenceBatch");
  return visualBatch
    ? `${fixed} base calls + 1 per ${visualBatch} Design pages inspected (rounded up)`
    : `${fixed} calls on the first pass`;
}
function modelDifference(
  config: LiveConfiguration,
  p: Product,
  metric?: DeploymentMetrics,
) {
  const expected = routedModel(config, p).replace(/^openai\//, "");
  const actual = metric?.models ?? [];
  const mismatches = actual.filter(
    (name) => name !== expected && !name.startsWith(expected + "-"),
  );
  return actual.length === 0
    ? "No recorded model identifiers in this window."
    : mismatches.length
      ? "Also observed: " +
        mismatches.join(", ") +
        ". The window can include earlier configurations and model pins."
      : "Recorded model identifiers match the routed model or its named revisions.";
}

export function ProductionCards({
  config,
  metrics,
}: {
  config: LiveConfiguration | null;
  metrics: DeploymentMetrics[];
}) {
  if (!config)
    return (
      <p className="lab-callout">
        The deployed source manifest is unavailable. Configuration verification
        is pending.
      </p>
    );
  return (
    <>
      <div className="lab-production-meta">
        <span>
          <strong>Environment</strong> {config.environment}
        </span>
        <span>
          <strong>Revision</strong>{" "}
          {config.revision?.slice(0, 10) ?? "Unverified"}
          {config.manifest.dirty && " · local changes"}
        </span>
        <span>
          <strong>Configuration</strong> {config.codeHash.slice(0, 10)}
        </span>
        <span>
          <strong>Verified</strong> {kampala(config.verifiedAt)}
        </span>
      </div>
      <div className="lab-product-grid">
        {products.map((p) => {
          const cost = productEconomics(config, p);
          const metric = metrics.find((m) => m.tier === p);
          return (
            <article className="lab-product" key={p}>
              <header>
                <p className="lab-eyebrow">
                  {p === "free"
                    ? "Social Impact Excellence"
                    : "Three methodologies"}
                </p>
                <h3>{productName[p]}</h3>
              </header>
              <strong className="lab-price">{amount(cost.price)}</strong>
              {p !== "free" && <small> Suggested new package price</small>}
              <dl>
                <div>
                  <dt>Routed model</dt>
                  <dd>{cost.model}</dd>
                </div>
                <div>
                  <dt>Reasoning</dt>
                  <dd>{display(effort(config, p))}</dd>
                </div>
                <div>
                  <dt>Engine calls</dt>
                  <dd>{expectedCalls(config, p)}</dd>
                </div>
                <div>
                  <dt>Eligible criteria</dt>
                  <dd>
                    {p === "free"
                      ? config.runtime.freeOptions.length
                        ? `${config.runtime.methods?.["excellence"].tests ?? "Unverified"} in Social Impact Excellence`
                        : "Snapshot paused"
                      : config.runtime.criteriaCounts.reduce(
                          (a, b) => a + b,
                          0,
                        )}
                  </dd>
                </div>
                <div>
                  <dt>Median metered usage · 30 days</dt>
                  <dd>{usd(metric?.median)}</dd>
                </div>
              </dl>
              <Link href={`${labPath}/configuration/current?product=${p}`}>
                View complete configuration <span aria-hidden="true">↗</span>
              </Link>
            </article>
          );
        })}
      </div>
    </>
  );
}

type Stage = { title: string; label: string; summary: string; files: string[] };
function getStages(c: LiveConfiguration, p: Product): Stage[] {
  const model = routedModel(c, p);
  const compact = p === "ultimate" && c.manifest.values.compact;
  const stages: Stage[] = [
    {
      title: "Prepare document",
      label: "Deterministic",
      summary: `Extract readable text and retain numbered PDF pages. The document limit is ${display(value(c, "maxDocumentPages"))} pages and the extraction text limit is ${display(value(c, "extractedTextLimit"))} characters.`,
      files: [
        "src/lib/reviews.ts",
        "src/lib/documents.ts",
        "src/lib/pipeline.ts",
      ],
    },
    p === "free"
      ? {
          title: "Recover page text",
          label: "Conditional",
          summary: `Unreadable source only. Up to ${display(value(c, "ocrPages"))} pages use ${model} at ${display(value(c, "ocrReasoning"))} effort with ${display(value(c, "ocrTokens"))} output tokens.`,
          files: [
            "src/lib/free-snapshot.ts",
            "src/lib/documents.ts",
            "src/lib/pipeline.ts",
          ],
        }
      : {
          title: "Prepare evidence",
          label: "Each perspective",
          summary: compact
            ? "Reuse the numbered passages and private physical-page renders. Large Design reviews survey every page in bounded groups."
            : value(c, "visualEvidenceBatch")
              ? `Build a shared catalogue from stored, numbered passages. Keep the derived catalogue in a bounded worker cache. Design runs a dedicated visual inspection in batches of up to ${display(value(c, "visualEvidenceBatch"))} required pages and saves the observations for scoring and challenge.`
              : "Use stored physical-page passages for Claims and Excellence. Design renders its assigned original PDF pages for each batch.",
          files: [
            "src/lib/passages.ts",
            "src/lib/paid-document-evidence.ts",
            "src/lib/report-visual.ts",
            "src/lib/bundle-analysis.ts",
          ],
        },
    {
      title:
        p === "free"
          ? "Assess selected methodology"
          : compact
            ? "Assess one methodology per request"
            : "Evaluate methodology batches",
      label: model,
      summary:
        p === "free"
          ? `One structured snapshot at ${display(effort(c, p))} effort with up to ${display(value(c, "snapshotTokens"))} output tokens.`
          : compact
            ? `One structured scoring request per methodology at ${display(effort(c, p))} effort. Large Design reviews add a complete visual survey. Valid findings survive targeted repairs.`
            : `Each perspective advances in order through its own checkpointed groups. The scheduler allows ${display(value(c, "maxPerspectives"))} active perspective leases. Effort ${display(effort(c, p))}. Output cap is ${display(value(c, `${p}Tokens`))} per principle in the batch.`,
      files: [
        p === "free"
          ? "src/lib/free-snapshot.ts"
          : "src/lib/bundle-analysis.ts",
        "src/lib/ai.ts",
        "src/lib/rubric.ts",
      ],
    },
  ];
  if (p !== "free" && !compact)
    stages.push({
      title: value(c, "paidQualityVersion")
        ? "Challenge and prioritise"
        : "Synthesis and priorities",
      label: model,
      summary: value(c, "paidQualityVersion")
        ? `One challenge and synthesis call per methodology reviews scored evidence and ranks actions. Design reexamines selected physical pages for editorial consistency. Up to ${display(value(c, "challengeRounds"))} dispute rounds can send individual criteria back for targeted repair.`
        : p === "ultimate"
          ? "An additional call per methodology ranks action priorities and independently challenges provisional findings against the catalogue. Ultimate also asks each assessed principle for an alternative interpretation and illustrative improvement."
          : "An additional call per methodology ranks the supplied principle findings and identifies the most practical first step.",
      files: ["src/lib/bundle-analysis.ts", "src/lib/ai.ts"],
    });
  stages.push(
    {
      title: "Verify and release",
      label: "Deterministic",
      summary:
        p === "free"
          ? "Resolve exact source citations before scoring. Coverage rules determine whether a total is publishable. Persist the selected snapshot and its source record."
          : value(c, "paidQualityVersion")
            ? `Validate citations, criterion coverage and the evidence supporting each score. Open each validated result immediately. Complete the bundle when all three perspectives carry the ${display(value(c, "paidQualityVersion"))} quality record. Design also requires complete inspection of its required pages and a consistent editorial audit.`
            : "Validate structured responses, exact identifiers, evidence support, page scope and priorities. The overall Design score requires an editorial audit.",
      files: [
        p === "free"
          ? "src/lib/free-snapshot.ts"
          : "src/lib/paid-perspective-scores.ts",
        "src/lib/assessment.ts",
        "src/lib/report-methodology.ts",
        ...(p !== "free"
          ? ["src/lib/paid-quality.ts", "src/lib/paid-release.ts"]
          : []),
        p === "free" ? "src/lib/pipeline.ts" : "src/lib/paid-assessments.ts",
      ],
    },
    {
      title: "Recover interrupted work",
      label: "Worker and retry",
      summary:
        p === "free"
          ? `Snapshot reservation limit US$${display(value(c, "snapshotBudget"))}. Queued stages resume according to the snapshot worker. The worker function limit is ${display(value(c, "freeDeadline"))} seconds; provider backoff and unassessable findings are recorded in the code and stage ledger.`
          : compact
            ? `New Ultimate orders reserve up to US$${display(value(c, "ultimateBudget"))}. Each methodology can have one further request. A repair retains accepted criteria. Unresolved results require support.`
            : `A perspective lease lasts ${display(value(c, "leaseMinutes"))} minutes. There are up to ${display(value(c, "attempts"))} attempts per checkpoint before manual resume. ${value(c, "paidQualityVersion") ? "Repair only flagged criteria and retain validated work. A grouped request can fall back to one principle." : "A grouped request can fall back to one principle at the saved checkpoint."} Paid worker function limit ${display(value(c, "paidDeadline"))} seconds.`,
      files:
        p === "free"
          ? [
              "src/lib/pipeline.ts",
              "src/app/api/worker/route.ts",
              "vercel.json",
            ]
          : [
              "src/lib/paid-assessments.ts",
              "src/app/api/assessment-checkout/worker/route.ts",
              "vercel.json",
            ],
    },
  );
  return stages;
}

export function ProductConfiguration({
  configuration: c,
  product: p,
  metrics: m,
}: {
  configuration: LiveConfiguration;
  product: Product;
  metrics?: DeploymentMetrics;
}) {
  const commercial = productEconomics(c, p);
  const timeout =
    p === "ultimate" && c.manifest.values.compact
      ? (value(c, "ultimateTimeoutMs") ?? value(c, "timeoutMs"))
      : value(c, "timeoutMs");
  const stages = getStages(c, p);
  const methodology = REVIEW_ORDER.filter(
    (f) => p !== "free" || c.runtime.freeOptions.includes(f),
  );
  return (
    <>
      <div className="lab-production-meta">
        <span>
          <strong>Source revision</strong>{" "}
          {c.revision?.slice(0, 12) ?? "Unverified"}
        </span>
        <span>
          <strong>Policy revision</strong> {c.commercial.revision}
        </span>
        <span>
          <strong>Build timestamp</strong> {kampala(c.manifest.builtAt)}
        </span>
        <span>
          <strong>First runtime observation</strong>{" "}
          {kampala(c.firstVerifiedAt)}
        </span>
        <span>
          <strong>Last configuration verification</strong>{" "}
          {kampala(c.verifiedAt)}
        </span>
        <span>
          <strong>Deployment</strong> {c.manifest.deploymentId ?? "Unverified"}
        </span>
        <span>
          <strong>Deployment time</strong> Unverified
        </span>
        <span>
          <strong>Worker and credential enabled</strong>{" "}
          {c.runtime.reviewsEnabled && c.runtime.aiAvailable
            ? "Configured"
            : "Unavailable"}
        </span>
      </div>
      <h2>Intelligence and methodology</h2>
      <dl className="lab-facts">
        <div>
          <dt>Provider and model routing</dt>
          <dd>
            {value(c, "endpoint") ? "OpenAI direct" : "Provider unverified"} ·{" "}
            {commercial.model}
          </dd>
        </div>
        <div>
          <dt>Observed model revisions</dt>
          <dd>{m?.models.join(", ") || "Unverified in the selected window"}</dd>
        </div>
        <div>
          <dt>Routing verification</dt>
          <dd>
            {m
              ? modelDifference(c, p, m)
              : "Runtime observations not associated with this snapshot."}
          </dd>
        </div>
        <div>
          <dt>Reasoning effort</dt>
          <dd>{display(effort(c, p))}</dd>
        </div>
        <div>
          <dt>Provider timeout</dt>
          <dd>
            {timeout == null
              ? "Unverified"
              : `${Number(timeout) / 1000} seconds`}
          </dd>
        </div>
        <div>
          <dt>Fallback model</dt>
          <dd>{display(value(c, "externalFallback"))}</dd>
        </div>
        <div>
          <dt>Provider context window</dt>
          <dd>
            Unverified. The preparation stage shows effective document limits
            and the request source.
          </dd>
        </div>
        <div>
          <dt>Expected calls</dt>
          <dd>{expectedCalls(c, p)}</dd>
        </div>
        <div>
          <dt>Prompt and schema version</dt>
          <dd>Source hash {c.manifest.sha.slice(0, 16)}</dd>
        </div>
        <div>
          <dt>Methodologies</dt>
          <dd>
            {methodology
              .map(
                (f) =>
                  `${frameworkLabels[f]} · ${display(c.runtime.methods?.[f].tests)} criteria · ${display(c.runtime.methods?.[f].version)}`,
              )
              .join("; ") || "Free snapshot disabled"}
          </dd>
        </div>
      </dl>
      <details className="lab-detail">
        <summary>Score anchors, weighting and coverage</summary>
        <p>
          Claims and Excellence use the 0–4 anchors below. An overall score
          requires at least {display(value(c, "minimumTotal"))} criteria overall
          and {display(value(c, "minimumPerPrinciple"))} in each principle.
          Claims and Excellence use equally weighted principles.
        </p>
        <ol start={0}>
          {(c.runtime.textAnchors ?? []).map((text) => (
            <li key={text}>{text}</li>
          ))}
        </ol>
        {p !== "free" && (
          <>
            <p>{c.runtime.designScoring ?? "Design methodology unverified."}</p>
            {c.runtime.designIntelligence && (
              <p>
                {c.runtime.designIntelligence.protocol} · Visual reading and
                independent audit {c.runtime.designIntelligence.director.model}{" "}
                ({c.runtime.designIntelligence.director.reasoningEffort}) ·
                Scoring {c.runtime.designIntelligence.scoring.model} (
                {c.runtime.designIntelligence.scoring.reasoningEffort}).{" "}
                {c.runtime.designIntelligence.render}
              </p>
            )}
            <Link href="/founder/methodologies">
              Inspect the operational methodologies →
            </Link>
            <p>
              Design weights{" "}
              {c.runtime.designWeights
                ?.map(({ name, weight }) => `${name} ${weight}%`)
                .join(" · ") ?? "Unverified"}
            </p>
          </>
        )}
      </details>
      <h2>Processing pipeline</h2>
      <p>
        Select a stage to inspect its instructions, structured response and
        validation source.
      </p>
      <ol className="lab-pipeline">
        {stages.map((stage, i) => (
          <li key={stage.title}>
            <details className="lab-detail">
              <summary>
                <span>
                  <small>{stage.label}</small>
                  {stage.title}
                </span>
                <span aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
              </summary>
              <p>{stage.summary}</p>
              {stage.files.map((file) => (
                <details key={file} className="lab-source">
                  <summary>{file}</summary>
                  {c.manifest.sources[file] ? (
                    <pre tabIndex={0}>
                      <code>{c.manifest.sources[file]}</code>
                    </pre>
                  ) : (
                    <p>Source unavailable in this build.</p>
                  )}
                </details>
              ))}
            </details>
          </li>
        ))}
      </ol>
      <details className="lab-detail">
        <summary>
          Worker schedule, pricing policy and checkout configuration
        </summary>
        <pre tabIndex={0}>
          <code>{JSON.stringify(c.manifest.values.crons, null, 2)}</code>
        </pre>
        {[
          "src/lib/commercial-policy.ts",
          "src/lib/commercial-policy-types.ts",
          "src/lib/assessment-orders.ts",
        ].map((path) => (
          <details className="lab-source" key={path}>
            <summary>{path}</summary>
            <pre tabIndex={0}>
              <code>{c.manifest.sources[path] || "Source unavailable"}</code>
            </pre>
          </details>
        ))}
      </details>
      <h2>Commercial performance</h2>
      <div
        className="lab-scroll"
        tabIndex={0}
        aria-label="Commercial performance"
      >
        <table className="lab-table">
          <tbody>
            {[
              ["Current suggested price", amount(commercial.price)],
              [
                "Current minimum before credits or promotions",
                amount(commercial.minimum),
              ],
              [
                "Expected AI cost in commercial policy",
                amount(commercial.estimate),
              ],
              [
                "Input / output reference price per million tokens",
                commercial.rates
                  ? `${usd(commercial.rates.input * 1_000_000)} / ${usd(commercial.rates.output * 1_000_000)}`
                  : "Unknown",
              ],
              [
                "Observed mean / median / highest metered cost",
                `${usd(m?.mean)} / ${usd(m?.median)} / ${usd(m?.highest)}`,
              ],
              ["Average completed processing time", duration(m?.seconds)],
              [
                "Recorded calls / processing error events",
                `${qty(m?.calls)} / ${qty(m?.errorEvents)}`,
              ],
              ["Input / output tokens", `${qty(m?.input)} / ${qty(m?.output)}`],
              ["Reasoning tokens", qty(m?.reasoning)],
              [
                "Cache share for metered input",
                m?.cacheInput
                  ? `${qty(((m.cached ?? 0) * 100) / m.cacheInput)}% across ${m.cacheSamples} runs`
                  : "Unknown",
              ],
              [
                "Completion rate for resolved runs",
                m && m.complete + m.failed
                  ? `${qty((m.complete * 100) / (m.complete + m.failed))}% (${m.complete}/${m.complete + m.failed})`
                  : "Unknown",
              ],
              [
                "Runs with recorded retry or failure evidence",
                m && m.retried !== null ? `${m.retried}/${m.runs}` : "Unknown",
              ],
              ["Manual intervention rate", "Unrecorded in this ledger"],
              [
                "Contribution margin after AI",
                commercial.aiMargin == null
                  ? "Unknown"
                  : qty(commercial.aiMargin * 100) + "%",
              ],
              [
                "Contribution margin after all configured variable costs",
                commercial.variableMargin == null
                  ? "Unknown"
                  : qty(commercial.variableMargin * 100) + "%",
              ],
              [
                "Verified expenditure and promotional credits consumed",
                "Unverified in provider billing",
              ],
            ].map(([k, v]) => (
              <tr key={k}>
                <th scope="row">{k}</th>
                <td>{v}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <details className="lab-detail">
        <summary>Calculation basis and limitations</summary>
        <p>
          The 30-day window includes {qty(m?.runs)} eligible customer runs, with{" "}
          {qty(m?.priced)} completed cost records and {qty(m?.incomplete)}{" "}
          missing or partial measurements. Historical orders can use engine
          settings from earlier deployments.
        </p>
        <p>
          Metered USD usage is the sum of recorded token charges estimated at
          engine rates. Provider invoices, discounts and credits are tracked
          separately where available. Elapsed time uses the first queued record
          and final saved checkpoint. Completion excludes pending entries.
        </p>
        <p>
          Margins use net revenue after configured VAT. The AI-only margin
          deducts the policy’s expected AI cost. The full variable margin also
          deducts recorded labour, overhead and estimated payment fees on the
          gross price. A missing cost input leaves the associated margin
          unknown.
        </p>
        {commercial.terms?.basis && (
          <p>Policy cost basis · {commercial.terms.basis}</p>
        )}
        <p>
          Each request sends its stage evidence. Provider cache hits are
          observed when the ledger records them. The provider applies its own
          caching behaviour.
        </p>
        <Link href={`${labPath}#commercial`}>
          Open editable commercial model
        </Link>
      </details>
    </>
  );
}

export function ConfigurationDelta({
  base,
  next,
}: {
  base: LiveConfiguration;
  next: LiveConfiguration;
}) {
  const changes = Object.keys({
    ...base.manifest.sources,
    ...next.manifest.sources,
  }).filter((key) => base.manifest.sources[key] !== next.manifest.sources[key]);
  const settings = Object.keys({
    ...base.manifest.values,
    ...next.manifest.values,
  }).filter(
    (key) =>
      JSON.stringify(base.manifest.values[key]) !==
      JSON.stringify(next.manifest.values[key]),
  );
  return (
    <div
      className="lab-scroll"
      tabIndex={0}
      aria-label="Configuration comparison"
    >
      <table className="lab-table">
        <thead>
          <tr>
            <th scope="col">Configuration field</th>
            <th scope="col">Previous · {base.codeHash.slice(0, 10)}</th>
            <th scope="col">Selected · {next.codeHash.slice(0, 10)}</th>
          </tr>
        </thead>
        <tbody>
          {products.map((p) => (
            <tr key={p}>
              <th scope="row">{productName[p]}</th>
              {[base, next].map((c) => (
                <td key={c.id}>
                  {routedModel(c, p)} · {display(effort(c, p))} ·{" "}
                  {amount(productEconomics(c, p).price)}
                </td>
              ))}
            </tr>
          ))}
          {settings.map((k) => (
            <tr key={k}>
              <th scope="row">{k}</th>
              <td>{JSON.stringify(base.manifest.values[k])}</td>
              <td>{JSON.stringify(next.manifest.values[k])}</td>
            </tr>
          ))}
          <tr>
            <th scope="row">Effective commercial policy</th>
            {[base, next].map((c) => (
              <td key={c.id}>
                <details>
                  <summary>Revision {c.commercial.revision}</summary>
                  <pre>{JSON.stringify(c.commercial.policy, null, 2)}</pre>
                </details>
              </td>
            ))}
          </tr>
          <tr>
            <th scope="row">Changed source files</th>
            <td colSpan={2}>
              {changes.length ? changes.join(", ") : "Source files match."}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
