import { query } from "./db";
import {
  ARCHIVED_DESIGN_VERSION,
  REPORT_VERSION,
  reportPillars,
  reportWeightsFor,
} from "./report-methodology";
import { reportPillars as legacyPillars } from "./report-methodology-2-0-0";

export const weightings = reportWeightsFor(ARCHIVED_DESIGN_VERSION);

export const cases = [
  {
    name: "Profit Impact",
    original: "profit-diagnostic",
    revised: "profit-terra",
    originalLabel: "Nano · v2.0.1 diagnostic",
    revisedLabel: "Terra High · customer-viewed v2.1.0",
    href: "/founder/assessments?q=Profit+Impact",
    notes: [
      [
        "The founder’s letter establishes the purpose, but p2 asks for a sustained read.",
        "Dense justified paragraphs and uneven spacing still make long passages tiring.",
      ],
      [
        "Headings and recurring pillar signposts make sections easy to find.",
        "The signposts help navigation. Crowded pages and an uneven evidence hierarchy make takeaways harder to find.",
      ],
      [
        "Brand colours, the recurring domino diagrams and a regular grid create a recognisable identity.",
        "Repeated motifs, dense setting and the crowded risk table on p17 limit execution.",
      ],
      [
        "Personal messages and testimonials establish a human voice.",
        "The testimonial and image montage on p20 gives that material little editorial progression.",
      ],
      [
        "Charts give key figures visible prominence.",
        "Tilted pies on pp5–6 and 12 make comparisons harder, and the basis of the figures shifts.",
      ],
    ],
  },
  {
    name: "BoxWise",
    original: "boxwise-astra",
    revised: "boxwise-audit",
    originalLabel: "Astra · 19 of 36 pages",
    revisedLabel: "Visual-first audit · 36 of 36 pages",
    href: "/founder/assessment-lab/experiments/f10be32f-e826-4bf6-a0a3-0f3d7d9ca75a",
    notes: [
      [
        "The programme is explained plainly. The original sample left sustained reading effort unscored.",
        "Short testimonials read well. Tight reverse type and sustained italics make longer passages harder to read.",
      ],
      [
        "Sections give readers a route through the report. Readers still assemble the outcome story themselves.",
        "Scale is easy to locate. Large declarations and mixed metrics make context harder to find.",
      ],
      [
        "There is a recognisable identity and purposeful composition, with limits in typography and contrast.",
        "Pages 12–13, 25 and 36 use composition and colour to vary the pace. Small type and finishing issues remain.",
      ],
      [
        "Participant accounts are specific, but their links to aggregate findings are often implicit.",
        "Ava’s story gives the programme a concrete human focus. One caveat criterion is unscored.",
      ],
      [
        "Figures are easy to scan individually. Venue counts and time periods need reconciliation.",
        "Page 17 mixes end-point percentages and percentage-point changes. Source and uncertainty communication remained partly unassessable.",
      ],
    ],
  },
  {
    name: "4G Capital",
    original: "4g-sol",
    revised: "4g-audit",
    originalLabel: "Sol Medium · 43 of 43 pages",
    revisedLabel: "Visual-first audit · 43 of 43 pages",
    href: "/founder/assessment-lab/experiments/cf31b534-ece0-4acb-9d6e-715a94ad88ce",
    notes: [
      [
        "Direct, finding-led copy reads clearly, with some long paragraphs and repetition.",
        "The copy remains usable. Dense opening paragraphs and shifts between earnings, income and profits add effort.",
      ],
      [
        "The early sample, insights, actions and benchmark snapshot make a clear route (pp3–6).",
        "The early route still works. Smaller qualifications and an over-broad training headline limit emphasis.",
      ],
      [
        "The original rewarded the working grids, distinct typography, colour system and photography.",
        "The grid earns credit. Justified type, repeated chart layouts, loosely connected images and proofing slips limit the rest.",
      ],
      [
        "Client experiences and adverse findings give the report texture and a plausible account of change.",
        "The client examples and challenges still earn credit. The accounts need clearer boundaries around reported change.",
      ],
      [
        "Direct values and takeaways help, but shifting scopes and radar charts impede comparison.",
        "The repeated KUZA ‘before’ label on p22 and repeated radar keys on p38 weaken interpretation.",
      ],
    ],
  },
] as const;

