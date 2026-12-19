import { designIntelligence } from "./assessment-intelligence";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { aiAvailable, modelRates } from "./ai";
import { policyRecord } from "./commercial-policy";
import { type CommercialPolicy } from "./commercial-policy-types";
import { query } from "./db";
import { ANCHORS, FRAMEWORKS, criteria, type Framework } from "./rubric";
import { REPORT_SCORING, reportWeightsFor } from "./report-methodology";
import { freePerspectives } from "./snapshot-choice";

export const products = ["free", "advanced", "ultimate"] as const;
export type Product = (typeof products)[number];
export const productName = {
  free: "Free assessment",
  advanced: "Advanced AI (archive)",
  ultimate: "Ultimate AI",
};

type Manifest = {
  revision: string | null;
  dirty: boolean;
  builtAt: string;
  deploymentId: string | null;
  sha: string;
  values: Record<
    string,
    string | number | boolean | null | { path: string; schedule: string }[]
  >;
  sources: Record<string, string>;
};
export type LiveConfiguration = {
  id: string;
  codeHash: string;
  revision: string | null;
  environment: string;
  manifest: Manifest;
  commercial: { revision: number; policy: CommercialPolicy };
  runtime: {
    reviewsEnabled: boolean;
    aiAvailable: boolean;
    freeOptions: string[];
    criteriaCounts: number[];
    methods?: Record<
      Framework,
      { tests: number; principles: number; version: string | null }
    >;
    textAnchors?: readonly string[];
    designScoring?: string;
    designIntelligence?: typeof designIntelligence;
    designWeights?: { name: string; weight: number }[];
    rates?: Record<Product, { input: number; output: number }>;
  };
  firstVerifiedAt: string | null;
  verifiedAt: string | null;
};

