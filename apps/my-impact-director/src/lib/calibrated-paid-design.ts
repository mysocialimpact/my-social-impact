import { AIError, type Usage } from "./ai";
import {
  artImages,
  artDimensions,
  inspectArtDirector,
  scoreArtDirector,
  auditArtDirector,
  type ArtAudit,
  type ArtRecord,
  type ArtReview,
} from "./art-director";
import type {
  BundleJob,
  BundleStage,
  BundleStep,
  CompactCheckpoint,
} from "./bundle-analysis";
import type { Criterion, Page } from "./assessment";
import { designIntelligence } from "./assessment-intelligence";
import {
  contactSheets,
  detailCrops,
  formDesignOpinion,
  visualInstructions,
} from "./design-visual-evidence";
import type { PaidReport } from "./paid-assessments";
import { validatePaidResult } from "./paid-quality";
import {
  reportCriteriaFor,
  reportPillars,
  REPORT_VERSION,
} from "./report-methodology";

type Image = Awaited<ReturnType<typeof artImages>>[number];
type StageName = BundleStage["name"];
const maxImagePayload = 24_000_000;
const configuration: ArtRecord["configuration"] = {
  imageWidth: 1600,
  jpegQuality: 85,
  provider: "openai",
  catalogCheckedAt: "2026-12-19",
  director: { ...designIntelligence.director, streamAssessment: true },
  scoring: { ...designIntelligence.scoring, streamAssessment: true },
  audit: { ...designIntelligence.audit, streamAssessment: true },
  promptVersion: designIntelligence.protocol,
  zeroDataRetention: false,
};

export function calibratedPaidResult(
  director: ArtRecord,
  initial: Criterion[],
  audited: { data: ArtAudit; findings: Criterion[] },
  cropPages: number[],
  pages: Page[],
  version: string,
): PaidReport {
  const { data, findings } = audited;
  const { observations, ...independentReview } = director.review;
  const rubric = reportCriteriaFor(version);
  const usedActions = new Set<string>();
  const sections = reportPillars.map((principle, i) => {
    const category = rubric.filter(
      (criterion) => criterion.principle === principle,
    );
    const rows = category.map((criterion) =>
      findings.find((finding) => finding.id === criterion.id)!,
    );
    const prioritized = data.actions.actions.find((item) =>
      item.criterionIds.some((id) => category.some((c) => c.id === id)),
    );
    const weakest = rows.toSorted((a, b) => (a.score ?? 5) - (b.score ?? 5))[0];
    const chosen =
      prioritized && !usedActions.has(prioritized.detail.toLowerCase())
        ? prioritized.detail
        : `${category.find((c) => c.id === weakest.id)!.title}. ${weakest.improvement}`;
    usedActions.add(chosen.toLowerCase());
    const dimension = independentReview.dimensions[artDimensions[i]];
    return {
      principle,
      priority: i + 1,
      finding:
        data.actions.pillarSummaries?.find(
          (summary) => summary.pillar === principle,
        )?.text ?? dimension.explanation,
      uncertainty:
        rows.flatMap((row) => row.limitations)[0] ??
        "The finding reflects the cited publication pages and the intended reading experience.",
      challenge:
        data.resolutions.find((r) => r.pillar === principle)?.explanation ??
        weakest.anchorReason ??
        weakest.explanation,
      example: weakest.improvement,
      action: chosen,
      evidence: [
        ...new Map(
          rows.flatMap((row) =>
            row.evidence.map((e) => [`${e.page}:${e.quote}`, e] as const),
          ),
        ).values(),
      ].slice(0, 4),
      criteria: category.map(({ id, question }, index) => {
        const finding = rows[index],
          excluded = finding.score === null;
        const limitation = finding.limitations.join(" ");
        return {
          id,
          question,
          status: finding.status,
          score: finding.score,
          rationale: finding.explanation,
          limitation: excluded
            ? limitation !== finding.explanation && limitation.length >= 12
              ? limitation
              : (finding.anchorReason ?? "")
            : null,
          anchorReason: finding.anchorReason,
          confidence: finding.confidence,
          improvement: finding.improvement,
          evidence: finding.evidence,
          visualPages: finding.visualPages ?? [],
        };
      }),
      inspectedPages: director.requiredPages,
    };
  });
  return validatePaidResult(
    "report",
    {
      methodologyVersion: version,
      headline: independentReview.firstImpression,
      summary: data.actions.summary,
      strength: data.actions.strengths[0],
      weakness:
        independentReview.weaknesses[0]?.finding ??
        data.actions.opportunities[0],
      sections,
      designAudit: {
        editorial: data.editorial,
        independentReview,
        observations,
        requiredPages: director.requiredPages,
        inspectedPages: observations.map((o) => o.page),
        reexaminedPages: data.inspectedPages,
        scoringPages: director.requiredPages,
        detailCropPages: cropPages,
        initialScores: initial.map(({ id, score }) => ({ id, score })),
        corrections: data.changes,
        contradictions: data.contradictions,
        resolutions: data.resolutions,
        totalPages: pages.length,
      },
    },
    pages,
    false,
  );
}

