import type { Claim, Criterion } from "@/lib/assessment";
import type {
  LibraryRun,
  RecordedNote,
} from "@/lib/founder-assessment-library";
import type { MethodologyDefinition } from "@/lib/methodology-definitions";
import type { PaidReport } from "@/lib/paid-assessments";
import type { PaidPerspectiveScores } from "@/lib/paid-perspective-scores";
import type { ReviewResult } from "@/lib/pipeline";
import { libraryScore } from "./assessment-library-display";

export type FounderAssessmentResult = {
  free: ReviewResult | null;
  paid: PaidReport | null;
  scores: PaidPerspectiveScores | null;
  notes: RecordedNote[];
  visual: { page: number; readable: boolean; description: string }[] | null;
  privateFindings: Criterion[] | null;
  claims: Claim[] | null;
  definition?: MethodologyDefinition;
};

type Citation = { page: number; quote: string };
type Test = {
  id: string;
  question: string;
  score: number | null;
  status?: Criterion["status"];
  explanation?: string;
  anchorReason?: string;
  evidence: Citation[];
  pages: number[];
  gaps: string[];
  improvement?: string;
  claims: string[];
  confidence?: string;
};
const fmt = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 4 });
const number = (value?: number | null) =>
  value == null ? "—" : fmt.format(value);
const scoringStatuses = new Set(["assessed", "not_demonstrated"]);
const includesScore = (test: Test) =>
  test.score !== null && (!test.status || scoringStatuses.has(test.status));

export function assessmentInsight(
  result: FounderAssessmentResult,
  framework: LibraryRun["framework"],
) {
  const full = result.free?.scores[framework],
    paid = result.paid;
  const source = full?.principles ?? result.scores?.principles ?? [];
  const saved = result.definition?.categories;
  const categories = (
    saved ??
    source.map((p) => ({ name: p.name, weight: p.maximum, criteria: [] }))
  ).map((category) => {
    const free = full?.principles.find((p) => p.name === category.name);
    const section = paid?.sections.find((s) => s.principle === category.name);
    const points = source.find((p) => p.name === category.name);
    const freeRows = free?.tests.length
      ? free.tests
      : result.privateFindings?.filter((test) =>
          category.criteria.some((criterion) => criterion.id === test.id),
        );
    const rows =
      section?.criteria?.map((test) => ({
        id: test.id,
        question: test.question,
        score: test.score,
        status: test.status,
        explanation: test.rationale,
        anchorReason: test.anchorReason,
        improvement: test.improvement,
        confidence: test.confidence,
        pages: test.visualPages,
        evidence: test.evidence,
        gaps: test.limitation ? [test.limitation] : [],
        claims: [],
      })) ??
      freeRows?.map((test) => ({
        ...test,
        question:
          category.criteria.find((c) => c.id === test.id)?.question ?? test.id,
        pages: test.visualPages ?? [],
        gaps: test.limitations,
        claims: test.claimIds,
      })) ??
      [];
    const tests: Test[] = category.criteria.length
      ? category.criteria.map(
          (criterion) =>
            rows.find((row) => row.id === criterion.id) ?? {
              id: criterion.id,
              question: criterion.question,
              score: null,
              evidence: [],
              pages: [],
              gaps: [],
              claims: [],
            },
        )
      : rows;
    const assessed = rows.filter(includesScore);
    const exact =
      points && points.coverage === assessed.length && assessed.length > 0
        ? (category.weight *
            assessed.reduce((sum, test) => sum + (test.score ?? 0), 0)) /
          (4 * assessed.length)
        : null;
    return {
      ...category,
      tests,
      assessed,
      exact,
      points,
      section,
      finding: section?.finding ?? free?.summary?.text,
    };
  });
  const tests = categories.flatMap((category) => category.tests);
  const recorded = tests.filter((test) => !!test.explanation);
  const strengths = paid?.strength
    ? [paid.strength]
    : (result.free?.actions.strengths ?? []);
  const improvements = paid?.weakness
    ? [paid.weakness]
    : (result.free?.actions.opportunities ?? []);
  const opportunities =
    paid?.sections.map((section) => ({
      title: section.principle,
      detail: section.action,
    })) ??
    result.free?.actions.actions ??
    [];
  const limitations = [
    ...(result.free?.limitations ?? []),
    ...(paid?.sections.map((section) => section.uncertainty) ?? []),
    ...(paid?.designAudit?.editorial.scoreConsistency === "review_needed"
      ? [paid.designAudit.editorial.scoreExplanation]
      : []),
    ...(result.free?.qualityControl?.contradictions ?? []),
  ];
  const observations = [
    ...new Map(
      [
        ...(result.visual ?? []),
        ...(result.free?.visualInspection?.observations ?? []),
        ...(paid?.designAudit?.observations ?? []),
      ].map((row) => [row.page, row]),
    ).values(),
  ];
  return {
    categories,
    recorded,
    strengths,
    improvements,
    opportunities,
    limitations,
    observations,
    summary:
      paid?.designAudit?.editorial.verdict ??
      result.free?.editorial?.verdict ??
      paid?.summary ??
      result.free?.actions.summary,
  };
}

