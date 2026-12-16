import {
  earnedAssessmentOrder,
  founderAssessmentOrder,
} from "./assessment-entitlement-sql";
import { assessmentStripeConfig } from "./assessment-stripe";
import { reportScoreProjection } from "./report-total";
import { reportTotal } from "./report-total";
import type { ReviewResult } from "./pipeline";
import { query } from "./db";
import type { Identity } from "./auth";
import { AppError } from "./security";
export type LibraryPage = {
  search: string;
  filter: "all" | "progress" | "completed";
  page: number;
};
const accessPredicate = `r.expires_at>now() AND (r.owner_id=ANY($1::text[]) OR EXISTS(
 SELECT 1 FROM director.review_grants g JOIN director.reviews v ON v.id=g.review_id
 WHERE v.report_id=r.id AND g.owner_id=ANY($1::text[])))`;

// Apply visibility and pagination before projecting scores from assessment JSON.
export async function workspaces(
  user: Identity,
  reviewId?: string,
  library?: LibraryPage,
  detail = false,
) {
  const scope = library
    ? `
    SELECT r.id,r.owner_id,r.commercial_model,r.free_perspective,r.title,r.organisation,r.reporting_period,r.created_at,r.expires_at,r.founder_source_consent,
      greatest(r.created_at,activity.updated_at) as updated_at
    FROM director.reports r
    CROSS JOIN LATERAL (SELECT max(updated_at) as updated_at FROM director.reviews WHERE report_id=r.id) activity
    WHERE ${accessPredicate}
    AND ($2='' OR strpos(lower(concat_ws(' ',r.title,r.organisation,r.reporting_period,
      to_char(r.created_at AT TIME ZONE 'UTC','YYYY-MM-DD DD/MM/YYYY DD Mon YYYY'),
      to_char(activity.updated_at AT TIME ZONE 'UTC','YYYY-MM-DD DD/MM/YYYY DD Mon YYYY'))),lower($2))>0)
    AND ($3='all' OR ($3='progress' AND EXISTS(SELECT 1 FROM director.reviews active WHERE active.report_id=r.id AND (active.status IN ('queued','running') OR active.status='complete' AND active.framework IS DISTINCT FROM 'document' AND active.result IS NOT NULL)) OR $3='completed') AND ($3='completed') = (
      SELECT count(*) = CASE WHEN r.commercial_model='snapshot_v1' THEN 1 ELSE 3 END
      FROM unnest(CASE WHEN r.commercial_model='snapshot_v1' THEN ARRAY[r.free_perspective] ELSE ARRAY['claims','excellence','report'] END) f
      WHERE COALESCE((SELECT v.status='complete' AND jsonb_typeof(v.result->'scores'->f)='object'
        FROM director.reviews v WHERE v.report_id=r.id AND (v.framework=f OR v.framework IS NULL AND f IN ('claims','excellence') AND v.status='complete' AND v.result->'scores' ? f)
        ORDER BY (v.framework IS NOT NULL) DESC,v.created_at DESC,v.id DESC LIMIT 1),false)
    ))
    ORDER BY updated_at DESC,r.id DESC LIMIT 11 OFFSET $4`
    : `
    SELECT r.id,r.owner_id,r.commercial_model,r.free_perspective,r.title,r.organisation,r.reporting_period,r.created_at,r.expires_at,r.founder_source_consent,greatest(r.created_at,(SELECT max(updated_at) FROM director.reviews WHERE report_id=r.id)) AS updated_at
    FROM director.reports r WHERE ${accessPredicate}
    AND ($2::uuid IS NULL OR r.id=(SELECT report_id FROM director.reviews WHERE id=$2))
    ORDER BY r.created_at DESC,r.id DESC LIMIT 50`;

  const highlights = detail
    ? `,'summary', CASE WHEN v.status='complete' THEN v.result#>>'{actions,summary}' END,
       'recommendations', (SELECT jsonb_agg(jsonb_build_object('title',action->>'title','detail',action->>'detail') ORDER BY position)
         FROM jsonb_array_elements(CASE WHEN v.status='complete' AND jsonb_typeof(v.result#>'{actions,actions}')='array'
           THEN v.result#>'{actions,actions}' ELSE '[]'::jsonb END) WITH ORDINALITY AS a(action,position) WHERE position<=3)`
    : "";
  const rows = await query(
    `WITH page AS MATERIALIZED (${scope}) SELECT r.commercial_model,r.free_perspective,r.updated_at,(SELECT status FROM director.reviews v WHERE v.report_id=r.id AND v.framework='document' LIMIT 1) AS processing_status, (SELECT jsonb_build_object('id',v.id,'scores',jsonb_build_object('claims',CASE WHEN v.result#>'{scores,claims}' IS NOT NULL THEN jsonb_build_object('overall',v.result#>'{scores,claims,overall}') END,'excellence',CASE WHEN v.result#>'{scores,excellence}' IS NOT NULL THEN jsonb_build_object('overall',v.result#>'{scores,excellence,overall}') END) ${highlights}) FROM director.reviews v WHERE v.report_id=r.id AND v.framework IS NULL AND v.status='complete' AND v.result IS NOT NULL ORDER BY v.created_at LIMIT 1) AS legacy,r.id,r.title,r.organisation,r.reporting_period,r.created_at,r.expires_at,r.founder_source_consent,
 (SELECT v.id FROM director.reviews v WHERE v.report_id=r.id ORDER BY (v.framework='document') DESC NULLS LAST,v.created_at LIMIT 1) AS root_id,
 EXISTS(SELECT 1 FROM director.users u WHERE u.id=r.owner_id AND coalesce(u.canonical_owner_id,u.id)=${library ? "$5" : "$3"}) AS can_share_source,true AS can_delete,
 EXISTS(SELECT 1 FROM director.review_grants g JOIN director.reviews v ON v.id=g.review_id WHERE v.report_id=r.id AND g.owner_id=ANY($1::text[])) AS full,
 COALESCE((SELECT jsonb_agg(jsonb_build_object('id',v.id,'framework',v.framework,'version',v.version,'status',v.status,'has_result',COALESCE(jsonb_typeof(v.result->'scores'->v.framework)='object',false), 'viewed',v.first_viewed_at IS NOT NULL${highlights},
 'publication',${reportScoreProjection},'score' ,v.result->'scores'->v.framework->'overall','delivery',(SELECT CASE WHEN d.delivered_at IS NOT NULL THEN 'accepted' WHEN d.attempts>=8 THEN 'failed' ELSE 'pending' END FROM director.report_deliveries d WHERE d.review_id=v.id AND d.owner_id=ANY($1::text[]) LIMIT 1)) ORDER BY v.created_at DESC,v.id DESC) FROM director.reviews v WHERE v.report_id=r.id AND v.framework IN ('claims','excellence','report')),'[]') AS assessments
 FROM page r ORDER BY r.updated_at DESC,r.id DESC`,
    library
      ? [
          user.accessIds || [user.id],
          library.search,
          library.filter,
          (library.page - 1) * 10,
          user.emailVerified ? user.id : null,
        ]
      : [
          user.accessIds || [user.id],
          reviewId || null,
          user.emailVerified ? user.id : null,
        ],
  );
  if (reviewId && !rows.length)
    throw new AppError(
      404,
      "This workspace has expired or is unavailable to this account.",
    );
  const config = assessmentStripeConfig(true);
  const payments =
    (config || user.founder) && user.emailVerified && rows.length
      ? await query<{
          report_id: string;
          framework: string;
          tier: string;
          bundle: boolean;
          review_id: string;
        }>(
          `SELECT o.report_id,o.framework,o.tier,o.bundle,o.review_id FROM director.assessment_orders o
       WHERE o.report_id=ANY($1::uuid[]) AND o.owner_id=$2 AND ((o.stripe_account=$3 AND o.livemode=$4) OR ($5 AND ${founderAssessmentOrder})) AND ${earnedAssessmentOrder}
       ORDER BY CASE o.tier WHEN 'human' THEN 3 WHEN 'ultimate' THEN 2 ELSE 1 END DESC, o.paid_at DESC`,
          [
            rows.map((r) => r.id),
            user.id,
            config?.account,
            config?.live,
            user.founder,
          ],
        )
      : [];
  for (const row of rows) {
    const reportPayments = payments.filter((p) => p.report_id === row.id);
    const bundle = reportPayments.find((p) => p.bundle);
    if (bundle)
      row.paid_bundle = { tier: bundle.tier, review_id: bundle.review_id };
    const legacy = row.legacy as {
      id: string;
      summary?: string;
      recommendations?: unknown[];
      scores: Record<string, { overall: number | null }>;
    } | null;
    const assessments = row.assessments as {
      framework: string;
      score?: number | null;
      publication?: ReviewResult;
      level?: string;
    }[];
    for (const assessment of assessments) {
      if (assessment.framework === "report" && assessment.publication)
        assessment.score = reportTotal(assessment.publication);
      if (library || detail)
        assessment.level =
          reportPayments.find(
            (p) => !p.bundle && p.framework === assessment.framework,
          )?.tier ?? "everyday";
      delete assessment.publication;
    }
    if (legacy)
      for (const framework of ["claims", "excellence"])
        if (
          legacy.scores[framework] &&
          !assessments.some((a) => a.framework === framework)
        )
          assessments.push({
            id: legacy.id,
            summary: legacy.summary,
            recommendations: legacy.recommendations,
            framework,
            status: "complete",
            has_result: true,
            viewed: false,
            score: legacy.scores[framework].overall,
            delivery: null,
          } as never);
    if (legacy) row.full = true;
    delete row.legacy;
  }
  return rows;
}

