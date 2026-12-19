import { z } from "zod";
import { query, transaction } from "./db";
import { inspectionConsent } from "./founder-consent";
import {
  earnedAssessmentOrder,
  founderAssessmentOrder,
} from "./assessment-entitlement-sql";
import { paidAssessmentGenerationSQL } from "./paid-assessment-progress";
import { AppError } from "./security";
import type { Claim, Criterion } from "./assessment";
import {
  methodologyVersion,
  recoverableMethodologies,
} from "./methodology-definitions";
import type { ReviewResult } from "./pipeline";
import type { PaidReport } from "./paid-assessments";
import type { Framework } from "./rubric";

import {
  libraryScopes,
  libraryTypes,
  libraryStatuses,
  librarySort,
  type AssessmentStatus,
  type AssessmentScope,
  type AssessmentType,
  type Scores,
} from "./assessment-library-labels";
export {
  assessmentLibraryPath,
  libraryScopes,
  libraryTypes,
  libraryStatuses,
  librarySort,
} from "./assessment-library-labels";
const orders: Record<keyof typeof librarySort, string> = {
  recent: "assessed DESC",
  earliest: "assessed ASC",
  excellence: "(scores->>'excellence')::numeric DESC NULLS LAST",
  claims: "(scores->>'claims')::numeric DESC NULLS LAST",
  report: "(scores->>'report')::numeric DESC NULLS LAST",
  cost: "cost DESC NULLS LAST",
  time: "duration DESC NULLS LAST",
};
type Params = Record<string, string | string[] | undefined>;
const option = <T extends Record<string, string>>(
  choices: T,
  value: unknown,
) =>
  typeof value === "string" && Object.hasOwn(choices, value)
    ? (value as keyof T)
    : undefined;
const text = (v: unknown, length: number) =>
  typeof v === "string" ? v.trim().slice(0, length) : "";
const day = (v: unknown) => z.iso.date().safeParse(v).data ?? "";
export function libraryFilters(params: Params) {
  return {
    q: text(params.q, 150),
    scope: option(libraryScopes, params.scope) ?? "all",
    type: option(libraryTypes, params.type) ?? "",
    methodology:
      option({ excellence: "", claims: "", report: "" }, params.methodology) ??
      "",
    model: text(params.model, 80),
    version: text(params.version, 24),
    intelligence: text(params.intelligence, 64),
    status: option(libraryStatuses, params.status) ?? "",
    from: day(params.from),
    to: day(params.to),
    sort: option(librarySort, params.sort) ?? "recent",
    page: Math.min(10000, Math.max(1, Math.floor(Number(params.page) || 1))),
  };
}
const source = `
  SELECT r.id,r.title,r.organisation,r.sha256,r.reporting_period,r.created_at AS uploaded,r.commercial_model,
    r.owner_id,r.initiated_by,r.origin,r.quality_consent,r.founder_source_consent,
    coalesce(u.canonical_owner_id,u.id) canonical_owner,u.account_class,
    CASE WHEN u.email_verified_at IS NOT NULL AND NOT u.is_anonymous THEN nullif(u.name,'') END owner_name,
    CASE WHEN u.email_verified_at IS NOT NULL AND NOT u.is_anonymous THEN nullif(u.email,'') END owner_email
  FROM director.reports r LEFT JOIN director.users u ON u.id=r.owner_id
  WHERE r.expires_at>now()
`;
const scopes = (
  test: string,
  actor: string,
  owner: string,
  className: string,
) => `CASE
  WHEN ${test} THEN 'experiment'
  WHEN ${actor}=$1 OR ${owner}=$1 THEN 'mine'
  WHEN ${className}='customer' THEN 'customer'
  ELSE 'unknown' END`;

