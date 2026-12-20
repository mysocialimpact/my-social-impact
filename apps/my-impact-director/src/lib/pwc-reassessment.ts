import { AIError, isolatedAssessmentMeter } from "./ai";
import { limits } from "./assessment-limits";
import {
  pageSchema,
  scoreFramework,
  validateFindings,
  type Criterion,
  type Page,
} from "./assessment";
import { query } from "./db";
import { assessSnapshot } from "./free-snapshot";
import { pwcCohort } from "./pwc-impact-cohort";
import { dailyUsageCost, rateLimit, recordUsageCost } from "./security";

const version = "1.0.0-snapshot-v1-excellence";

export function resolveFindings(
  pages: Page[],
  prior: Criterion[],
  next: Criterion[],
) {
  const merged = next.map((f) => {
    const previous = prior.find((p) => p.id === f.id);
    return previous && previous.status !== "unassessable" ? previous : f;
  });
  return validateFindings(merged, "excellence", pages, [], undefined, version);
}

// The runtime can only process an operator-staged public document once.
// It cannot create or publish entries. Original reviews remain intact.
export async function assessPublicSources(model: string, dailyLimit: number) {
  const pending = await query<{
    entry_key: string;
    source_url: string;
    document_url: string;
  }>(
    `SELECT entry_key,source_url,document_url FROM director.pwc_public_assessments
     WHERE started_at IS NULL AND expires_at>now() ORDER BY staged_at LIMIT 3`,
  );
  for (const job of pending) {
    const entry = pwcCohort.find(
      (e) =>
        e.key === job.entry_key &&
        e.source === job.source_url &&
        (e.pdf ?? e.reportLink) === job.document_url,
    );
    if (!entry) continue;
    if ((await dailyUsageCost()) >= dailyLimit) break;
    const [source] = await query<{
      pages: Page[];
      prior: Criterion[] | null;
      original_review_id: string | null;
    }>(
      `UPDATE director.pwc_public_assessments p SET started_at=now(),model=$2
       WHERE entry_key=$1 AND started_at IS NULL AND expires_at>now()
       RETURNING pages,original_review_id,(SELECT criteria FROM director.review_founder_evidence WHERE review_id=p.original_review_id) prior`,
      [entry.key, model],
    );
    if (!source) continue;
    try {
      if (source.original_review_id && !source.prior)
        throw Error("Missing original findings");
      const pages = pageSchema.array().parse(source.pages);
      await rateLimit("ai-stage:global", 240, 86400);
      const result = await isolatedAssessmentMeter.run(
        {
          async reserve(ceiling) {
            if (
              !Number.isFinite(ceiling) ||
              ceiling <= 0 ||
              ceiling > limits.snapshot.usd ||
              (await dailyUsageCost()) + ceiling > dailyLimit
            )
              throw new AIError("ASSESSMENT_COST_LIMIT", false);
            const rows = await query(
              "UPDATE director.pwc_public_assessments SET reserved_usd=$2 WHERE entry_key=$1 AND reserved_usd IS NULL RETURNING entry_key",
              [entry.key, ceiling],
            );
            if (!rows.length) throw Error("Already reserved");
          },
          async settle(usage) {
            await recordUsageCost(usage.cost);
            await query(
              "UPDATE director.pwc_public_assessments SET cost_usd=$2 WHERE entry_key=$1",
              [entry.key, usage.cost],
            );
          },
        },
        () =>
          assessSnapshot(
            pages,
            "excellence",
            version,
            entry.title,
            model,
            null,
            true,
          ),
      );
      const findings = resolveFindings(
        pages,
        source.prior ?? [],
        result.privateFindings,
      );
      const score = scoreFramework(findings, "excellence", undefined, version);
      await query(
        `UPDATE director.pwc_public_assessments SET completed_at=now(),findings=$2,score=$3 WHERE entry_key=$1 AND published_at IS NULL`,
        [
          entry.key,
          JSON.stringify(findings),
          JSON.stringify({
            ...score,
            principles: score.principles.map(
              ({ name, maximum, score, coverage }) => ({
                name,
                maximum,
                score,
                coverage,
              }),
            ),
          }),
        ],
      );
    } catch (error) {
      await query(
        "UPDATE director.pwc_public_assessments SET failure=$2 WHERE entry_key=$1",
        [
          entry.key,
          error instanceof AIError ? error.code : "SOURCE_VALIDATION_FAILED",
        ],
      );
    }
  }
  return pending.length;
}
