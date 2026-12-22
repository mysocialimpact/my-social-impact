import { z } from "zod";
import { founder } from "@/lib/auth";
import { transaction } from "@/lib/db";
import { policyRecord } from "@/lib/commercial-policy";
import {
  commercialPolicySchema,
  policyTerms,
} from "@/lib/commercial-policy-types";
import { assessmentTiers } from "@/lib/assessment-pricing";
import {
  AppError,
  dailyUsageCost,
  failure,
  readJson,
  sameOrigin,
} from "@/lib/security";

const change = z.discriminatedUnion("action", [
  z
    .object({
      action: z.literal("save"),
      revision: z.number().int().positive(),
      policy: commercialPolicySchema,
    })
    .strict(),
  z
    .object({
      action: z.literal("subsidy"),
      report: z.uuid(),
      tier: z.enum(assessmentTiers),
      minimum: z.number().int().min(30).max(1000000),
      days: z.number().int().min(1).max(365),
      reason: z.string().trim().min(1).max(300),
    })
    .strict(),
]);
export async function GET(req: Request) {
  try {
    await founder(req);
    const [record, spendUsd] = await Promise.all([
      policyRecord(),
      dailyUsageCost(),
    ]);
    return Response.json(
      { ...record, terms: policyTerms(record.policy), spendUsd },
      { headers: { "cache-control": "private,no-store" } },
    );
  } catch (e) {
    return failure(e);
  }
}
export async function POST(req: Request) {
  try {
    sameOrigin(req);
    const actor = await founder(req);
    const parsed = change.safeParse(await readJson(req));
    if (!parsed.success)
      throw new AppError(
        400,
        parsed.error.issues[0]?.message ?? "Check the commercial settings.",
      );
    const input = parsed.data;
    await transaction(async (client) => {
      if (input.action === "save") {
        const { rowCount } = await client.query(
          "UPDATE director.commercial_policy SET revision=revision+1,settings=$1,updated_at=now() WHERE singleton AND revision=$2",
          [JSON.stringify(input.policy), input.revision],
        );
        if (!rowCount)
          throw new AppError(
            409,
            "Another Founder session saved newer settings. Reload before editing.",
          );
      } else {
        const policy = (await policyRecord(client)).policy;
        if (
          input.minimum >= policyTerms(policy).minimum[input.tier] ||
          (input.tier === "human" && input.minimum < 5000)
        )
          throw new AppError(
            400,
            "Enter a reduced price within the supported range. Human bookings require a £50 deposit.",
          );
        const { rowCount } = await client.query(
          `INSERT INTO director.bundle_subsidies(owner_id,report_id,tier,minimum_pence,reason,expires_at)
 SELECT owner_id,id,$2,$3,$4,now()+make_interval(days=>$5) FROM director.reports WHERE id=$1
 ON CONFLICT(owner_id,report_id,tier) DO UPDATE SET minimum_pence=excluded.minimum_pence,reason=excluded.reason,expires_at=excluded.expires_at`,
          [input.report, input.tier, input.minimum, input.reason, input.days],
        );
        if (!rowCount) throw new AppError(404, "Report not found.");
      }
      await client.query(
        "INSERT INTO director.audit(actor_id,action,metadata) VALUES($1,$2,$3)",
        [actor.id, "commercial-" + input.action, JSON.stringify(input)],
      );
    });
    return Response.json({ ok: true });
  } catch (e) {
    return failure(e);
  }
}
