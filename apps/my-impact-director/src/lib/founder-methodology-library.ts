import { query } from "./db";
import { paidQualityVersion } from "./paid-release";
import type { MethodologyDefinition } from "./methodology-definitions";
import { consentVersion } from "./impact-definitions";
import type { Framework } from "./rubric";

export type MethodologyRecord = {
  framework: Framework;
  version: string;
  definition: MethodologyDefinition;
  activated: string | null;
  deployment: string | null;
  completed: number;
  first_completed: string | null;
};

const historicalRuns = `
 SELECT v.report_id, f.framework, regexp_replace(v.version,'(-snapshot-v1)?-(excellence|claims|report)$','') version,
   v.updated_at completed, v.intelligence_config, CASE WHEN v.version LIKE '%-snapshot-v1-%' THEN 'Snapshot' ELSE 'Everyday' END tier,
   (v.result->'scores'->f.framework->>'overall')::numeric score, v.initiated_by actor
 FROM director.reviews v
 CROSS JOIN LATERAL jsonb_object_keys(CASE WHEN jsonb_typeof(v.result->'scores')='object' THEN v.result->'scores' ELSE '{}'::jsonb END) f(framework)
 WHERE v.status='complete' AND f.framework IN ('report','claims','excellence')
 UNION ALL
 SELECT p.report_id,p.framework,p.methodology_version,p.next_attempt_at,p.intelligence_config,
   initcap(o.tier), (p.result#>>'{quality,overall}')::numeric,o.owner_id
 FROM director.paid_perspectives p JOIN director.assessment_orders o ON p.order_id=o.id
 WHERE p.result IS NOT NULL AND p.reused_order_id IS NULL AND o.state='paid'
 AND p.result#>>'{quality,version}'='${paidQualityVersion}'
`;

export function methodologyRecords(framework: string | null = null) {
  return query<MethodologyRecord>(
    `WITH runs AS (${historicalRuns}), counts AS (
       SELECT framework,version,count(*)::int completed,min(completed) first_completed FROM runs GROUP BY 1,2
     )
     SELECT m.framework,m.version,m.definition,r.activated_at activated,r.deployment_id deployment,
       coalesce(c.completed,0) completed,c.first_completed
     FROM director.methodology_versions m
     LEFT JOIN counts c USING(framework,version)
     LEFT JOIN director.methodology_releases r USING(framework,version)
     WHERE ($1::text IS NULL OR m.framework=$1) ORDER BY m.framework,string_to_array(m.version,'.')::int[] DESC`,
    [framework],
  );
}

export type BenchmarkCohort = {
  framework: Framework;
  version: string;
  intelligence: string;
  model: string;
  config_id: string | null;
  effort: string;
  tier: string;
  reports: number;
  average: string | null;
};

export function benchmarkCohorts() {
  return query<BenchmarkCohort>(
    `
    WITH runs AS (${historicalRuns}), eligible AS (
      SELECT DISTINCT ON (x.framework,x.version,x.intelligence_config,x.tier,r.sha256)
        x.framework,x.version,x.intelligence_config,x.tier,r.sha256,x.score
      FROM runs x JOIN director.reports r ON r.id=x.report_id
      JOIN director.users actor ON actor.id=x.actor AND actor.account_class='customer' AND actor.retired_at IS NULL
      JOIN director.users owner ON owner.id=r.owner_id AND owner.account_class='customer' AND owner.retired_at IS NULL
      JOIN director.methodology_versions method USING(framework,version)
      JOIN LATERAL (
        SELECT granted,version FROM director.impact_permissions p
        WHERE p.report_id=r.id AND scope='aggregate-research-and-benchmarking'
        ORDER BY id DESC LIMIT 1
      ) permission ON permission.granted AND permission.version=$1
      WHERE r.expires_at>now() AND r.origin='customer' AND x.score IS NOT NULL
        AND coalesce(actor.canonical_owner_id,actor.id)=coalesce(owner.canonical_owner_id,owner.id)
      ORDER BY x.framework,x.version,x.intelligence_config,x.tier,r.sha256,x.completed DESC
    )
    SELECT framework,version,coalesce(intelligence_config->>'protocol','Unverified') intelligence,
      coalesce(intelligence_config#>>'{scoring,model}','Unverified') model,
      encode(sha256(convert_to(intelligence_config::text,'UTF8')),'hex') config_id,
      coalesce(intelligence_config#>>'{scoring,reasoningEffort}','Unverified') effort,
      tier,count(*)::int reports,
      CASE WHEN count(*)>=5 AND intelligence_config IS NOT NULL THEN round(avg(score),2) END average
    FROM eligible GROUP BY framework,version,intelligence_config,tier ORDER BY framework,version DESC,tier,intelligence,model`,
    [consentVersion],
  );
}