export function EvidenceCards({
  evidence,
  source,
}: {
  evidence: Citation[];
  source?: (page: number) => string;
}) {
  return evidence.map((item, i) => (
    <blockquote className="founder-evidence" key={i}>
      <p>{item.quote}</p>
      <cite>
        {source ? (
          <a href={source(item.page)}>PDF page {item.page}</a>
        ) : (
          `PDF page ${item.page}`
        )}
      </cite>
    </blockquote>
  ));
}

export function FounderInsight({
  run,
  result,
  source,
  onNote,
}: {
  run: LibraryRun;
  result: FounderAssessmentResult;
  source?: (page: number) => string;
  onNote: (scope: "category" | "criterion", value: string) => void;
}) {
  const {
    categories,
    recorded,
    strengths,
    improvements,
    limitations,
    observations,
    summary,
  } = assessmentInsight(result, run.framework);
  const historicReading = result.free?.readingNotes ?? [];
  const proofId = `founder-evidence-${run.run}-${run.framework}`;
  const total = run.score === null ? null : Number(run.score);
  return (
    <>
      <section className="founder-insight-summary">
        <h3>Executive assessment</h3>
        <p>
          {run.organisation || run.title}
          {run.reporting_period && ` · ${run.reporting_period}`}
        </p>
        {summary && <p className="founder-library-verdict">{summary}</p>}
        <div className="founder-insight-pairs">
          <Highlights title="What works" items={strengths} />
          <Highlights title="Where to focus" items={improvements} />
          <Highlights
            title="Evidence limits and human judgement"
            items={limitations.slice(0, 3)}
          />
        </div>
        <p>
          <strong>
            {total == null
              ? "Overall score withheld or unavailable"
              : `Saved overall score ${libraryScore(run.score)}/100`}
          </strong>{" "}
          ·{" "}
          {recorded.length
            ? `${recorded.length} criterion records available`
            : "Historic criterion records unavailable"}
          .
        </p>
        <div className="founder-category-meter">
          {categories.map((category) => (
            <a
              key={category.name}
              href={`#${proofId}-${categories.indexOf(category)}`}
            >
              <span>{category.name}</span>
              <strong>
                {number(category.points?.score)} / {category.weight}
              </strong>
              <meter
                min={0}
                max={category.weight}
                value={category.points?.score ?? 0}
                aria-label={
                  category.points?.score == null
                    ? `${category.name} score unavailable`
                    : category.name
                }
              />
            </a>
          ))}
        </div>
      </section>
      {historicReading.length > 0 && !recorded.length && (
        <details>
          <summary>Archived Snapshot observations</summary>
          {historicReading.map((note, i) => (
            <article key={i}>
              <h4>{note.focus}</h4>
              <p>{note.detail}</p>
              <EvidenceCards source={source} evidence={note.evidence} />
            </article>
          ))}
        </details>
      )}
      {result.paid?.designAudit?.independentReview && (
        <details className="founder-category-evidence">
          <summary>Independent visual judgement and audit decisions</summary>
          <p>{result.paid.designAudit.independentReview.verdict}</p>
          <p>
            Physical pages attached for scoring:{" "}
            {result.paid.designAudit.scoringPages?.length}. Audit re-examined
            pages{" "}
            {result.paid.designAudit.reexaminedPages?.join(", ") ||
              "unavailable"}
            .
          </p>
          <p>{result.paid.designAudit.editorial.scoreExplanation}</p>
          {result.paid.designAudit.corrections?.length ? (
            <ul>
              {result.paid.designAudit.corrections.map((c) => (
                <li key={c.id}>
                  {c.id} · {number(c.before)} → {number(c.after)}. {c.reason}
                </li>
              ))}
            </ul>
          ) : (
            <p>The audit recorded no criterion score changes.</p>
          )}
          {!!result.paid.designAudit.resolutions?.length && (
            <ul>
              {result.paid.designAudit.resolutions.map((r, i) => (
                <li key={i}>
                  {r.pillar} · {r.explanation} (pages {r.pages.join(", ")})
                </li>
              ))}
            </ul>
          )}
        </details>
      )}
      {run.framework === "claims" && (
        <ClaimsRegister result={result} source={source} />
      )}
      <section id={proofId} className="founder-category-evidence">
        <h3>Score calculation and criterion evidence</h3>
        <p>
          {result.definition?.scoring ??
            "The complete operational methodology could not be verified for this historical record."}
        </p>
        {categories.map((category, index) => (
          <section id={`${proofId}-${index}`} key={category.name}>
            <header>
              <div>
                <h4>{category.name}</h4>
                <p>
                  {category.points?.coverage ?? 0} criteria scored ·{" "}
                  {category.weight}% weight
                </p>
              </div>
              <strong>
                {number(category.points?.score)} / {category.weight}
              </strong>
            </header>
            {category.finding && <p>{category.finding}</p>}
            {category.section && (
              <p>
                <strong>Improvement</strong> {category.section.action}
              </p>
            )}
            {category.section?.uncertainty && (
              <p>
                <strong>Limits</strong> {category.section.uncertainty}
              </p>
            )}
            {category.exact != null && (
              <p className="founder-formula">
                {category.weight} ×{" "}
                {category.assessed.reduce(
                  (sum, test) => sum + (test.score ?? 0),
                  0,
                )}{" "}
                ÷ (4 × {category.assessed.length}) = {number(category.exact)}{" "}
                weighted points
              </p>
            )}
            {category.points && category.exact === null && (
              <p>
                The category score is saved. The source criterion records needed
                to reconstruct it are incomplete.
              </p>
            )}
            <button
              type="button"
              className="text-link"
              onClick={() => onNote("category", category.name)}
            >
              Add a private category note
            </button>
            {category.tests.map((test) => {
              const definition = category.criteria.find(
                  (c) => c.id === test.id,
                ),
                contribution =
                  includesScore(test) && category.exact != null
                    ? (category.weight * (test.score ?? 0)) /
                      (4 * category.assessed.length)
                    : null;
              return (
                <details
                  className="founder-library-criterion"
                  key={test.id}
                  id={`${proofId}-${test.id}`}
                >
                  <summary>
                    <span>{test.question}</span>{" "}
                    <strong>
                      {test.score === null
                        ? test.status
                          ? "Unscored"
                          : "No saved score"
                        : `${test.score}/4`}
                    </strong>
                  </summary>
                  {definition && (
                    <div>
                      <p>
                        <strong>Evidence expected</strong> {definition.evidence}
                      </p>
                      <ol start={0}>
                        {definition.anchors.map((anchor) => (
                          <li key={anchor}>{anchor.replace(/^\d = /, "")}</li>
                        ))}
                      </ol>
                    </div>
                  )}
                  {test.explanation ? (
                    <>
                      <p>
                        <strong>Recorded judgement</strong> {test.explanation}
                      </p>
                      {contribution != null && (
                        <p>
                          <strong>Contribution</strong> {number(contribution)}{" "}
                          of the {category.weight} category points.
                        </p>
                      )}
                      {test.anchorReason && (
                        <p>
                          <strong>Scoring rationale</strong> {test.anchorReason}
                        </p>
                      )}
                      {!!test.evidence.length && (
                        <EvidenceCards
                          source={source}
                          evidence={test.evidence}
                        />
                      )}
                      {test.pages.map((page) => (
                        <details key={page} className="founder-page-evidence">
                          <summary>Visual evidence on page {page}</summary>
                          {observations.find(
                            (observation) => observation.page === page,
                          )?.description && (
                            <p>
                              {
                                observations.find(
                                  (observation) => observation.page === page,
                                )!.description
                              }
                            </p>
                          )}
                          {source && (
                            <a href={source(page)}>Open PDF page {page} →</a>
                          )}
                          {run.source &&
                            run.owned &&
                            run.pixels &&
                            run.run !== run.review && (
                              // The image endpoint verifies source permission and logs the access.
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                loading="lazy"
                                decoding="async"
                                src={`/api/founder/assessments/${run.run}/pages/${page}`}
                                alt={`Physical PDF page ${page}`}
                              />
                            )}
                        </details>
                      ))}
                      {!!test.gaps.length && (
                        <Highlights
                          title="Limitations and evidence gaps"
                          items={test.gaps}
                        />
                      )}
                      {test.confidence && (
                        <p>Recorded confidence · {test.confidence}</p>
                      )}
                      {test.improvement && (
                        <p>
                          <strong>Improvement</strong> {test.improvement}
                        </p>
                      )}
                      <button
                        type="button"
                        className="text-link"
                        onClick={() => onNote("criterion", test.id)}
                      >
                        Add a private criterion note
                      </button>
                    </>
                  ) : (
                    <p>
                      The original criterion judgement and supporting rationale
                      were unavailable in this saved result.
                    </p>
                  )}
                </details>
              );
            })}
          </section>
        ))}
      </section>
    </>
  );
}