// Projection of the same saved v2.1 fields reportTotal uses when reopening a review.
const freeScore = `CASE
  WHEN (v.result->'scores'->f.framework->>'provisional') IS DISTINCT FROM 'true'
    AND (v.result->'scores'->f.framework->>'overall') IS NOT NULL
    THEN coalesce(v.result->'scores'->f.framework->>'unroundedOverall',v.result->'scores'->f.framework->>'overall')::numeric
  WHEN f.framework='report' AND v.result ? 'displayOverall' THEN (v.result->>'displayOverall')::numeric
  WHEN f.framework='report' AND v.result->>'version' LIKE '2.1.%'
    AND v.result#>>'{editorial,scoreConsistency}'='consistent'
    AND coalesce((v.result#>>'{scores,report,coverage}')::int,0)>=22
    AND jsonb_array_length(v.result#>'{scores,report,principles}')=5
    AND NOT EXISTS (SELECT 1 FROM jsonb_array_elements(v.result#>'{scores,report,principles}') p
      WHERE coalesce((p->>'coverage')::int,0)<4 OR p->>'score' IS NULL)
    AND jsonb_array_length(v.result#>'{visualInspection,pages}')>0
    AND (v.result#>'{visualInspection,pages}') @> (v.result#>'{artDirector,requiredPages}')
    THEN (v.result#>>'{qualityControl,calculatedOverall}')::numeric
  END`;

// Booking permission belongs to the guest who shared the report. An ordinary
// enquiry can share its linked free review without granting access to a purchase.
const paidConsent = `(
  (r.quality_consent AND coalesce(buyer.canonical_owner_id,buyer.id)=OWNER)
  OR EXISTS (
    SELECT 1 FROM director.enquiries e
    JOIN director.reviews linked ON linked.id=e.review_id
    JOIN director.users guest ON guest.id=e.owner_id
    WHERE linked.report_id=r.id AND e.calendar_founding_place IS NOT NULL AND e.share_review
      AND coalesce(guest.canonical_owner_id,guest.id)=coalesce(buyer.canonical_owner_id,buyer.id)
  ))`;