async function deployedManifest(): Promise<Manifest | null> {
  for (const root of [
    process.cwd(),
    join(process.cwd(), "apps/my-impact-director"),
  ]) {
    try {
      return JSON.parse(
        await readFile(
          join(root, "artifacts/assessment-configuration.json"),
          "utf8",
        ),
      ) as Manifest;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
  }
  return null;
}

export async function readLiveConfiguration(
  record = false,
): Promise<LiveConfiguration | null> {
  const manifest = await deployedManifest();
  if (!manifest) return null;
  const commercial = await policyRecord();
  const methods = Object.fromEntries(
    FRAMEWORKS.map((framework) => {
      const version =
        manifest.values[framework === "report" ? "designVersion" : "version"];
      const tests = criteria(framework);
      return [
        framework,
        {
          tests: tests.length,
          principles: new Set(tests.map((r) => r.principle)).size,
          version: typeof version === "string" ? version : null,
        },
      ];
    }),
  ) as NonNullable<LiveConfiguration["runtime"]["methods"]>;
  const runtime = {
    reviewsEnabled: process.env.REVIEWS_ENABLED === "true",
    aiAvailable: aiAvailable(),
    freeOptions: commercial.policy.freeReports
      ? freePerspectives(commercial.policy)
      : [],
    criteriaCounts: FRAMEWORKS.map((framework) => methods[framework].tests),
    methods,
    textAnchors: ANCHORS,
    designScoring: REPORT_SCORING,
    designIntelligence,
    designWeights: [...new Set(criteria("report").map((x) => x.principle))].map(
      (name, i) => ({ name, weight: reportWeightsFor()[i] }),
    ),
    rates: {
      free: modelRates(commercial.policy.snapshotModel),
      advanced: modelRates(commercial.policy.advancedModel),
      ultimate: modelRates(commercial.policy.ultimateModel),
    },
  };
  const environment = process.env.VERCEL_ENV ?? "local";
  const codeHash = createHash("sha256")
    .update(JSON.stringify([manifest.sha, commercial, runtime]))
    .digest("hex")
    .slice(0, 16);
  const id = createHash("sha256")
    .update(
      JSON.stringify([
        environment,
        manifest.revision,
        manifest.deploymentId,
        codeHash,
      ]),
    )
    .digest("hex")
    .slice(0, 24);
  const config = {
    id,
    codeHash,
    revision: manifest.revision,
    environment,
    manifest,
    commercial,
    runtime,
  };
  if (!record) return { ...config, firstVerifiedAt: null, verifiedAt: null };
  const [row] = await query<{ firstVerifiedAt: string; verifiedAt: string }>(
    `INSERT INTO director.lab_configurations(id,revision,environment,config) VALUES($1,$2,$3,$4)
    ON CONFLICT(id) DO UPDATE SET last_verified_at=now()
    RETURNING first_verified_at AS "firstVerifiedAt",last_verified_at AS "verifiedAt"`,
    [id, manifest.revision, environment, config],
  );
  return { ...config, ...row };
}

export async function configurationHistory(environment?: string) {
  return query<{
    id: string;
    revision: string | null;
    environment: string;
    firstVerifiedAt: string;
    verifiedAt: string;
    codeHash: string;
  }>(
    `SELECT id,revision,environment,first_verified_at AS "firstVerifiedAt",last_verified_at AS "verifiedAt",
      config->>'codeHash' AS "codeHash" FROM director.lab_configurations
    WHERE ($1::text IS NULL OR environment=$1) ORDER BY first_verified_at DESC LIMIT 50`,
    [environment ?? null],
  );
}
export async function savedConfiguration(id: string) {
  const [row] = await query<{
    config: LiveConfiguration;
    firstVerifiedAt: string;
    verifiedAt: string;
  }>(
    `SELECT config,first_verified_at AS "firstVerifiedAt",last_verified_at AS "verifiedAt"
    FROM director.lab_configurations WHERE id=$1`,
    [id],
  );
  if (row)
    return {
      ...row.config,
      firstVerifiedAt: row.firstVerifiedAt,
      verifiedAt: row.verifiedAt,
    };
}
export function routedModel(
  configuration: LiveConfiguration,
  product: Product,
) {
  const p = configuration.commercial.policy;
  return product === "free"
    ? p.snapshotModel
    : product === "advanced"
      ? p.advancedModel
      : p.ultimateModel;
}
export function productEconomics(c: LiveConfiguration, p: Product) {
  const policy = c.commercial.policy,
    model = routedModel(c, p),
    rates = c.runtime.rates?.[p] ?? null;
  if (p === "free")
    return {
      model,
      rates,
      price: 0,
      minimum: 0,
      estimate: null,
      aiMargin: null,
      variableMargin: null,
      terms: null,
    };
  const t = policy.tiers[p],
    net =
      policy.taxBps === null ? null : t.suggested / (1 + policy.taxBps / 10000);
  const knownFees =
    net !== null &&
    policy.paymentFixedPence !== null &&
    policy.paymentFeeBps !== null &&
    t.labour !== null &&
    t.overhead !== null;
  return {
    model,
    rates,
    price: t.suggested,
    minimum: t.minimum,
    estimate: t.ai,
    aiMargin: net === null || t.ai === null ? null : (net - t.ai) / net,
    variableMargin:
      net === null || t.ai === null || !knownFees
        ? null
        : (net -
            t.ai -
            t.labour! -
            t.overhead! -
            policy.paymentFixedPence! -
            (t.suggested * policy.paymentFeeBps!) / 10000) /
          net,
    terms: t,
  };
}

export type DeploymentMetrics = {
  tier: Product;
  runs: number;
  complete: number;
  failed: number;
  priced: number;
  mean: number | null;
  median: number | null;
  highest: number | null;
  seconds: number | null;
  calls: number | null;
  errorEvents: number | null;
  retried: number | null;
  input: number | null;
  output: number | null;
  reasoning: number | null;
  cached: number | null;
  cacheInput: number | null;
  models: string[];
  incomplete: number;
  cacheSamples: number;
};
export async function productionMetrics(days = 30) {
  return query<DeploymentMetrics>(
    `WITH recent_orders AS (
    SELECT id,tier,processing_cost_usd FROM director.assessment_orders
    WHERE created_at>=now()-make_interval(days=>$1) AND livemode AND state='paid' AND bundle AND tier IN ('advanced','ultimate')
  ), paid AS (
    SELECT o.tier, p.complete,p.failed,
      CASE WHEN p.complete AND c.calls>0 AND NOT c.incomplete THEN o.processing_cost_usd END AS cost,
      CASE WHEN p.complete THEN p.seconds END AS seconds,c.calls,c.errors AS errors,c.input,c.output,c.reasoning,c.cached,c.cache_input,c.models,
      c.incomplete OR c.calls=0 AS incomplete, CASE WHEN c.errors>0 OR c.repaired THEN true WHEN c.calls>0 AND NOT c.unspecified THEN false END AS retried
    FROM recent_orders o
    JOIN LATERAL(SELECT count(*)=3 AND count(*) FILTER(WHERE result#>>'{quality,version}'='evidence-v1')=3 AS complete,
       coalesce(bool_or(result IS NULL AND attempts>=5),false) AS failed,
       extract(epoch FROM max(next_attempt_at)-min(created_at)) AS seconds
       FROM director.paid_perspectives WHERE order_id=o.id HAVING count(*)>0) p ON true
    CROSS JOIN LATERAL(SELECT count(*) FILTER(WHERE response_id IS NOT NULL OR model IS NOT NULL OR input_tokens>0)::int AS calls,bool_or(stage='criterion_repair') AS repaired,count(*) FILTER(WHERE error_code IS NOT NULL)::int AS errors,
      sum(input_tokens) AS input,sum(output_tokens) AS output,sum(reasoning_tokens) AS reasoning,sum(cached_input_tokens) AS cached,
      sum(input_tokens) FILTER(WHERE cached_input_tokens IS NOT NULL) AS cache_input,
      array_agg(DISTINCT model) FILTER(WHERE model IS NOT NULL) AS models,
      coalesce(bool_or(incomplete OR cost_usd IS NULL),false) AS incomplete,
      coalesce(bool_or(incomplete AND error_code IS NULL),false) AS unspecified
      FROM director.report_ai_costs WHERE order_id=o.id) c
  ), free AS (
    SELECT 'free' AS tier,v.status='complete' AS complete,v.status='failed' AS failed,
      CASE WHEN v.status='complete' AND c.calls>0 AND NOT c.incomplete THEN v.cost_usd END AS cost,
      CASE WHEN v.status='complete' THEN extract(epoch FROM v.updated_at-v.created_at) END AS seconds,
      c.calls,c.errors,c.input,c.output,NULL::bigint AS reasoning,NULL::bigint AS cached,NULL::bigint AS cache_input,c.models,
      c.incomplete OR c.calls=0 AS incomplete,CASE WHEN c.calls>0 OR c.errors>0 THEN c.retried END AS retried
    FROM director.reviews v JOIN director.reports r ON r.id=v.report_id
    CROSS JOIN LATERAL (SELECT count(*) FILTER(WHERE model IS NOT NULL OR response_id IS NOT NULL)::int AS calls,
      count(*) FILTER(WHERE error_code IS NOT NULL)::int AS errors,
      sum(input_tokens) AS input,sum(output_tokens) AS output,
      array_agg(DISTINCT model) FILTER(WHERE model IS NOT NULL) AS models,
      coalesce(bool_or(cost_usd IS NULL AND model IS NOT NULL),false) AS incomplete,
      coalesce(bool_or(attempt>1 OR error_code IS NOT NULL),false) AS retried
      FROM director.processing_events WHERE review_id=v.id) c
    WHERE r.origin='customer' AND r.commercial_model='snapshot_v1' AND v.framework IN ('claims','excellence')
      AND v.created_at>=now()-make_interval(days=>$1)
  ), samples AS (SELECT * FROM paid UNION ALL SELECT * FROM free)
  SELECT s.tier,count(*)::int AS runs,count(*) FILTER(WHERE complete)::int AS complete,
    count(*) FILTER(WHERE failed)::int AS failed,count(cost)::int AS priced,avg(cost)::float8 AS mean,
    percentile_cont(0.5) WITHIN GROUP(ORDER BY cost)::float8 AS median,max(cost)::float8 AS highest,
    avg(seconds)::float8 AS seconds,nullif(sum(calls),0)::float8 AS calls,
    sum(errors)::float8 AS "errorEvents",count(*) FILTER(WHERE retried)::int AS retried,sum(input)::float8 AS input,
    sum(output)::float8 AS output,sum(reasoning)::float8 AS reasoning,sum(cached)::float8 AS cached,sum(cache_input)::float8 AS "cacheInput",
    count(*) FILTER(WHERE cached IS NOT NULL)::int AS "cacheSamples",
    ARRAY(SELECT DISTINCT m FROM samples x CROSS JOIN LATERAL unnest(x.models) m WHERE x.tier=s.tier ORDER BY m) AS models,
    count(*) FILTER(WHERE incomplete)::int AS incomplete FROM samples s GROUP BY s.tier`,
    [days],
  );
}
