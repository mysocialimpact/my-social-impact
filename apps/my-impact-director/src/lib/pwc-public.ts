import { query } from "./db";
import { FOUNDER_OWNER } from "./founder-policy";
import {
  eligibleScore,
  pwcCohort,
  type BenchmarkReview,
} from "./pwc-impact-cohort";

// Public projection only. Never serialize the founder's review, IDs, notes,
// cost, account data, unpublished uploads or private AI-generated evidence.
export async function publicPwcScores() {
  try {
    const rows = await query<
      Pick<BenchmarkReview, "source_url" | "status" | "score">
    >(
      `SELECT DISTINCT ON(r.source_url) r.source_url,
      CASE WHEN d.status='failed' THEN 'failed' WHEN v.id IS NULL THEN d.status ELSE v.status END AS status,
      v.result->'scores'->'excellence' AS score
      FROM director.reports r
      JOIN director.reviews d ON d.report_id=r.id AND d.framework='document'
      JOIN director.audit a ON a.resource_id=d.id::text AND a.actor_id=$1
        AND a.action='pwc-public-benchmark-authorised'
      LEFT JOIN LATERAL (SELECT x.status,x.id,x.result FROM director.reviews x
       WHERE x.report_id=r.id AND x.framework='excellence'
       AND x.version LIKE '%-snapshot-v1-excellence' ORDER BY x.created_at ASC LIMIT 1) v ON true
      WHERE r.owner_id=$1 AND r.origin='founder' AND r.commercial_model='snapshot_v1'
      AND r.source_url=ANY($2::text[]) AND r.expires_at>now()
      ORDER BY r.source_url,r.created_at ASC`,
      [FOUNDER_OWNER, pwcCohort.map((e) => e.source)],
    );
    // Only explicitly published results for this exact public source and edition.
    const published = await query<{
      entry_key: string;
      source_url: string;
      document_url: string;
      score: BenchmarkReview["score"];
    }>(
      `SELECT entry_key,source_url,document_url,score FROM director.pwc_public_assessments
       WHERE published_at IS NOT NULL AND expires_at>now() AND failure IS NULL AND completed_at IS NOT NULL`,
    ).catch(() => []);
    const scores = pwcCohort.map((entry) => {
      const row = rows.find((r) => r.source_url === entry.source);
      const supplement = published.find(
        (p) =>
          p.entry_key === entry.key &&
          p.source_url === entry.source &&
          p.document_url === (entry.pdf ?? entry.reportLink),
      );
      const result =
        eligibleScore(row) === null && supplement
          ? { status: "complete", score: supplement.score }
          : row;
      const score = eligibleScore(result);
      return {
        key: entry.key,
        score,
        // Copy only the numeric breakdown of final, authorised assessments.
        principles:
          score === null
            ? []
            : (result?.score?.principles ?? [])
                .filter(
                  (p) =>
                    p.score !== null &&
                    Number.isFinite(p.score) &&
                    p.maximum > 0 &&
                    p.score >= 0 &&
                    p.score <= p.maximum,
                )
                .map(({ name, score, maximum }) => ({ name, score, maximum })),
        status:
          score !== null
            ? "Assessed"
            : row?.status === "complete" && row.score?.provisional
              ? "Provisional"
              : row?.status === "complete"
                ? "Awaiting score"
                : row?.status === "queued" || row?.status === "running"
                  ? "In progress"
                  : entry.edition === "unlocated"
                    ? "Report sought"
                    : "Not yet scored",
      };
    });
    return { scores, assessed: scores.filter((r) => r.score !== null).length };
  } catch {
    // A database outage must not take down the homepage or invent a result.
    return { scores: [], assessed: 0 };
  }
}