const stages = `
    SELECT v.id::text run,v.id review,r.id report,f.framework,
      CASE WHEN v.version LIKE '%-snapshot-v1-%' OR r.commercial_model='snapshot_v1' THEN 'free' ELSE 'everyday' END tier,
      ${scopes("r.origin='test' OR v.origin='test' OR r.account_class='test'", "coalesce(initiator.canonical_owner_id,v.initiated_by,r.initiated_by)", "r.canonical_owner", "r.account_class")} scope,
      CASE WHEN v.status='complete' AND v.result IS NOT NULL THEN 'completed'
        WHEN v.status='failed' THEN 'interrupted' WHEN v.status='running' THEN 'reviewing'
        WHEN v.status='queued' THEN 'queued' ELSE 'unavailable' END status,
      v.version methodology,coalesce(v.intelligence_config,v.result#>'{assessmentProcess,configuration}') intelligence_config,v.created_at started,v.updated_at assessed,
      CASE WHEN v.result IS NOT NULL THEN ${freeScore} END score,
      CASE WHEN v.status='complete' THEN coalesce((v.result#>>'{assessmentProcess,elapsedMs}')::numeric,extract(epoch FROM (v.updated_at-v.created_at))*1000) END duration,
      nullif(v.cost_usd,0) fallback_cost,
      coalesce(nullif(v.result#>>'{assessmentProcess,promptVersion}',''),'') prompt_version,
      ARRAY(SELECT DISTINCT effort FROM unnest(ARRAY[
        v.result#>>'{assessmentProcess,configuration,director,reasoningEffort}',
        v.result#>>'{assessmentProcess,configuration,scoring,reasoningEffort}',
        v.result#>>'{assessmentProcess,configuration,audit,reasoningEffort}']) effort WHERE effort IS NOT NULL) saved_reasoning,
      ARRAY(SELECT jsonb_array_elements_text(coalesce(v.result#>'{assessmentProcess,models}','[]'))) saved_models,
      CASE WHEN initiator.email_verified_at IS NOT NULL AND NOT initiator.is_anonymous THEN coalesce(nullif(initiator.name,''),nullif(initiator.email,'')) END initiated,
      ${inspectionConsent} consent
    FROM reports r JOIN director.reviews v ON v.report_id=r.id
    LEFT JOIN director.users initiator ON initiator.id=coalesce(v.initiated_by,r.initiated_by)
    CROSS JOIN LATERAL (
      SELECT v.framework WHERE v.framework IN ('excellence','claims','report')
      UNION ALL SELECT k FROM jsonb_object_keys(CASE WHEN jsonb_typeof(v.result->'scores')='object' THEN v.result->'scores' ELSE '{}'::jsonb END) k
        WHERE v.framework IS NULL AND k IN ('excellence','claims','report')
      UNION ALL SELECT 'excellence' WHERE v.framework IS NULL AND coalesce(v.result->'scores','{}')='{}'
    ) f(framework)

    UNION ALL
    SELECT o.id::text,o.review_id,r.id,j.framework,o.tier,
      ${scopes("r.origin='test' OR buyer.account_class='test' OR (NOT o.livemode AND NOT (" + founderAssessmentOrder + ")) OR EXISTS(SELECT 1 FROM director.lab_experiments e WHERE e.native_order=o.id)", "coalesce(buyer.canonical_owner_id,o.owner_id)", "coalesce(buyer.canonical_owner_id,o.owner_id)", "buyer.account_class")},
      j.status,j.methodology,j.intelligence_config,j.started,coalesce(j.updated,o.paid_at,o.created_at),j.score,
      CASE WHEN j.status='completed' AND j.updated>=j.started THEN extract(epoch FROM(j.updated-j.started))*1000 END,
      NULL::numeric,'',ARRAY[]::text[],ARRAY(SELECT j.model WHERE j.model IS NOT NULL),
      CASE WHEN buyer.email_verified_at IS NOT NULL AND NOT buyer.is_anonymous THEN coalesce(nullif(buyer.name,''),nullif(buyer.email,'')) END,
      ${paidConsent.replace("OWNER", "r.canonical_owner")}
    FROM reports r JOIN director.assessment_orders o ON o.report_id=r.id
    JOIN director.reviews v ON v.id=o.review_id JOIN director.users buyer ON buyer.id=o.owner_id
    CROSS JOIN LATERAL (
      SELECT j.framework,${paidAssessmentGenerationSQL(true)} status,j.methodology_version methodology,j.intelligence_config,
        j.created_at started,CASE WHEN j.result IS NOT NULL THEN j.next_attempt_at END updated,
        CASE WHEN j.result#>>'{quality,version}'='evidence-v1' THEN (j.result#>>'{quality,overall}')::numeric END score,
        j.model FROM director.paid_perspectives j WHERE j.order_id=o.id
      UNION ALL
      SELECT o.framework,${paidAssessmentGenerationSQL(false)},v.version,NULL::jsonb,j.created_at,
        CASE WHEN j.result IS NOT NULL THEN (SELECT max(c.occurred_at) FROM director.report_ai_costs c WHERE c.order_id=o.id) END,
        NULL::numeric,j.model FROM director.paid_assessments j WHERE j.order_id=o.id
    ) j
    WHERE o.state='paid'
`;
const metrics = `
 SELECT s.*, coalesce(t.cost,s.fallback_cost) cost, t.duration AS model_ms,t.metered_span_ms,t.scoring_reasoning,
   ARRAY(SELECT DISTINCT level FROM unnest(s.saved_reasoning || coalesce(t.reasoning,ARRAY[]::text[])) level) reasoning,
   ARRAY(SELECT DISTINCT m FROM unnest(s.saved_models || coalesce(t.models,ARRAY[]::text[])) m ORDER BY m) models,
   t.calls, t.unmetered, t.tokens_in,t.tokens_out,t.stages,t.last_usage
 FROM stages s
 LEFT JOIN LATERAL(
   SELECT sum(c.cost_usd) cost,sum(c.duration_ms) duration,
      extract(epoch FROM (
        max(c.occurred_at) FILTER(WHERE c.cost_usd>0 AND c.duration_ms IS NOT NULL) -
        min(c.occurred_at-c.duration_ms*interval '1 millisecond') FILTER(WHERE c.cost_usd>0 AND c.duration_ms IS NOT NULL)
      ))*1000 metered_span_ms,
      (array_agg(c.reasoning_effort ORDER BY c.occurred_at DESC)
        FILTER(WHERE c.reasoning_effort IS NOT NULL AND c.cost_usd>0 AND c.error_code IS NULL
          AND c.stage IN ('scoring','criterion_repair')))[1] scoring_reasoning,
      array_agg(DISTINCT c.reasoning_effort) FILTER(WHERE c.reasoning_effort IS NOT NULL) reasoning,
      array_agg(DISTINCT c.model) FILTER(WHERE c.model IS NOT NULL) models,
      count(*)::int calls,count(*) FILTER(WHERE c.incomplete)::int unmetered,
      sum(c.input_tokens) tokens_in,sum(c.output_tokens) tokens_out,
      array_agg(DISTINCT coalesce(c.error_code,c.retry_reason)) FILTER(WHERE c.error_code IS NOT NULL OR c.retry_reason IS NOT NULL) stages,
      max(c.occurred_at) last_usage
   FROM director.report_ai_costs c
   WHERE (s.run=s.review::text AND c.free_review_id=s.review)
      OR (s.run<>s.review::text AND c.order_id=s.run::uuid AND (c.perspective=s.framework OR (c.perspective IS NULL AND NOT EXISTS(
        SELECT 1 FROM director.paid_perspectives p WHERE p.order_id=c.order_id))))
 ) t ON true
`;

