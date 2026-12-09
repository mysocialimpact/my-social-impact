import type { ReviewResult } from "./pipeline";
// Reopen stored art-director assessments using their audited total. Never invent
// a total for incomplete inspection, missing criteria or unresolved findings.
export function reportTotal(result: ReviewResult): number | null {
  const score = result.scores.report;
  if (!score) return null;
  if (!score.provisional && score.overall !== null)
    return score.unroundedOverall ?? score.overall;
  if (result.displayOverall !== undefined) return result.displayOverall;
  const total = result.qualityControl?.calculatedOverall;
  if (
    !/^2\.1\./.test(result.version) ||
    total == null ||
    !Number.isFinite(total) ||
    total < 0 ||
    total > 100 ||
    score.coverage < 22 ||
    score.principles.length !== 5 ||
    score.principles.some((p) => p.coverage < 4 || p.score === null) ||
    result.editorial?.scoreConsistency !== "consistent" ||
    !result.visualInspection?.pages?.length ||
    !result.artDirector?.requiredPages?.every((p) =>
      result.visualInspection!.pages.includes(p),
    )
  )
    return null;
  return total;
}

// Fields required to reproduce the published score without loading the full assessment.
export const reportScoreProjection = `CASE WHEN v.framework='report' AND v.status='complete' THEN (CASE WHEN v.result ? 'displayOverall' THEN jsonb_build_object('displayOverall',v.result->'displayOverall') ELSE '{}'::jsonb END) || jsonb_build_object(
 'version',v.result->'version',
 'qualityControl',jsonb_build_object('calculatedOverall',v.result#>'{qualityControl,calculatedOverall}'),
 'editorial',jsonb_build_object('scoreConsistency',v.result#>'{editorial,scoreConsistency}'),
 'artDirector',jsonb_build_object('requiredPages',v.result#>'{artDirector,requiredPages}'),
 'visualInspection',jsonb_build_object('pages',v.result#>'{visualInspection,pages}'),
 'scores',jsonb_build_object('report',jsonb_build_object(
 'overall',v.result#>'{scores,report,overall}','unroundedOverall',v.result#>'{scores,report,unroundedOverall}',
 'provisional',v.result#>'{scores,report,provisional}','coverage',v.result#>'{scores,report,coverage}',
 'principles',(SELECT jsonb_agg(jsonb_build_object('score',p->'score','coverage',p->'coverage')) FROM jsonb_array_elements(COALESCE(v.result#>'{scores,report,principles}','[]'::jsonb)) p)
 ))) ELSE NULL END`;
