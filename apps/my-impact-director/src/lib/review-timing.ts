import { releasedBundleSQL } from "./paid-release";
import { query } from "./db";
import type { Framework } from "./rubric";

export type Timing = { typical: number; usualUpper: number };
export type Processing = {
  startedAt: string;
  lastActivityAt: string;
  checkedAt: number;
  message: string;
  timing: Timing | null;
};

// Cache only aggregate seconds, for the lifetime of this server instance.
const recent = new Map<string, { until: number; value: Timing | null }>();
export async function historicalTiming(
  framework: Framework,
  cohort:
    { version: string } | { tier: string; bundle: boolean; live: boolean },
): Promise<Timing | null> {
  const key = JSON.stringify([framework, cohort]);
  const cached = recent.get(key);
  if (cached && cached.until > Date.now()) return cached.value;
  const paid = "tier" in cohort;
  const sample = !paid
    ? `SELECT v.created_at AS start, v.updated_at AS finish FROM director.reviews v
       WHERE v.framework=$1 AND v.version=$2 AND v.status='complete' AND v.result IS NOT NULL
       AND v.origin IS DISTINCT FROM 'test' ORDER BY v.updated_at DESC LIMIT 50`
    : `SELECT j.created_at AS start, ${cohort.bundle ? "j.next_attempt_at" : "a.created_at"} AS finish
       FROM director.${cohort.bundle ? "paid_perspectives" : "paid_assessments"} j
       JOIN director.assessment_orders o ON o.id=j.order_id
       ${cohort.bundle ? "" : "JOIN director.audit a ON a.event_key='commercial-fulfilled:'||o.id"}
       WHERE ${cohort.bundle ? "j.framework=$1 AND j.reused_order_id IS NULL" : "o.framework=$1"}
       AND o.tier=$2 AND o.livemode=$3 AND ${cohort.bundle ? releasedBundleSQL("j.order_id") : "j.result IS NOT NULL"} ORDER BY j.created_at DESC LIMIT 50`;
  const [value] = await query<Timing>(
    `WITH sample AS (${sample}) SELECT
     round(percentile_cont(0.5) WITHIN GROUP (ORDER BY extract(epoch FROM finish-start)))::int AS typical,
     ceil(percentile_cont(0.9) WITHIN GROUP (ORDER BY extract(epoch FROM finish-start)))::int AS "usualUpper"
     FROM sample WHERE finish>start HAVING count(*)>=3`,
    paid ? [framework, cohort.tier, cohort.live] : [framework, cohort.version],
  );
  recent.set(key, { until: Date.now() + 300000, value: value ?? null });
  return value ?? null;
}

export function reviewStage(
  framework: Framework,
  stage: number,
  snapshot: boolean,
) {
  if (stage === 1) return "Reading the report’s source pages";
  if (snapshot && stage === 14)
    return framework === "claims"
      ? "Checking impact claims against the evidence"
      : "Reviewing the evidence for your impact practice";
  if (stage >= 4 && stage <= 13) {
    const principles = [
      "evidence",
      "proportion",
      "transparency",
      "balance",
      "learning",
      "purpose",
      "leadership",
      "data",
      "delivery",
      "communications",
    ];
    return "Reviewing " + principles[stage - 4];
  }
  if (framework === "report") {
    if (stage === 16) return "Inspecting the report’s pages";
    if ((stage >= 17 && stage <= 21) || stage === 24)
      return "Assessing the design principles";
    if (stage === 22) return "Reviewing the reader’s experience";
    if (stage === 25) return "Checking the design findings";
    if (stage === 23 || stage === 26)
      return "Preparing the editorial recommendations";
  }
  return stage === 14
    ? "Bringing the findings together"
    : "Preparing the source material";
}