export type LibraryEntry = {
  review: string;
  group_id: string;
  report: string;
  title: string;
  organisation: string;
  uploaded: string;
  reporting_period: string;
  assessed: string;
  scope: AssessmentScope;
  tier: AssessmentType;
  status: AssessmentStatus;
  initiated: string | null;
  models: string[];
  reasoning: string[];
  scores: Scores;
  cost: string | null;
  duration: string | null;
  human: string | null;
  total: number;
};

const grouping = `
  SELECT min(m.review::text)::uuid review, m.grouping AS group_id, m.report,r.title,r.organisation,r.uploaded,r.reporting_period,m.scope,m.tier,
    max(m.assessed) assessed,max(m.initiated) initiated,
    jsonb_object_agg(m.framework,m.score ORDER BY m.assessed) scores,
    CASE WHEN bool_and(m.status='completed') THEN 'completed'
      WHEN bool_or(m.status='reviewing') THEN 'reviewing' WHEN bool_or(m.status='retrying') THEN 'retrying'
      WHEN bool_or(m.status='queued') THEN 'queued' WHEN bool_or(m.status='interrupted') THEN 'interrupted' ELSE 'unavailable' END status,
    ARRAY(SELECT DISTINCT unnest(models) FROM metrics x
      WHERE x.report=m.report AND x.tier=m.tier AND x.scope=m.scope AND (m.tier IN ('free','everyday') OR x.run=m.grouping) ORDER BY 1) AS models,
    ARRAY(SELECT DISTINCT unnest(CASE WHEN scoring_reasoning IS NOT NULL THEN ARRAY[scoring_reasoning] ELSE reasoning END) FROM metrics x
      WHERE x.report=m.report AND x.tier=m.tier AND x.scope=m.scope AND (m.tier IN ('free','everyday') OR x.run=m.grouping) ORDER BY 1) AS reasoning,
    sum(m.cost / CASE WHEN m.run=m.review::text THEN (SELECT count(*) FROM stages dup WHERE dup.run=m.run) ELSE 1 END) cost,
    CASE WHEN m.tier IN ('free','everyday') THEN max(m.duration)
      WHEN bool_and(m.status='completed') THEN coalesce(max(m.metered_span_ms),extract(epoch FROM (max(m.assessed)-min(m.started)))*1000) END duration,
    (SELECT CASE WHEN e.calendar_founding_place IS NOT NULL THEN 'Booked' ELSE initcap(e.status) END
      FROM director.enquiries e JOIN director.reviews human_review ON human_review.id=e.review_id
      WHERE human_review.report_id=m.report AND e.service IN ('discussion','expert-review','human-director')
      ORDER BY e.created_at DESC LIMIT 1) human,
    r.owner_name,r.owner_email,array_agg(DISTINCT m.framework) frameworks
  FROM (SELECT x.*,CASE WHEN x.tier IN ('free','everyday') THEN x.report::text ELSE x.run END grouping
    FROM metrics x) m
  JOIN reports r ON r.id=m.report
  GROUP BY m.report,r.title,r.organisation,r.uploaded,r.reporting_period,m.scope,m.tier,m.grouping,r.owner_name,r.owner_email
`;