export async function selectedWorkspace(user: Identity) {
  const [choice] = await query<{ id: string }>(
    `SELECT (SELECT v.id FROM director.reviews v WHERE v.report_id=r.id ORDER BY v.created_at LIMIT 1) AS id
    FROM director.reports r WHERE ${accessPredicate}
    ORDER BY (SELECT max(selected_at) FROM director.workspace_selections s WHERE s.report_id=r.id AND s.owner_id=ANY($1::text[])) DESC NULLS LAST,r.created_at DESC,r.id DESC LIMIT 1`,
    [user.accessIds || [user.id]],
  );
  return choice?.id ? (await workspaces(user, choice.id))[0] : null;
}
export async function selectWorkspace(user: Identity, reviewId: string) {
  // Authorisation happens before persistence; browser-supplied UUIDs grant no access.
  const [workspace] = await workspaces(user, reviewId);
  await query(
    "INSERT INTO director.workspace_selections(owner_id,report_id) VALUES($1,$2) ON CONFLICT(owner_id) DO UPDATE SET report_id=EXCLUDED.report_id,selected_at=now()",
    [user.id, workspace.id],
  );
  return workspace;
}

// Compare only complete, fully assessable free snapshots. A model or rubric change
// can move the score even when the report itself has not improved.
export async function snapshotHistory(user: Identity, reportId: string) {
  return query<{
    id: string;
    title: string;
    reporting_period: string;
    score: number;
    framework: string;
  }>(
    `WITH current_report AS (
       SELECT r.*,v.id AS review_id,v.version,v.framework FROM director.reports r
       JOIN director.reviews v ON v.report_id=r.id AND v.framework=r.free_perspective
       WHERE ${accessPredicate} AND r.id=$2 AND r.commercial_model='snapshot_v1'
         AND v.status='complete' AND lower(trim(r.organisation)) NOT IN ('','unknown','organisation unknown')
         AND nullif(trim(r.reporting_period),'') IS NOT NULL
     ), comparable AS (
       SELECT v.id,r.title,r.reporting_period,v.framework,r.created_at,
         (v.result->'scores'->v.framework->>'overall')::float8 AS score,
         r.id = c.id AS is_current
       FROM current_report c JOIN director.reports r ON lower(trim(r.organisation))=lower(trim(c.organisation))
       JOIN director.reviews v ON v.report_id=r.id AND v.framework=c.framework AND v.version=c.version
       JOIN director.processing_events m ON m.review_id=v.id AND m.stage=14 AND m.status='complete'
       JOIN director.processing_events cm ON cm.review_id=c.review_id AND cm.stage=14 AND cm.status='complete' AND cm.model=m.model
       WHERE ${accessPredicate} AND r.commercial_model='snapshot_v1' AND r.free_perspective=c.framework AND v.status='complete'
         AND m.model IS NOT NULL AND (v.result->'scores'->v.framework->>'coverage')::int=20
         AND v.result->'scores'->v.framework->>'provisional'='false'
         AND nullif(trim(r.reporting_period),'') IS NOT NULL
         AND (r.id=c.id OR (r.sha256<>c.sha256 AND lower(trim(r.reporting_period))<>lower(trim(c.reporting_period))))
     ), by_period AS (
       SELECT DISTINCT ON(lower(trim(reporting_period))) * FROM comparable
       WHERE score BETWEEN 0 AND 100 ORDER BY lower(trim(reporting_period)),is_current DESC,created_at DESC,id
     )
     SELECT id,title,reporting_period,score,framework FROM by_period
     WHERE EXISTS(SELECT 1 FROM by_period WHERE is_current) AND (SELECT count(*) FROM by_period)>1
     ORDER BY is_current DESC,created_at DESC LIMIT 6`,
    [user.accessIds || [user.id], reportId],
  );
}