type RawRun = {
  key: string;
  version: string;
  recorded: number | null;
  marks: (number | null)[][] | null;
};

/** Retain fractions until the final total, including categories with four assessable criteria. */
export function weightedDesignRun(
  marks: RawRun["marks"],
  maxima: readonly number[],
) {
  if (
    !marks ||
    marks.length !== maxima.length ||
    marks.some((row) => row?.length !== 5)
  )
    return null;
  const categories = marks.map((values, i) => {
    const assessed = values.filter((v) => v !== null);
    if (assessed.some((v) => !Number.isInteger(v) || v < 0 || v > 4))
      return null;
    const ratio = assessed.length
      ? assessed.reduce((sum, v) => sum + v, 0) / (4 * assessed.length)
      : null;
    return {
      normalised: ratio === null ? null : ratio * 100,
      points: ratio === null ? null : ratio * maxima[i],
      coverage: assessed.length,
      marks: values,
    };
  });
  if (categories.some((c) => !c)) return null;
  const valid = categories.map((c) => c!);
  const coverage = valid.reduce((sum, c) => sum + c.coverage, 0);
  return {
    categories: valid,
    coverage,
    total:
      coverage >= 22 && valid.every((c) => c.coverage >= 4)
        ? valid.reduce((sum, c) => sum + (c.points ?? 0), 0)
        : null,
  };
}

const reportIds = [
  "a227d9cd-1b26-4ecc-a00e-368c7e4d783e",
  "a57cef70-82fa-4bbf-8dc3-fbbee46f858c",
  "27ef2e11-5675-4f2a-9842-da1b25ec7a7c",
];
const orders = [
  "f79b59da-aeb8-4bc6-ac88-89f22c28cb5b",
  "db837672-f612-425a-abc8-e38c1a4a8afd",
];
const experiment = "4e3677ca-d5be-4345-8fdc-eb0439b7bdeb";

export const recalculatedDesignWeightings = reportWeightsFor(REPORT_VERSION);

export async function savedDesignComparison() {
  const runs = await query<RawRun>(
    `
    WITH profit AS (
      SELECT CASE v.id WHEN $1 THEN 'profit-legacy' WHEN $2 THEN 'profit-diagnostic' ELSE 'profit-terra' END key,
        v.version,coalesce(v.result#>>'{scores,report,unroundedOverall}',v.result#>>'{scores,report,overall}',
          v.result#>>'{qualityControl,calculatedOverall}')::numeric recorded,v.result#>'{scores,report,principles}' pillars
      FROM director.reviews v JOIN director.reports r ON r.id=v.report_id AND r.expires_at>now()
      WHERE v.id IN ($1,$2,$3) AND v.framework='report' AND v.status='complete'
    ), other AS (
      SELECT CASE WHEN p.order_id=$4 THEN 'boxwise-astra' ELSE '4g-sol' END key,p.methodology_version version,
        (p.result#>>'{quality,overall}')::numeric recorded,
        p.result->'sections' pillars
      FROM director.paid_perspectives p JOIN director.reports r ON r.id=p.report_id AND r.expires_at>now()
      WHERE p.order_id IN ($4,$5) AND p.framework='report' AND p.result#>>'{quality,version}'='evidence-v1'
    ), candidate AS (
      SELECT c.case_key||'-audit' key,'2.1.0' version,
        (c.result#>>'{scores,unroundedOverall}')::numeric recorded,c.result#>'{scores,principles}' pillars
      FROM director.lab_design_stages c WHERE c.experiment_id=$6 AND c.stage='audit' AND c.state='completed'
        AND c.result#>>'{data,editorial,scoreConsistency}'='consistent'
    ), all_runs AS (
      SELECT * FROM profit UNION ALL SELECT * FROM other UNION ALL SELECT * FROM candidate
    )
    SELECT key, version,recorded::float8,
      (SELECT jsonb_agg(
        (SELECT jsonb_agg(t->'score' ORDER BY t->>'id')
         FROM jsonb_array_elements(coalesce(p->'tests',p->'criteria')) t)
        ORDER BY array_position(
          CASE WHEN key='profit-legacy' THEN $7::text[] ELSE $8::text[] END,
          coalesce(p->>'name',p->>'principle'))
      ) FROM jsonb_array_elements(pillars) p) marks
    FROM all_runs`,
    [...reportIds, ...orders, experiment, legacyPillars, reportPillars],
  );
  const byKey: Partial<
    Record<string, NonNullable<ReturnType<typeof weightedDesignRun>>>
  > = Object.fromEntries(
    runs.flatMap((r) => {
      const result = weightedDesignRun(r.marks, reportWeightsFor(r.version));
      if (
        !result ||
        result.total == null ||
        r.recorded == null ||
        Math.abs(result.total - r.recorded) > 0.00501
      )
        return [];
      return [[r.key, result]];
    }),
  );
  return {
    cases: cases.map((c) => ({
      ...c,
      first: byKey[c.original] ?? null,
      last: byKey[c.revised] ?? null,
      recalculated: [c.original, c.revised].map((key) => {
        const source = byKey[key];
        return source
          ? weightedDesignRun(
              source.categories.map((p) => p.marks),
              recalculatedDesignWeightings,
            )
          : null;
      }),
    })),
    legacy: byKey["profit-legacy"] ?? null,
  };
}