export async function listLibrary(actor: string, params: Params) {
  const f = libraryFilters(params);
  const rows = await query<LibraryEntry>(
    `WITH reports AS MATERIALIZED (${source} AND ($2='' OR strpos(lower(concat_ws(' ',r.title,r.organisation,
      CASE WHEN u.email_verified_at IS NOT NULL AND NOT u.is_anonymous THEN u.name END,
      CASE WHEN u.email_verified_at IS NOT NULL AND NOT u.is_anonymous THEN u.email END)),lower($2))>0)),
    stages AS MATERIALIZED (${stages}),
    metrics AS MATERIALIZED (${metrics}), library AS (${grouping})
    SELECT review,group_id,report,title,organisation,uploaded,reporting_period,scope,tier,assessed,initiated,scores,status,models,reasoning,cost,duration,human,
      count(*) OVER()::int total
    FROM library WHERE ($3='all' OR scope=$3) AND ($4='' OR $4=ANY(frameworks)) AND ($5='' OR tier=$5)
      AND ($6='' OR status=$6) AND ($7='' OR EXISTS(SELECT 1 FROM unnest(models) model WHERE strpos(lower(model),lower($7))>0))
      AND EXISTS(SELECT 1 FROM stages s WHERE s.report=library.report AND s.scope=library.scope AND s.tier=library.tier
        AND (library.tier IN ('free','everyday') OR s.run=library.group_id)
        AND ($11='' OR (s.framework=$4 OR $4='') AND regexp_replace(s.methodology,'(-snapshot-v1)?-(excellence|claims|report)$','')=$11)
        AND ($12='' OR (s.framework=$4 OR $4='') AND (s.intelligence_config->>'protocol'=$12 OR encode(sha256(convert_to(s.intelligence_config::text,'UTF8')),'hex')=$12))
        AND (nullif($8,'')::date IS NULL OR s.assessed >= nullif($8,'')::date)
        AND (nullif($9,'')::date IS NULL OR s.assessed < nullif($9,'')::date + 1))
    ORDER BY ${orders[f.sort]},report,review,tier,group_id LIMIT 24 OFFSET $10`,
    [
      actor,
      f.q,
      f.scope,
      f.methodology,
      f.type,
      f.status,
      f.model,
      f.from,
      f.to,
      (f.page - 1) * 24,
      f.version,
      f.intelligence,
    ],
  );
  return { rows, filters: f };
}

export type LibraryRun = {
  run: string;
  review: string;
  report: string;
  framework: Framework;
  tier: AssessmentType;
  scope: AssessmentScope;
  status: AssessmentStatus;
  methodology: string | null;
  intelligence_config: Record<string, unknown> | null;
  intelligence_id: string | null;
  score: string | null;
  calculated: string | null;
  started: string;
  assessed: string;
  duration: string | null;
  model_ms: string | null;
  metered_span_ms: string | null;
  scoring_reasoning: string | null;
  cost: string | null;
  calls: number;
  unmetered: number;
  models: string[];
  reasoning: string[] | null;
  prompt_version: string | null;
  tokens_in: string | null;
  tokens_out: string | null;
  stages: string[] | null;
  last_usage: string | null;
  initiated: string | null;
  title: string;
  organisation: string;
  uploaded: string;
  reporting_period: string;
  view: boolean;
  source: boolean;
  owned: boolean;
  pages: number | null;
  pixels: number | null;
  visual_pages: number[] | null;
  published: boolean;
  viewed: string | null;
  source_version: string | null;
};

const related = `r.id=(SELECT report_id FROM director.reviews WHERE id=$2)
  OR (r.sha256,r.organisation)=(SELECT base.sha256,base.organisation FROM director.reviews root
     JOIN director.reports base ON base.id=root.report_id WHERE root.id=$2 AND base.expires_at>now())`;
const ownsPaid = `EXISTS (SELECT 1 FROM director.assessment_orders own JOIN director.users buyer ON buyer.id=own.owner_id
  WHERE own.id=m.run::uuid AND coalesce(buyer.canonical_owner_id,buyer.id)=$1)`;