export async function analyseCalibratedDesign(
  job: BundleJob,
  onUsage: (usage: Usage) => void,
  onPrepared?: (ms: number) => void,
  onStage?: (stage: BundleStage) => void,
): Promise<BundleStep> {
  const started = Date.now();
  const bytes = job.file_bytes ?? (await job.loadPdf?.());
  if (!bytes) throw new AIError("NO_VISUAL_SOURCE", false);
  const pages = job.pages,
    numbers = pages.map((page) => page.page);
  const checkpoint: CompactCheckpoint = job.checkpoint ?? {
    approved: {},
    prose: {},
    issues: [],
    recoveredPages: [],
  };
  const loaded = (ids: number[]) =>
    job.loadImages ? job.loadImages(ids) : artImages(bytes, ids);
  function announce(
    name: StageName,
    route: "director" | "scoring" | "audit",
    images: Image[],
    group?: number,
  ) {
    if (
      images.reduce((size, image) => size + image.dataUrl.length, 0) >
      maxImagePayload
    )
      throw new AIError("VISUAL_PAYLOAD_LIMIT", false);
    const config = designIntelligence[route];
    onStage?.({
      name,
      items: images.map((image) =>
        image.view?.includes("detail crop")
          ? `${image.page} (detail)`
          : image.view?.startsWith("ordered overview")
            ? image.view
            : String(image.page),
      ),
      model: config.model,
      reasoning: config.reasoningEffort,
      group,
    });
    onPrepared?.(Date.now() - started);
  }

  const all = new Map(
    (job.visualEvidence ?? [])
      .filter((row) => row.readable)
      .map((row) => [row.page, row]),
  );
  const missing = numbers.findIndex((page) => !all.has(page));
  if (missing >= 0) {
    const width = Math.ceil(numbers.length / Math.ceil(numbers.length / 25));
    const offset = Math.floor(missing / width) * width;
    const group = numbers
      .slice(offset, offset + width)
      .filter((page) => !all.has(page));
    // A bounded slice preserves the calibration image inputs for normal-sized
    // requests and allows a visually complex batch to resume with the rest.
    const images = await loaded(group);
    if (
      images.length !== group.length ||
      images.some((image, i) => image.page !== group[i])
    )
      throw new AIError("ART_VISUAL_EVIDENCE_REQUIRED", false);
    let selected = images,
      size = 0;
    const firstOver = images.findIndex(
      (image) => (size += image.dataUrl.length) > maxImagePayload - 1_000_000,
    );
    if (firstOver >= 0) selected = images.slice(0, firstOver);
    if (!selected.length) throw new AIError("VISUAL_PAYLOAD_LIMIT", false);
    const ids = selected.map((image) => image.page);
    const observation = await inspectArtDirector(bytes, pages, {
      configuration,
      physicalPages: ids,
      contextImages: await contactSheets(bytes, ids),
      instructions: visualInstructions,
      loadImages: async () => selected,
      onRequest: (attached) =>
        announce("visual_evidence", "director", attached, numbers[offset]),
    });
    onUsage(observation.usage);
    const accepted = observation.data.review.observations.filter(
      (row) => row.readable,
    );
    return {
      observations: accepted,
      retry: accepted.length === 0,
      retryReason:
        accepted.length < ids.length ? "QA_VISUAL_COVERAGE" : undefined,
    };
  }
  const prior = checkpoint.calibrated;
  if (!prior?.director) {
    const observations = numbers.map((number) => {
      const row = all.get(number)! as Partial<
        ArtReview["observations"][number]
      >;
      return {
        page: number,
        readable: !!row.readable,
        description: row.description ?? "",
        limitations: row.limitations ?? "See the physical page observations.",
        contentKinds: row.contentKinds ?? [],
      };
    });
    const director = await formDesignOpinion(
      bytes,
      numbers,
      observations,
      configuration,
      (images) => announce("visual_director", "director", images),
      job.previousError === "AI_OUTPUT_LIMIT",
    );
    onUsage(director.usage);
    return { checkpoint: { ...checkpoint, calibrated: { director } } };
  }
  if (!prior.findings) {
    const scored = await scoreArtDirector(bytes, pages, prior.director, {
      loadImages: loaded,
      onRequest: (images) => announce("scoring", "scoring", images),
    });
    onUsage(scored.usage);
    return {
      checkpoint: {
        ...checkpoint,
        calibrated: { ...prior, findings: scored.data },
      },
    };
  }
  const version = job.methodology_version ?? REPORT_VERSION;
  let cropPages: number[] = [];
  const audit = await auditArtDirector(
    bytes,
    pages,
    prior.director,
    prior.findings,
    async (numbers) => {
      const crops = await detailCrops(bytes, numbers);
      cropPages = crops.map((crop) => crop.page);
      return crops;
    },
    {
      version,
      requireEveryResolution: true,
      loadImages: loaded,
      onRequest: (images) => announce("visual_audit", "audit", images),
    },
  );
  onUsage(audit.usage);
  const result = calibratedPaidResult(
    prior.director,
    prior.findings,
    audit,
    cropPages,
    pages,
    version,
  );
  return { result, sections: result.sections };
}
