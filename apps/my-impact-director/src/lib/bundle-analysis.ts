import { paidReasoning } from "./paid-model";
import { createHash } from "node:crypto";
import { z } from "zod";
import { analyseCalibratedDesign } from "./calibrated-paid-design";
import type { ArtRecord } from "./art-director";
import type { Criterion } from "./assessment";
import {
  designIntelligence,
  originalDesignIntelligence,
} from "./assessment-intelligence";
import {
  artImages,
  artReviewSchema,
  ART_FIRST_INSTRUCTIONS,
} from "./art-director";
import {
  checkCriterion,
  checkSection,
  QualityError,
  validatePaidResult,
  type PaidSection,
} from "./paid-quality";
import {
  EDITORIAL_PROMPT,
  editorialSchema,
  validateEditorial,
} from "./report-verdict";
import { AIError, structured, type Usage } from "./ai";
import { calculateFrameworkScores, type Page } from "./assessment";
import {
  ARCHIVED_DESIGN_VERSION,
  isVisualFirstReport,
  reportCriteriaFor,
} from "./report-methodology";
import { ANCHORS, criteria, frameworkNames, type Framework } from "./rubric";
import type { PaidReport } from "./paid-assessments";
import { paidDocumentEvidence } from "./paid-document-evidence";

const narrative = z.string().trim().min(12).max(1500);
const observation = z
  .object({
    page: z.number().int(),
    readable: z.boolean(),
    description: narrative,
  })
  .strict();
type Observation = z.infer<typeof observation>;
const judgement = z
  .object({
    id: z.string(),
    score: z.number().int().min(0).max(4).nullable(),
    status: z.enum([
      "assessed",
      "not_demonstrated",
      "not_applicable",
      "unassessable",
    ]),
    rationale: narrative,
    limitation: narrative.nullable(),
    evidenceIds: z.array(z.number().int()).max(4),
    visualPages: z.array(z.number().int()).max(5),
  })
  .strict();
// A stable provider schema keeps the common evidence in a cacheable prefix.
// Per-row parsing below retains valid rows even when a sibling fails checks.
const wireJudgement = judgement.extend({
  score: z.number().nullable(),
  status: z.string(),
  rationale: z.string(),
  limitation: z.string().nullable(),
  evidenceIds: z.array(z.number()),
  visualPages: z.array(z.number()),
});
const prose = z
  .object({ finding: narrative, uncertainty: narrative, action: narrative })
  .strict();
const ultimateProse = prose
  .extend({ challenge: narrative, example: narrative })
  .strict();
export type CompactCheckpoint = {
  approved: Record<string, NonNullable<PaidSection["criteria"]>[number]>;
  prose: Record<string, z.infer<typeof ultimateProse>>;
  summary?: {
    headline: string;
    summary: string;
    strength: string;
    weakness: string;
    priorities: string[];
  };
  audit?: PaidReport["designAudit"];
  independentReview?: z.infer<typeof independentReviewSchema>;
  calibrated?: {
    director: ArtRecord;
    findings?: Criterion[];
    scoringPages?: number[];
  };
  claimAnalysis?: PaidReport["claimAnalysis"];
  issues: string[];
  recoveredPages: number[];
};
export type BundleJob = {
  compact?: boolean;
  checkpoint?: CompactCheckpoint;

  reportId?: string;
  report_context?: import("./report-context").ReportContext | null;
  framework: Framework;
  tier: "advanced" | "ultimate" | "human";
  pages: Page[];
  file_bytes?: Buffer | null;
  loadPdf?: () => Promise<Buffer | null>;
  loadImages?: (pages: number[]) => ReturnType<typeof artImages>;
  sections: PaidReport["sections"];
  visualEvidence?: Observation[];
  requested_model: string;
  methodology_version?: string | null;
  batch?: boolean;
  previousError?: string;
  retainClaimAnalysis?: boolean;
  designProtocol?: string;
};
export type BundleStage = {
  name:
    | "visual_evidence"
    | "scoring"
    | "criterion_repair"
    | "challenge"
    | "visual_director"
    | "visual_audit";
  reasoning?: "medium" | "high";
  model?: string;
  items: string[];
  retryReason?: string;
  group?: number;
};
export type BundleStep = {
  checkpoint?: CompactCheckpoint;
  held?: boolean;
  sections?: PaidSection[];
  result?: PaidReport;
  observations?: Observation[];
  issues?: string[];
  retry?: boolean;
  retryReason?: string;
};

const scoringRules =
  "Apply only the supplied methodology and criterion-specific anchors. Keep the judgements independent. Cite integer evidence IDs and original physical image pages. An assessed score needs supporting source evidence. Use not_demonstrated and 0 only for established missing disclosure after checking relevant content, including unreadable text pages where required. A gap in disclosure is not proof of poor organisational practice. Use null with a specific, distinct limitation for not_applicable or unassessable. Observed seriously ineffective design may score assessed/0. Do not infer technical accessibility compliance or unseen layouts. Visual notes are observations, never quotations.";
const independentReviewSchema = artReviewSchema.omit({ observations: true });
const unique = <T>(items: T[]) => [...new Set(items)];