export async function libraryHistory(actor: string, review: string) {
  return query<LibraryRun>(
    `WITH reports AS MATERIALIZED (${source} AND (${related})), stages AS MATERIALIZED (${stages}), metrics AS (${metrics})
    SELECT m.*,r.title,r.organisation,r.uploaded,r.reporting_period,left(r.sha256,12) source_version,
      encode(sha256(convert_to(m.intelligence_config::text,'UTF8')),'hex') AS intelligence_id,
      CASE WHEN m.run=m.review::text THEN v.first_viewed_at END viewed,
      (CASE WHEN m.run=m.review::text THEN r.canonical_owner=$1 ELSE ${ownsPaid} END) OR m.consent AS view,
      r.canonical_owner=$1 AS owned,(r.canonical_owner=$1 OR r.founder_source_consent) AS source,
      CASE WHEN m.run=m.review::text THEN jsonb_array_length(v.result#>'{visualInspection,pages}')
        ELSE jsonb_array_length(p.visual_evidence) END pages,
      CASE WHEN m.framework='report' AND m.run=m.review::text THEN v.result#>>'{qualityControl,calculatedOverall}' END calculated,
      CASE WHEN m.run=m.review::text THEN (v.result#>>'{visualInspection,resolution}')::int
        WHEN m.framework='report' AND EXISTS(SELECT 1 FROM director.paid_page_renders pr WHERE pr.report_id=r.id AND pr.render_version='pdfjs-1600-jpeg85-v1') THEN 1600 END pixels,
      CASE WHEN m.run=m.review::text THEN v.result#>'{visualInspection,pages}'
        WHEN jsonb_array_length(p.visual_evidence)>0 THEN (SELECT jsonb_agg(x->'page' ORDER BY (x->>'page')::int) FROM jsonb_array_elements(p.visual_evidence) x)
        ELSE p.result#>'{designAudit,inspectedPages}' END visual_pages,
      EXISTS(SELECT 1 FROM director.publication_links l WHERE l.review_id=m.review
        AND CASE WHEN m.run=m.review::text THEN true ELSE l.ultimate AND l.ultimate_publisher=(SELECT owner_id FROM director.assessment_orders WHERE id=m.run::uuid) END) published
    FROM metrics m JOIN reports r ON r.id=m.report JOIN director.reviews v ON v.id=m.review
    LEFT JOIN director.paid_perspectives p ON m.run<>m.review::text AND p.order_id=m.run::uuid AND p.framework=m.framework
    ORDER BY m.assessed DESC,m.run,m.framework`,
    [actor, review],
  );
}

type FindingNote = z.infer<typeof findingNote>;
export const findingNote = z
  .object({
    score: z.number().min(0).max(100).nullable(),
    criterion: z.string().max(100),
    scope: z
      .enum(["report", "methodology", "category", "criterion"])
      .optional(),
    category: z.string().max(120).optional(),
    flag: z.enum([
      "observation",
      "generous",
      "harsh",
      "unsupported",
      "missed_evidence",
      "useful",
      "investigate",
    ]),
    note: z.string().trim().min(5).max(4000),
    reviewer: z.string().trim().max(120),
  })
  .strict();
export type RecordedNote = FindingNote & { id: string; created_at: string };