function Highlights({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <h4>{title}</h4>
      {items.length ? (
        <ul>
          {items.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ul>
      ) : (
        <p>No separate finding was recorded.</p>
      )}
    </div>
  );
}

function ClaimsRegister({
  result,
  source,
}: {
  result: FounderAssessmentResult;
  source?: (page: number) => string;
}) {
  return (
    <details className="founder-claims">
      <summary>Material claims and supporting evidence</summary>
      <p>
        Claims are assessed against the evidence in the report. Insufficient
        support in the publication leaves the underlying impact unverified.
      </p>
      {result.paid?.claimAnalysis?.map((row, i) => (
        <article key={i}>
          <EvidenceCards evidence={[row.claim]} source={source} />
          <h4>
            {row.adequacy === "contradicted"
              ? "Contradictory evidence within the report"
              : `Support in the report · ${row.adequacy}`}
          </h4>
          <p>Related criteria {row.criterionIds.join(", ")}</p>
          <p>
            <strong>Proportionality</strong> {row.proportionality}
          </p>
          <EvidenceCards evidence={row.support} source={source} />
          <p>
            <strong>Qualifications</strong> {row.limitation}
          </p>
          <p>
            <strong>Suggested revision</strong> {row.suggestion}
          </p>
        </article>
      ))}
      {result.claims?.map((claim) => (
        <article key={claim.id}>
          <EvidenceCards
            evidence={[{ page: claim.page, quote: claim.text }]}
            source={source}
          />
          <p>
            {claim.classification} · Evidence {claim.adequacy} · Overstatement
            risk {claim.exaggerationRisk}
          </p>
          <EvidenceCards evidence={claim.evidence} source={source} />
          {!!claim.assumptions.length && (
            <Highlights title="Assumptions" items={claim.assumptions} />
          )}
          {claim.defensibleWording && (
            <p>
              <strong>Supported wording</strong> {claim.defensibleWording}
            </p>
          )}
          {(() => {
            const related = assessmentInsight(result, "claims").recorded.filter(
              (test) => test.claims.includes(claim.id),
            );
            return related.length ? (
              <ul>
                {related.map((test) => (
                  <li key={test.id}>
                    {test.question} · {number(test.score)}/4 ·{" "}
                    {test.explanation}
                  </li>
                ))}
              </ul>
            ) : (
              <p>No criterion-level link was retained for this claim.</p>
            );
          })()}
        </article>
      ))}
      {!result.claims?.length && !result.paid?.claimAnalysis?.length && (
        <p>
          The original claim-by-claim register was unavailable. The individual
          criteria retain the evidence shown below.
        </p>
      )}
    </details>
  );
}

export function MeetingPreparation({
  run,
  result,
  source,
  openCriterion,
}: {
  run: LibraryRun;
  result: FounderAssessmentResult;
  source?: (page: number) => string;
  openCriterion: (id: string) => void;
}) {
  const view = assessmentInsight(result, run.framework);
  const attention = view.recorded
    .filter(
      (test) =>
        test.status === "unassessable" ||
        test.score === 0 ||
        test.score === 1 ||
        test.confidence === "low",
    )
    .slice(0, 3);
  const example =
    attention[0] ??
    view.recorded.find((test) => test.evidence.length || test.pages.length);
  const opportunities = view.opportunities.slice(0, 3);
  return (
    <section className="founder-meeting">
      <header>
        <h3>Meeting preparation</h3>
        <p>
          {run.organisation || run.title} ·{" "}
          {run.score == null
            ? "Overall score unavailable"
            : `${libraryScore(run.score)}/100`}
        </p>
      </header>
      {view.summary && <p>{view.summary}</p>}
      <Highlights title="What to recognise" items={view.strengths} />
      <Highlights
        title="Priority improvements"
        items={opportunities.map(
          (action) => `${action.title} · ${action.detail}`,
        )}
      />
      {example && (
        <article>
          <h4>Evidence to discuss</h4>
          <p>
            {example.question} ·{" "}
            {example.status === "unassessable"
              ? "Unassessable"
              : `${number(example.score)}/4`}
          </p>
          <p>{example.explanation}</p>
          <EvidenceCards
            source={source}
            evidence={example.evidence.slice(0, 1)}
          />
          <button
            className="text-link"
            onClick={() => openCriterion(example.id)}
          >
            Open supporting criterion →
          </button>
        </article>
      )}
      <h4>Questions for the organisation</h4>
      {attention.length ? (
        <ul>
          {attention.map((test) => (
            <li key={test.id}>
              {test.question} — {test.gaps[0] ?? test.explanation} What
              additional evidence or context would you want the reviewer to
              consider?
            </li>
          ))}
        </ul>
      ) : (
        <p>
          Which finding best reflects the reader experience, and which warrants
          a closer look at the source?
        </p>
      )}
      <Highlights
        title="Where the result could change"
        items={view.limitations.slice(0, 3)}
      />
      <ol
        className="founder-meeting-agenda"
        aria-label="Suggested 30-minute agenda"
      >
        <li>
          <strong>5 minutes</strong> Confirm the report’s audience and what the
          organisation wants readers to take away.
        </li>
        <li>
          <strong>15 minutes</strong> Discuss the saved examples and any
          evidence that might change a judgement.
        </li>
        <li>
          <strong>10 minutes</strong> Select a practical next step and agree
          what stronger evidence would look like.
        </li>
      </ol>
      {run.framework === "excellence" && (
        <a href="/social-impact-excellence">
          Explore the Social Impact Excellence maturity journey →
        </a>
      )}
    </section>
  );
}