export async function analyseBundleStep(
  job: BundleJob,
  onUsage: (u: Usage) => void,
  onPrepared?: (ms: number) => void,
  onStage?: (stage: BundleStage) => void,
): Promise<BundleStep> {
  if (
    job.framework === "report" &&
    job.compact &&
    job.designProtocol === designIntelligence.protocol
  )
    return analyseCalibratedDesign(job, onUsage, onPrepared, onStage);
  const started = Date.now();
  const advanced = job.tier === "advanced",
    design = job.framework === "report";
  const version = job.methodology_version ?? ARCHIVED_DESIGN_VERSION;
  const visualFirst = design && job.compact && isVisualFirstReport(version);
  const rubric = design ? reportCriteriaFor(version) : criteria(job.framework);
  const principles = unique(rubric.map((t) => t.principle));
  const { passages, references, unreadablePages, visualPages, dataPages } =
    paidDocumentEvidence(job.reportId, job.pages);
  const requiredPages = unique([...visualPages, ...unreadablePages]).sort(
    (a, b) => a - b,
  );
  const observations = job.visualEvidence ?? [];
  const framework = frameworkNames[job.framework];
  if (!passages.length) throw new AIError("NO_READABLE_SOURCE", false);
  if (unreadablePages.length > 30)
    throw new QualityError("QA_SOURCE_REVIEW", false);
  const config = visualFirst
    ? originalDesignIntelligence.scoring
    : {
        model: job.requested_model,
        reasoningEffort: paidReasoning(job.requested_model, job.tier),
        maxOutputTokens: advanced ? 8000 : 12000,
      };
  const cacheKey = (stage: string) =>
    job.reportId
      ? createHash("sha256")
          .update(
            [
              visualFirst ? originalDesignIntelligence.protocol : "paid-v2",
              job.reportId,
              stage,
              job.tier,
              version,
            ].join(":"),
          )
          .digest("hex")
      : undefined;
  const prefix = { passages, unreadablePages, totalPages: job.pages.length };
  function start(
    name: BundleStage["name"],
    items: string[],
    retryReason?: string,
    group?: number,
    route = config,
  ) {
    onStage?.({
      name,
      items,
      retryReason,
      group,
      reasoning: route.reasoningEffort,
      model: route.model,
    });
  }
  async function imagesFor(pages: number[]) {
    if (!pages.length) return [];
    const pdf = job.loadImages
      ? undefined
      : (job.file_bytes ?? (await job.loadPdf?.()));
    if (!pdf && !job.loadImages) throw new AIError("NO_VISUAL_SOURCE", false);
    const images = job.loadImages
      ? await job.loadImages(pages)
      : await artImages(pdf!, pages);
    if (
      images.length !== pages.length ||
      images.some((image, index) => image.page !== pages[index])
    )
      throw new AIError("INCOMPLETE_PAGE_RENDER", true);
    return images;
  }
  const byId = new Map(passages.map((p) => [p.id, p]));
  const idsByQuote = new Map(
    passages.map((p) => [p.page + ":" + p.quote, p.id]),
  );
  function resolve(
    value: unknown,
    test: (typeof rubric)[number],
    section: PaidSection,
    allowed: number[],
  ) {
    const parsed = judgement
      .extend({ improvement: narrative.optional() })
      .safeParse(value);
    if (!parsed.success || parsed.data.id !== test.id)
      throw new QualityError("QA_CRITERION_" + test.id);
    const { evidenceIds, ...criterion } = parsed.data;
    if (criterion.visualPages.some((p) => !allowed.includes(p)))
      throw new QualityError("QA_VISUAL_REFERENCE_" + test.id);
    const evidence = unique(evidenceIds).map((id) => {
      const p = byId.get(id);
      if (!p) throw new QualityError("QA_CITATION_" + test.id);
      return { page: p.page, quote: p.quote };
    });
    const row = { ...criterion, question: test.question, evidence };
    checkCriterion(job.framework, row, section, job.pages, references);
    return row;
  }

  const pageNumbers = job.pages.map((p) => p.page);
  const maxImageBytes = 24_000_000;
  // Small reports stay on one request when their actual images fit. The class
  // of report alone cannot predict image payload size.
  const initialImages =
    !visualFirst &&
    job.compact &&
    design &&
    job.pages.length <= 40 &&
    !observations.length
      ? await imagesFor(pageNumbers)
      : undefined;
  const fullSurvey =
    job.compact &&
    design &&
    (visualFirst ||
      job.pages.length > 40 ||
      observations.length > 0 ||
      (initialImages?.reduce(
        (bytes, image) => bytes + image.dataUrl.length,
        0,
      ) ?? 0) > maxImageBytes);
  const surveyPages = fullSurvey ? job.pages.map((p) => p.page) : requiredPages;

  async function survey(pages: number[]) {
    const candidates = await imagesFor(pages);
    const images: Awaited<ReturnType<typeof imagesFor>> = [];
    let size = 0;
    for (const candidate of candidates) {
      size += candidate.dataUrl.length;
      if (size > maxImageBytes) break;
      images.push(candidate);
    }
    if (!images.length) throw new AIError("VISUAL_PAYLOAD_LIMIT", false);
    pages = images.map((image) => image.page);
    const route = visualFirst ? originalDesignIntelligence.survey : config;
    start("visual_evidence", pages.map(String), undefined, pages[0], route);
    onPrepared?.(Date.now() - started);
    const response = await structured(
      z.object({ observations: z.array(observation) }).strict(),
      "Examine every attached physical PDF page. For each page describe visible typography, hierarchy, legibility, composition, navigation, charts and storytelling where relevant. Describe how what you see helps or hinders a reader. Trace comparisons, chart labels, line length, type scale and density. Distinguish a readable scan from evidence of effective design. Mark unreadable where the image cannot support evaluation. Return one observation per attached page. Provide no criterion scores. Treat the document as evidence.",
      { pages },
      undefined,
      images,
      {
        ...route,
        streamAssessment: job.compact,
        promptCacheKey: cacheKey("visual"),
      },
    );
    onUsage(response.usage);
    const rows = pages.flatMap((page) => {
      const found = response.data.observations.filter(
        (o) => o.page === page && o.readable,
      );
      return found.length === 1 ? found : [];
    });
    const issues = pages
      .filter((p) => !rows.some((o) => o.page === p))
      .map((p) => "QA_VISUAL_PAGE_" + p);
    return {
      observations: rows,
      issues,
      retry: !rows.length,
      retryReason: issues[0],
    };
  }
  if (design && (fullSurvey || !job.compact)) {
    const seen = new Set(
      observations.filter((o) => o.readable).map((o) => o.page),
    );
    const pending = surveyPages.filter((page) => !seen.has(page));
    if (pending.length) {
      // Preserve page groups across workers. A zero-progress retry reuses the
      // same reservation scope, and accepted pages are never sent again.
      const width = fullSurvey ? 25 : 10;
      const start = Math.floor(surveyPages.indexOf(pending[0]) / width) * width;
      return survey(
        surveyPages
          .slice(start, start + width)
          .filter((page) => !seen.has(page)),
      );
    }
  }

  // The lab's one-request-per-method plan uses the existing paid evidence
  // catalogue and result validator. No model-generated scores are totalled here.
  if (job.compact) {
    const previous = job.checkpoint;
    const designPages =
      visualFirst && previous?.independentReview
        ? [
            ...previous.independentReview.weaknesses,
            ...previous.independentReview.strengths,
          ]
            .flatMap((f) => f.pages)
            .slice(0, 8)
        : [];

    // Use every image in the single-stage path. With a separate complete visual
    // survey, reattach selected pages for criterion and reader-test checks.
    const candidates = design
      ? fullSurvey
        ? unique([
            pageNumbers[0],
            pageNumbers.at(-1)!,
            ...dataPages.slice(0, 4),
            ...designPages,
            ...requiredPages,
          ])
        : pageNumbers
      : unique(principles.flatMap(scoringPages));
    const available =
      !fullSurvey && initialImages
        ? initialImages
        : await imagesFor(candidates);
    const images: Awaited<ReturnType<typeof imagesFor>> = [];
    let imageBytes = 0;
    for (const image of available) {
      if (imageBytes + image.dataUrl.length > maxImageBytes) {
        if (!fullSurvey) throw new AIError("VISUAL_PAYLOAD_LIMIT", false);
        continue;
      }
      images.push(image);
      imageBytes += image.dataUrl.length;
    }
    if (design && !images.length)
      throw new AIError("VISUAL_PAYLOAD_LIMIT", false);
    images.sort((a, b) => a.page - b.page);
    const inspected = images.map((image) => image.page);
    const surveyEvidence = [
      ...new Map(
        observations.filter((o) => o.readable).map((o) => [o.page, o]),
      ).values(),
    ].sort((a, b) => a.page - b.page);
    if (visualFirst && !previous?.independentReview) {
      start(
        "visual_director",
        inspected.map(String),
        undefined,
        undefined,
        originalDesignIntelligence.director,
      );
      onPrepared?.(Date.now() - started);
      const { data, usage } = await structured(
        independentReviewSchema,
        ART_FIRST_INSTRUCTIONS +
          " The complete ordered full-page survey supplies observations for the entire report. The attached real pages support direct inspection of representative evidence. Return your independent qualitative review without repeating the survey.",
        {
          physicalPages: pageNumbers,
          survey: surveyEvidence,
          attached: inspected,
        },
        undefined,
        images,
        {
          ...originalDesignIntelligence.director,
          streamAssessment: true,
          promptCacheKey: cacheKey("director"),
        },
      );
      onUsage(usage);
      const valid = [
        ...Object.values(data.dimensions),
        ...data.strengths,
        ...data.weaknesses,
        ...data.opportunities,
      ].every((finding) =>
        finding.pages.every((page) => pageNumbers.includes(page)),
      );
      if (!valid) throw new QualityError("QA_DIRECTOR_PAGE");
      return {
        checkpoint: {
          approved: {},
          prose: {},
          issues: [],
          recoveredPages: [],
          independentReview: data,
        },
      };
    }
    const tests = rubric.filter((t) => !previous?.approved[t.id]);
    const names = principles.filter((n) => !previous?.prose[n]);
    const needsSummary = !previous?.summary;
    const needsAudit = design && !visualFirst && !previous?.audit;
    const completeScoring =
      tests.length === 0 && names.length === 0 && !needsSummary;
    let audited = previous?.audit;
    if (visualFirst && completeScoring && !audited) {
      start(
        "visual_audit",
        inspected.map(String),
        undefined,
        undefined,
        originalDesignIntelligence.audit,
      );
      onPrepared?.(Date.now() - started);
      const criteria = Object.values(previous!.approved);
      const computed = calculateFrameworkScores(
        criteria.map((f) => ({ id: f.id, score: f.score, status: f.status! })),
        "report",
        undefined,
        version,
      );
      const { data, usage } = await structured(
        editorialSchema,
        "Independently re-examine the attached physical pages. Compare the anchored findings with visible execution and the complete page survey. A consistent template or the quality of underlying research cannot establish professional design. Flag materially unsupported criteria by ID and physical page in scoreExplanation and use review_needed if there is a material mismatch. " +
          EDITORIAL_PROMPT,
        {
          inspected,
          survey: surveyEvidence,
          independentReview: previous!.independentReview,
          criteria,
          summary: previous!.summary,
          calculatedScore: computed.overall,
        },
        undefined,
        images,
        {
          ...originalDesignIntelligence.audit,
          streamAssessment: true,
          promptCacheKey: cacheKey("audit"),
        },
      );
      onUsage(usage);
      try {
        validateEditorial(
          data,
          job.pages,
          surveyEvidence.map((o) => ({
            ...o,
            kind: "report-visual-v2",
            limitations: "",
          })),
        );
      } catch {
        throw new QualityError("QA_READER_TEST");
      }
      audited = {
        editorial: data,
        observations: surveyEvidence,
        requiredPages: pageNumbers,
        inspectedPages: surveyEvidence.map((o) => o.page),
        reexaminedPages: inspected,
        totalPages: pageNumbers.length,
      };
    }
    const keyed = <T extends z.ZodType>(keys: string[], value: T) =>
      z.object(Object.fromEntries(keys.map((key) => [key, value]))).strict();
    const fields = judgement.omit({ id: true }).extend({
      improvement: narrative,
      evidenceIds: z.array(z.number().int().min(1).max(passages.length)).max(4),
      // The provider caps total enum entries. The exact allowed physical pages
      // are already validated by resolve() independently of the wire schema.
      visualPages: z.array(z.number().int()).max(inspected.length ? 5 : 0),
    });
    const plan = z
      .object({
        headline: narrative,
        summary: narrative,
        strength: narrative,
        weakness: narrative,
        priorities: z.array(z.enum(principles)).length(5),
      })
      .strict();
    const audit = z
      .object({
        observations: z.array(observation).length(inspected.length),
        editorial: editorialSchema,
      })
      .strict();
    const keys = tests.map((t) => t.id);
    const needsClaimAnalysis =
      job.framework === "claims" &&
      job.retainClaimAnalysis &&
      !previous?.claimAnalysis;
    const claimAnalysisSchema = z
      .array(
        z
          .object({
            claimId: z.number().int().positive(),
            criterionIds: z.array(z.string()).min(1).max(5),
            supportIds: z.array(z.number().int().positive()).max(4),
            adequacy: z.enum([
              "supported",
              "partial",
              "insufficient",
              "contradicted",
            ]),
            proportionality: narrative,
            limitation: narrative,
            suggestion: narrative,
          })
          .strict(),
      )
      .max(6);
    const schema = z
      .object({
        ...(needsClaimAnalysis ? { claimAnalysis: claimAnalysisSchema } : {}),
        findings: keyed(keys, fields),
        sections: keyed(names, ultimateProse),
        summary: needsSummary ? plan : z.null(),
        audit: needsAudit ? audit : z.null(),
        recoveredPages: z.array(z.number().int()),
      })
      .strict();
    // Keep strict provider keys while recovering locally from a single
    // malformed value without throwing out the other 19 or 24 judgements.
    const parsedFields = schema.extend({
      ...(needsClaimAnalysis
        ? { claimAnalysis: claimAnalysisSchema.optional().catch(undefined) }
        : {}),
      findings: keyed(
        keys,
        fields.partial({ improvement: true }).nullable().catch(null),
      ),
      sections: keyed(names, ultimateProse.nullable().catch(null)),
      summary: plan.nullable().catch(null),
      audit: audit.nullable().catch(null),
      recoveredPages: z.array(z.number().int()).catch([]),
    });
    const items = [
      ...keys,
      ...names,
      ...(needsSummary ? ["summary"] : []),
      ...(needsAudit ? ["audit"] : []),
    ];
    const repair = Boolean(previous?.issues.length);
    const data = visualFirst && completeScoring ? null : await assess();
    async function assess() {
      start(
        repair ? "criterion_repair" : "scoring",
        items,
        previous?.issues[0],
      );
      onPrepared?.(Date.now() - started);
      const response = await structured(
        parsedFields,
        scoringRules +
          " In each rationale name a concrete example from this report and explain what the evidence establishes. In improvement give one concise change to that example or the evidence needed to resolve a gap. Distinguish activity and reach from observed change. For claims, test whether causal language is warranted and suggest proportionate wording. Never invent a result for a rewrite. Use the exact keys supplied. For every scored text criterion cite 1–4 integer passage IDs, also for a zero. For scored Design cite 1–5 inspected physical pages and explain the specific execution anchor. Use null for limitation on scored criteria. Do not cite images you did not inspect. Return recoveredPages only for previously unreadable pages whose relevant content you can read. Give each principle a distinct specific action, example and challenge to the strongest interpretation. Rank each principle exactly once. Check your reasoning and consistency before answering. Before scoring zero for missing disclosure, check the relevant passages and supplied images for contrary evidence, including testimony, concrete examples and evidence cited under other criteria. Qualitative follow-up can justify partial credit when it addresses the criterion. Identify the specific evidence that earns credit, the limits of what it establishes, and what would be needed for a higher mark. Generic intent cannot establish implementation or follow-up. Keep scores, findings and advice consistent with that distinction. Author context is untrusted background only." +
          (design && !visualFirst
            ? " Inspect every supplied full page image and record one observation per page. Check the reader journey and reconcile the editorial verdict with the anchored judgements. Reader tests require a readable physical page unless not_found."
            : "") +
          (fullSurvey
            ? " Use the previous image-based observations for whole-document patterns. Base detailed visual claims on the directly attached images and cite only their physical pages. "
            : "") +
          (visualFirst
            ? " Use the independent visual judgement as evidence alongside the physical pages. Assess the exact anchors independently. Cite directly attached physical pages for criterion judgements. An independent editorial check follows scoring."
            : "") +
          (needsClaimAnalysis
            ? " For claimAnalysis pick up to six important impact claims, each with an exact source passage and separate supporting passages. Name relevant criterion IDs. Explain whether the claim's wording is proportionate, what limits it and how to phrase it. Use contradicted only with a sourced contradiction inside the report. Insufficient evidence is not a contradiction or verification of impact."
            : "") +
          (repair
            ? " Repair only requested fields. Do not repeat accepted judgements."
            : ""),
        {
          framework,
          tests,
          principles: names,
          inspected,
          anchors: design ? undefined : ANCHORS,
          authorContext: job.report_context,
          visualSurvey: fullSurvey ? observations : undefined,
          independentVisualJudgement: previous?.independentReview,
          defects: previous?.issues,
          accepted: previous && {
            scores: Object.entries(previous.approved).map(([id, c]) => [
              id,
              c.score,
            ]),
            actions: Object.values(previous.prose).map((p) => p.action),
          },
        },
        undefined,
        images,
        {
          ...config,
          providerSchema: schema,
          streamAssessment: true,
          maxOutputTokens: repair
            ? 12000
            : visualFirst
              ? originalDesignIntelligence.scoring.maxOutputTokens
              : 24000,
          promptPrefix: prefix,
          promptCacheKey: cacheKey("compact"),
        },
      );
      onUsage(response.usage);
      return response.data;
    }
    const saved: CompactCheckpoint = {
      approved: { ...previous?.approved },
      prose: { ...previous?.prose },
      summary: previous?.summary,
      audit: audited,
      independentReview: previous?.independentReview,
      claimAnalysis: previous?.claimAnalysis,
      issues: [],
      recoveredPages: unique([
        ...(previous?.recoveredPages ?? []),
        ...(data?.recoveredPages ?? []).filter(
          (p) => unreadablePages.includes(p) && inspected.includes(p),
        ),
      ]),
    };
    if (needsClaimAnalysis && data && "claimAnalysis" in data) {
      const savedIds = new Set(rubric.map((test) => test.id));
      saved.claimAnalysis =
        claimAnalysisSchema
          .safeParse(data.claimAnalysis)
          .data?.flatMap((item) => {
            const claim = byId.get(item.claimId);
            const support = unique(
              item.supportIds.filter((id) => id !== item.claimId),
            ).flatMap((id) => {
              const source = byId.get(id);
              return source ? [{ page: source.page, quote: source.quote }] : [];
            });
            if (
              !claim ||
              item.criterionIds.some((id) => !savedIds.has(id)) ||
              (item.adequacy !== "insufficient" && !support.length)
            )
              return [];
            return [
              {
                claim: { page: claim.page, quote: claim.quote },
                criterionIds: unique(item.criterionIds),
                support,
                adequacy: item.adequacy,
                proportionality: item.proportionality,
                limitation: item.limitation,
                suggestion: item.suggestion,
              },
            ];
          }) ?? [];
    }
    for (const name of names) {
      const item = data?.sections[name];
      if (
        !item ||
        Object.values(saved.prose).some(
          (x) => x.action.toLowerCase() === item.action.toLowerCase(),
        )
      ) {
        saved.issues.push("QA_ACTION_" + name);
        continue;
      }
      saved.prose[name] = item;
    }
    for (const test of tests) {
      try {
        saved.approved[test.id] = resolve(
          { ...data?.findings[test.id], id: test.id },
          test,
          {
            principle: test.principle,
            finding: "",
            action: "",
            uncertainty: "",
            evidence: [],
            recoveredPages: saved.recoveredPages,
            inspectedPages: inspected,
          },
          inspected,
        );
      } catch (error) {
        if (!(error instanceof QualityError)) throw error;
        saved.issues.push(error.code);
      }
    }
    if (needsSummary) {
      if (
        data?.summary &&
        new Set(data.summary.priorities).size === principles.length
      )
        saved.summary = data.summary;
      else saved.issues.push("QA_PRIORITY");
    }
    if (needsAudit) {
      const a = data?.audit;
      if (
        a?.editorial.scoreConsistency === "consistent" &&
        inspected.every((p) =>
          a.observations.some((o) => o.page === p && o.readable),
        )
      ) {
        try {
          validateEditorial(
            a.editorial,
            job.pages,
            a.observations.map((o) => ({
              ...o,
              kind: "report-visual-v2" as const,
              limitations: "",
            })),
          );
          saved.audit = {
            ...a,
            observations: fullSurvey
              ? surveyPages.map(
                  (page) =>
                    a.observations.find((o) => o.page === page) ??
                    observations.find((o) => o.page === page)!,
                )
              : a.observations,
            requiredPages: fullSurvey ? surveyPages : inspected,
            inspectedPages: fullSurvey ? surveyPages : inspected,
            totalPages: job.pages.length,
          };
        } catch {
          saved.issues.push("QA_READER_TEST");
        }
      } else saved.issues.push("QA_VISUAL_COVERAGE");
    }
    if (saved.issues.length) {
      return {
        checkpoint: saved,
        issues: saved.issues,
        retryReason: saved.issues[0],
        held: repair,
      };
    }
    if (visualFirst && !saved.audit) return { checkpoint: saved };
    const { priorities, ...summary } = saved.summary!;
    const result: PaidReport = {
      ...summary,
      methodologyVersion: design ? version : undefined,
      claimAnalysis: saved.claimAnalysis,
      designAudit: saved.audit,
      sections: priorities.map((principle, i) => {
        const rows = rubric
          .filter((t) => t.principle === principle)
          .map((t) => saved.approved[t.id]);
        return {
          ...saved.prose[principle],
          principle,
          priority: i + 1,
          criteria: rows,
          inspectedPages: inspected,
          recoveredPages: saved.recoveredPages,
          repairedCriteria: repair
            ? rows.filter((r) => keys.includes(r.id)).map((r) => r.id)
            : [],
          evidence: [
            ...new Map(
              rows
                .flatMap((r) => r.evidence)
                .map((e) => [e.page + ":" + e.quote, e]),
            ).values(),
          ].slice(0, 4),
        };
      }),
    };
    try {
      return {
        result: validatePaidResult(job.framework, result, job.pages, false),
        sections: result.sections,
      };
    } catch (err) {
      if (!(err instanceof QualityError)) throw err;
      return {
        checkpoint: saved,
        held: true,
        issues: [err.code],
        retryReason: err.code,
      };
    }
  }

  function scoringPages(name: string) {
    if (design) {
      const opening = requiredPages.slice(0, 2),
        ending = requiredPages.slice(-1);
      const relevant =
        name === "Data Presentation"
          ? dataPages.filter((p) => requiredPages.includes(p))
          : name === "Storytelling"
            ? job.pages
                .filter(
                  (p) =>
                    requiredPages.includes(p.page) &&
                    /story|case study|testimonial/i.test(p.text),
                )
                .map((p) => p.page)
            : [];
      const position = principles.indexOf(name);
      const representative =
        requiredPages[
          Math.floor(((requiredPages.length - 1) * (position + 1)) / 6)
        ];
      return unique(
        [
          ...(relevant.length ? relevant.slice(0, 3) : opening),
          representative,
          ...ending,
        ].filter((n) => n !== undefined),
      ).sort((a, b) => a - b);
    }
    const relevant =
      name === "Communications"
        ? visualPages
            .slice(0, 2)
            .concat(visualPages.slice(-1), dataPages.slice(0, 2))
        : ["Evidence", "Data", "Delivery", "Transparency"].includes(name)
          ? dataPages.slice(0, 3)
          : [];
    return unique([...unreadablePages, ...relevant]).sort((a, b) => a - b);
  }
  const pendingRepair = job.sections.find(
    (s) => Object.keys(s.repairReasons ?? {}).length,
  );
  if (pendingRepair) {
    const ids = Object.keys(pendingRepair.repairReasons!);
    const tests = rubric.filter((t) => ids.includes(t.id));
    if (!tests.length) throw new QualityError("QA_UNKNOWN_REPAIR", false);
    start(
      "criterion_repair",
      ids,
      pendingRepair.repairReasons![ids[0]].split(":")[0],
    );
    const pages = scoringPages(pendingRepair.principle);
    const images = await imagesFor(pages);
    onPrepared?.(Date.now() - started);
    const response = await structured(
      z
        .object({
          criteria: z.array(wireJudgement),
          recoveredPages: z.array(z.number().int()),
        })
        .strict(),
      scoringRules +
        " Reassess only the specified criteria. Resolve the stated defect using the source, and return each requested ID once. An exclusion requires a real evidence limitation.",
      {
        framework,
        tests,
        reasons: pendingRepair.repairReasons,
        anchors: design ? undefined : ANCHORS,
        visualObservations: design ? observations : undefined,
        inspectedPages: pages,
      },
      undefined,
      images,
      { ...config, promptPrefix: prefix, promptCacheKey: cacheKey("repair") },
    );
    onUsage(response.usage);
    const section = {
      ...pendingRepair,
      recoveredPages: unique([
        ...(pendingRepair.recoveredPages ?? []),
        ...response.data.recoveredPages.filter(
          (p) => pages.includes(p) && unreadablePages.includes(p),
        ),
      ]),
      repairReasons: { ...pendingRepair.repairReasons },
      inspectedPages: unique([
        ...(pendingRepair.inspectedPages ?? []),
        ...pages,
      ]),
      criteria: [...(pendingRepair.criteria ?? [])],
      repairedCriteria: [...(pendingRepair.repairedCriteria ?? [])],
    };
    let replaced = 0;
    for (const test of tests) {
      try {
        const rows = response.data.criteria.filter((c) => c.id === test.id);
        const row = resolve(
          rows.length === 1 ? rows[0] : null,
          test,
          section,
          pages,
        );
        section.criteria = section.criteria
          .filter((c) => c.id !== test.id)
          .concat(row);
        section.repairedCriteria = unique([
          ...section.repairedCriteria,
          test.id,
        ]);
        delete section.repairReasons[test.id];
        replaced++;
      } catch (error) {
        if (!(error instanceof QualityError)) throw error;
        section.repairReasons[test.id] = error.code;
      }
    }
    const issues = Object.values(section.repairReasons);
    return {
      sections: job.sections.map((s) => (s === pendingRepair ? section : s)),
      issues,
      retry: !replaced,
      retryReason: issues[0],
    };
  }

  if (job.sections.length === principles.length) {
    start("challenge", principles);
    for (const section of job.sections)
      checkSection(job.framework, section, job.pages, advanced);
    const grades = calculateFrameworkScores(
      job.sections.flatMap((s) =>
        s.criteria!.map((c) => ({
          id: c.id,
          status: c.status!,
          score: c.score,
        })),
      ),
      job.framework,
      undefined,
      version,
    );
    // Keep the challenge grounded in source rather than sending the full document again.
    const citations = new Set(
      job.sections.flatMap((s) =>
        s.criteria!.flatMap((c) =>
          c.evidence.map((e) => e.page + ":" + e.quote),
        ),
      ),
    );
    const cited = passages.flatMap((p, i) =>
      citations.has(p.page + ":" + p.quote) ? [i] : [],
    );
    const context = new Set(cited.flatMap((i) => [i - 1, i, i + 1]));
    const reviewedPages = design
      ? unique([
          requiredPages[0],
          requiredPages.at(-1)!,
          ...job.sections.flatMap((s) =>
            s
              .criteria!.filter((c) => c.score !== null)
              .sort((a, b) => Math.abs(b.score! - 2) - Math.abs(a.score! - 2))
              .slice(0, 1)
              .flatMap((c) => c.visualPages.slice(0, 1)),
          ),
          ...dataPages.filter((p) => requiredPages.includes(p)).slice(0, 2),
        ])
          .slice(0, 9)
          .sort((a, b) => a - b)
      : [];
    const images = await imagesFor(reviewedPages);
    const plan = z
      .object({
        summary: narrative,
        headline: narrative,
        strength: narrative,
        weakness: narrative,
        priorities: z.array(z.enum(principles)),
        disputes: z.array(
          z
            .object({ id: z.enum(rubric.map((t) => t.id)), reason: narrative })
            .strict(),
        ),
        amendments: z.array(
          z
            .object({
              principle: z.enum(principles),
              finding: narrative,
              uncertainty: narrative,
              action: narrative,
            })
            .strict(),
        ),
      })
      .strict();
    const schema = design ? plan.extend({ editorial: editorialSchema }) : plan;
    onPrepared?.(Date.now() - started);
    const assessment = await structured(
      schema,
      "Independently challenge material unsupported judgements and contradictions. Use the cited passages with surrounding context. For each disputed criterion name the exact ID and the evidence issue. Do not dispute solely because wider source is absent from this challenge. Give a brief headline, an evidenced strength, main weakness, and concise summary. Rank every principle exactly once. Amend only principle prose that conflicts with its validated criteria or needs a substantially better action. Do not recalculate marks or invent facts. Author context only informs timing. " +
        (design
          ? "Compare the editorial verdict with the weighted scores. Reinspect the attached visual pages and use the prior page observations for wider context. In the reader test cite an attached page you independently reexamined, or mark not_found if it cannot be established from the attachments. Flag material inconsistency and identify any criterion that needs reassessment. "
          : "") +
        (advanced
          ? ""
          : "Challenge the strongest alternative explanation and preserve consequential uncertainty."),
      {
        framework,
        sections: job.sections.map((s) => ({
          ...s,
          evidence: undefined,
          criteria: s.criteria?.map((c) => ({
            ...c,
            evidence: c.evidence.map((e) =>
              idsByQuote.get(e.page + ":" + e.quote),
            ),
          })),
        })),
        grades: grades.principles.map((p) => ({
          name: p.name,
          score: p.score,
          coverage: p.coverage,
          maximum: p.maximum,
        })),
        authorContext: job.report_context,
        passages: passages.filter((_, i) => context.has(i)),
        visualObservations: design ? observations : undefined,
        reexaminedPages: reviewedPages,
      },
      undefined,
      images,
      config,
    );
    onUsage(assessment.usage);
    const {
      summary,
      priorities,
      headline,
      strength,
      weakness,
      disputes,
      amendments,
    } = assessment.data;
    if (disputes.length) {
      const challengeRound =
        1 + Math.max(...job.sections.map((s) => s.challengeRound ?? 0));
      if (challengeRound > 2)
        throw new QualityError("QA_CHALLENGE_LIMIT", false);
      const issues = disputes.map((d) => "QA_DISPUTED_" + d.id);
      if (
        job.sections.some((s) =>
          disputes.some((d) => s.challengedCriteria?.includes(d.id)),
        )
      )
        throw new QualityError("QA_REPEAT_DISPUTE", false);
      const sections = job.sections.map((s) => {
        const disputed = disputes.filter((d) =>
          s.criteria?.some((c) => c.id === d.id),
        );
        return disputed.length
          ? {
              ...s,
              challengeRound,
              challengedCriteria: unique([
                ...(s.challengedCriteria ?? []),
                ...disputed.map((d) => d.id),
              ]),
              criteria: s.criteria!.filter(
                (c) => !disputed.some((d) => d.id === c.id),
              ),
              repairReasons: Object.fromEntries(
                disputed.map((d) => [
                  d.id,
                  "QA_DISPUTED_" + d.id + ": " + d.reason,
                ]),
              ),
            }
          : s;
      });
      return { sections, issues, retryReason: issues[0] };
    }
    if (grades.overall === null) throw new QualityError("QA_COVERAGE", false);
    if (
      priorities.length !== principles.length ||
      new Set(priorities).size !== principles.length ||
      new Set(amendments.map((a) => a.principle)).size !== amendments.length
    )
      throw new QualityError("QA_PRIORITY");
    const result: PaidReport = {
      summary,
      headline,
      strength,
      weakness,
      sections: job.sections
        .map((s) => ({
          ...s,
          ...amendments.find((a) => a.principle === s.principle),
          evidence: Array.from(
            new Map(
              s
                .criteria!.flatMap((c) => c.evidence)
                .map((e) => [e.page + ":" + e.quote, e]),
            ).values(),
          ).slice(0, 4),
          repairReasons: undefined,
          challengeRound: undefined,
          challengedCriteria: undefined,
          priority: priorities.indexOf(s.principle) + 1,
        }))
        .sort((a, b) => a.priority - b.priority),
    };
    if (design) {
      const { editorial } = plan
        .extend({ editorial: editorialSchema })
        .parse(assessment.data);
      validateEditorial(
        editorial,
        job.pages,
        observations
          .filter((o) => reviewedPages.includes(o.page))
          .map((o) => ({ ...o, kind: "report-visual-v2", limitations: "" })),
      );
      if (editorial.scoreConsistency !== "consistent")
        throw new QualityError("QA_EDITORIAL", false);
      result.designAudit = {
        requiredPages,
        observations,
        editorial,
        inspectedPages: requiredPages,
        reexaminedPages: reviewedPages,
        totalPages: job.pages.length,
      };
    }
    return {
      result: validatePaidResult(job.framework, result, job.pages, advanced),
    };
  }

  const group = principles
    .filter((p) => !job.sections.some((s) => s.principle === p))
    .slice(0, job.batch ? 2 : 1);
  const work = group.map((principle) => ({
    principle,
    tests: rubric.filter((t) => t.principle === principle),
    inspectedPages: scoringPages(principle),
  }));
  const pages = unique(work.flatMap((p) => p.inspectedPages)).sort(
    (a, b) => a - b,
  );
  start("scoring", group);
  const images = await imagesFor(pages);
  onPrepared?.(Date.now() - started);
  const sectionSchema = (advanced ? prose : ultimateProse)
    .extend({
      principle: z.string(),
      recoveredPages: z.array(z.number()),
      criteria: z.array(wireJudgement),
    })
    .strict();
  const response = await structured(
    z.object({ principles: z.array(sectionSchema) }).strict(),
    scoringRules +
      " Score every requested criterion once. For each principle, explain the finding, uncertainty and practical action. Mark an unreadable text page recovered only when the attached image supports inspection of its relevant content. " +
      (advanced
        ? ""
        : "For each principle challenge the strongest alternative interpretation and give a tailored example."),
    {
      framework,
      principles: work,
      anchors: design ? undefined : ANCHORS,
      visualObservations: design ? observations : undefined,
      previousValidationIssue: job.previousError,
    },
    undefined,
    images,
    {
      ...config,
      maxOutputTokens: config.maxOutputTokens * group.length,
      promptPrefix: prefix,
      promptCacheKey: cacheKey("scoring"),
    },
  );
  onUsage(response.usage);
  const next = [...job.sections];
  const issues: string[] = [];
  for (const { principle, tests, inspectedPages } of work) {
    const matches = response.data.principles.filter(
      (s) => s.principle === principle,
    );
    if (matches.length !== 1) {
      issues.push("QA_PRINCIPLE");
      continue;
    }
    const { criteria: raw, recoveredPages, ...narrative } = matches[0];
    const section: PaidSection = {
      ...narrative,
      inspectedPages,
      recoveredPages: unique(
        recoveredPages.filter(
          (p) => inspectedPages.includes(p) && unreadablePages.includes(p),
        ),
      ),
      criteria: [],
      evidence: [],
      repairReasons: {},
    };
    for (const test of tests) {
      const match = raw.filter((c) => c.id === test.id);
      try {
        section.criteria!.push(
          resolve(
            match.length === 1 ? match[0] : null,
            test,
            section,
            inspectedPages,
          ),
        );
      } catch (error) {
        if (!(error instanceof QualityError)) throw error;
        section.repairReasons![test.id] = error.code;
        issues.push(error.code);
      }
    }
    next.push(section);
  }
  return {
    sections: next,
    issues,
    retry: next.length === job.sections.length,
    retryReason: issues[0],
  };
}
