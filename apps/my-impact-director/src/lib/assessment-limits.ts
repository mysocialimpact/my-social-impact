import { AsyncLocalStorage } from "node:async_hooks";
import { transaction, query } from "./db";
import { founderAssessmentOrder } from "./assessment-entitlement-sql";

export const limits = {
  snapshot: { calls: 3, usd: 1, perStep: 2 },
  legacy: { calls: 40, usd: 4, perStep: 2 },
  followup: { calls: 2, usd: 4, perStep: 2 },
  bundle: { calls: 24, usd: 10, perStep: 2 },
  // A normal bundle has three steps, each with at most one repair. Extra
  // capacity is reserved for independently metered visual survey groups.
  ultimate: { calls: 10, usd: 8, perStep: 2 },
} as const;
export type RunBudget = { kind: keyof typeof limits; id: string; step: string };
export const assessmentBudget = new AsyncLocalStorage<RunBudget>();

// A reservation survives timeouts, process death, manual retries and concurrent
// workers. Only known provider usage can release the unused part.
export async function reserveRequest(run: RunBudget, reserve: number) {
  const scope =
    (run.kind === "legacy" || run.kind === "snapshot" ? "review:" : "order:") +
    run.id;
  const limit = limits[run.kind];
  return transaction(async (c) => {
    await c.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))", [
      scope,
    ]);
    const {
      rows: [usage],
    } = await c.query<{
      calls: number;
      attempts: number;
      spent: string;
      outstanding: boolean;
    }>(
      `
    SELECT count(*)::int calls,count(*) FILTER(WHERE step=$2)::int attempts,
    coalesce(sum(coalesce(actual_usd,reserved_usd)),0) spent,
    bool_or((step=$2 OR ($2='report:visual_brief' AND step='report:visual_director')) AND actual_usd IS NULL) outstanding
    FROM director.assessment_reservations WHERE scope=$1`,
      [scope, run.step],
    );
    // A vanished worker can leave a live provider request behind. Never pay
    // for another copy when its previous usage/result is still unknown.
    if (run.kind === "ultimate" && usage.outstanding)
      return { error: "AI_STREAM_INTERRUPTED" } as const;
    if (usage.attempts >= limit.perStep)
      return { error: "ASSESSMENT_RETRY_LIMIT" } as const;
    if (usage.calls >= limit.calls)
      return { error: "ASSESSMENT_CALL_LIMIT" } as const;
    const {
      rows: [prior],
    } = await c.query<{
      spent: string;
      ceiling: string | null;
      founder: boolean;
    }>(
      scope.startsWith("order:")
        ? `SELECT processing_cost_usd spent, ai_budget_usd ceiling,
             (o.bundle AND o.tier='ultimate' AND ${founderAssessmentOrder}) founder
           FROM director.assessment_orders o WHERE o.id=$1`
        : "SELECT cost_usd spent, NULL::numeric ceiling, false founder FROM director.reviews WHERE id=$1",
      [run.id],
    );
    // A manually set Founder ceiling can fund a recovery while the old
    // reservations still count at their full estimated cost.
    const ceiling =
      prior?.ceiling == null
        ? limit.usd
        : Math.min(
            run.kind === "ultimate" && prior.founder ? 12 : limit.usd,
            Number(prior.ceiling),
          );
    if (
      !prior ||
      !Number.isFinite(reserve) ||
      reserve <= 0 ||
      Math.max(Number(prior.spent), Number(usage.spent)) + reserve > ceiling
    )
      return { error: "ASSESSMENT_COST_LIMIT" } as const;
    const {
      rows: [row],
    } = await c.query<{ id: string }>(
      "INSERT INTO director.assessment_reservations(scope,step,reserved_usd) VALUES($1,$2,$3) RETURNING id",
      [scope, run.step, reserve],
    );
    return { id: row.id } as const;
  });
}
export async function settleRequest(id: string, actual: number) {
  await query(
    "UPDATE director.assessment_reservations SET actual_usd=$2 WHERE id=$1 AND actual_usd IS NULL",
    [id, actual],
  );
}