export async function inspectLibraryRun(
  actor: string,
  run: string,
  framework: Framework,
  reason: string,
  note?: FindingNote,
) {
  return transaction(async (c) => {
    await c.query(
      `SELECT id FROM director.reports WHERE id=coalesce(
      (SELECT report_id FROM director.reviews WHERE id=$1),
      (SELECT report_id FROM director.assessment_orders WHERE id=$1)
    ) FOR SHARE`,
      [run],
    );
    const {
      rows: [selected],
    } = await c.query<{
      report: string;
      review: string;
      paid: PaidReport | null;
      free: ReviewResult | null;
      version: string | null;
      privateFindings: Criterion[] | null;
      claims: Claim[] | null;
      visual: { page: number; readable: boolean; description: string }[] | null;
    }>(
      `WITH allowed AS MATERIALIZED (
        SELECT r.id report,v.id review,v.result free,NULL::jsonb paid,NULL::jsonb visual,v.version,
          private.criteria AS "privateFindings",CASE WHEN $3='claims' THEN coalesce(nullif(v.result->'claims','[]'::jsonb),r.understanding_claims) END claims
        FROM director.reviews v JOIN director.reports r ON r.id=v.report_id JOIN director.users owner ON owner.id=r.owner_id
        LEFT JOIN director.review_founder_evidence private ON private.review_id=v.id
        WHERE v.id=$2 AND (v.framework=$3 OR (v.framework IS NULL AND v.result->'scores' ? $3))
        AND r.expires_at>now() AND (coalesce(owner.canonical_owner_id,owner.id)=$1 OR ${inspectionConsent})
        UNION ALL
        SELECT r.id,o.review_id,NULL::jsonb,j.result,j.visual,j.version,NULL::jsonb,
          CASE WHEN $3='claims' THEN r.understanding_claims END
        FROM director.assessment_orders o JOIN director.reports r ON r.id=o.report_id JOIN director.reviews v ON v.id=o.review_id
        JOIN director.users buyer ON buyer.id=o.owner_id JOIN director.users owner ON owner.id=r.owner_id
        CROSS JOIN LATERAL (
          SELECT CASE WHEN p.founder_claim_analysis IS NOT NULL THEN
            p.result || jsonb_build_object('claimAnalysis',p.founder_claim_analysis) ELSE p.result END result,
            p.visual_evidence visual,p.methodology_version version FROM director.paid_perspectives p
          WHERE p.order_id=o.id AND p.framework=$3
          UNION ALL SELECT p.result,NULL::jsonb,v.version FROM director.paid_assessments p WHERE p.order_id=o.id AND o.framework=$3
        ) j
        WHERE o.id=$2 AND r.expires_at>now() AND ${earnedAssessmentOrder}
        AND (coalesce(buyer.canonical_owner_id,buyer.id)=$1 OR ${paidConsent.replace("OWNER", "coalesce(owner.canonical_owner_id,owner.id)")})
      )
      SELECT * FROM allowed WHERE free IS NOT NULL OR paid IS NOT NULL`,
      [actor, run, framework],
    );
    if (!selected)
      throw new AppError(
        403,
        "Current owner permission is required to inspect this assessment.",
      );
    await c.query(
      `INSERT INTO director.audit(actor_id,action,resource_id,reason,metadata)
       VALUES($1,'inspect-assessment-library',$2,$3,jsonb_build_object('framework',$4::text,'report',$5::text))`,
      [actor, run, reason, framework, selected.report],
    );
    const version = methodologyVersion(framework, selected.version);
    const definition = recoverableMethodologies.find(
      (method) => method.framework === framework && method.version === version,
    );
    if (note) {
      if (
        note.scope === "category" &&
        !definition?.categories.some(
          (category) => category.name === note.category,
        )
      )
        throw new AppError(400, "Select a category from this methodology.");
      if (note.scope === "criterion" && !note.criterion)
        throw new AppError(400, "Select a criterion from this assessment.");
      const knownCriteria =
        selected.paid?.sections.flatMap((section) => section.criteria ?? []) ??
        selected.privateFindings ??
        selected.free?.scores[framework]?.principles.flatMap((p) => p.tests) ??
        [];
      if (note.criterion && !knownCriteria.some((c) => c.id === note.criterion))
        throw new AppError(
          400,
          "Select a criterion from this saved assessment.",
        );
      await c.query(
        `INSERT INTO director.assessment_human_notes(report_id,run_id,framework,recorded_by,data)
         VALUES($1,$2,$3,$4,$5)`,
        [selected.report, run, framework, actor, note],
      );
    }
    return { ...selected, definition };
  });
}

export async function libraryNotes(
  report: string,
  run: string,
  framework: Framework,
  actor?: string,
) {
  return query<RecordedNote>(
    `SELECT id,created_at,data->'score' score,data->>'criterion' criterion,
         data->>'scope' scope,data->>'category' category,
         data->>'flag' flag,data->>'note' note,data->>'reviewer' reviewer
       FROM director.assessment_human_notes WHERE report_id=$1 AND ((run_id=$2 AND framework=$3)
         OR (recorded_by=$4 AND data->>'scope'='report'))
       ORDER BY created_at DESC,id`,
    [report, run, framework, actor ?? null],
  );
}
export async function addLibraryNote(
  actor: string,
  run: string,
  framework: Framework,
  data: FindingNote,
) {
  await inspectLibraryRun(
    actor,
    run,
    framework,
    "Recorded independent assessment quality feedback",
    data,
  );
}