export async function liveFounderDesignComparison(actor: string) {
  const [run] = await query<{
    id: string;
    review: string;
    version: string;
    published: number | null;
    complete: boolean;
    protocol: string | null;
    budget: string | null;
    criteria: number | null;
    audit: string | null;
    stopped: string | null;
    cost: string | null;
    unmetered: number;
    pages: number;
    marks: RawRun["marks"];
  }>(
    `SELECT o.id,o.review_id AS review,p.methodology_version AS version,
       (p.result#>>'{quality,overall}')::float8 AS published,p.result IS NOT NULL AS complete,
       p.intelligence_config->>'protocol' AS protocol,o.ai_budget_usd AS budget,
       (p.result#>>'{quality,coverage}')::int AS criteria,
       p.result#>>'{designAudit,editorial,scoreConsistency}' AS audit,
       CASE WHEN p.result IS NULL AND p.attempts>=5 AND p.next_attempt_at<=now() THEN p.last_error END AS stopped,
       o.processing_cost_usd AS cost,
       (SELECT count(*)::int FROM director.report_ai_costs c WHERE c.order_id=o.id AND c.incomplete) AS unmetered,
       jsonb_array_length(p.visual_evidence)::int AS pages,
       (SELECT jsonb_agg(
         (SELECT jsonb_agg(t->'score' ORDER BY t->>'id') FROM jsonb_array_elements(s->'criteria') t)
         ORDER BY array_position($3::text[], s->>'principle'))
        FROM jsonb_array_elements(p.result->'sections') s) AS marks
     FROM director.assessment_orders o
     JOIN director.reports r ON r.id=o.report_id AND r.expires_at>now()
     JOIN director.paid_perspectives p ON p.order_id=o.id AND p.framework='report'
     WHERE o.owner_id=$1 AND o.stripe_account='founder-test' AND NOT o.livemode AND NOT o.bundle
       AND r.id=(SELECT report_id FROM director.assessment_orders WHERE id=$2)
       AND EXISTS(SELECT 1 FROM director.audit a WHERE a.event_key='founder-design-review:'||o.id::text AND a.actor_id=$1)
     ORDER BY o.created_at DESC LIMIT 1`,
    [actor, orders[1], reportPillars],
  );
  if (!run) return null;
  return {
    ...run,
    weighted: weightedDesignRun(run.marks, reportWeightsFor(run.version)),
  };
}
