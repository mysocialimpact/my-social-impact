"use server";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { identity, founder } from "./auth";
import { AppError, sameOrigin, rateLimit } from "./security";
import { transaction } from "./db";
import { accountScope } from "./founder-scopes";
import { refreshImpact, impactScope } from "./impact";
import {
  sectors,
  metricIds,
  roadmapStatuses,
  consentVersion,
} from "./impact-definitions";
import type { FormResult } from "@/components/impact-form";

async function request() {
  const req = new Request(
    process.env.APP_ORIGIN || "https://www.myimpactdirector.com",
    { headers: await headers() },
  );
  sameOrigin(req);
  return req;
}
function errorResult(e: unknown): FormResult {
  return {
    ok: false,
    message:
      e instanceof AppError
        ? e.message
        : e instanceof z.ZodError
          ? "Check the required fields and enter a valid value."
          : "Unable to save this change. Please try again.",
  };
}
const field = z.string().trim().min(1).max(1000);
const reference = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9][a-z0-9._:/-]{1,149}$/);
export async function setResearchPermission(
  _: FormResult,
  data: FormData,
): Promise<FormResult> {
  try {
    const user = await identity(await request());
    if (user.anonymous || !user.emailVerified)
      throw new AppError(
        403,
        "Verify your account to manage research permission.",
      );
    const input = z
      .object({
        report: z.uuid(),
        decision: z.enum(["grant", "withdraw"]),
        previous: z.string().regex(/^\d+$/),
      })
      .parse(Object.fromEntries(data));
    await rateLimit("impact-consent:" + user.id, 60, 600);
    await transaction(async (c) => {
      const { rows } = await c.query(
        `SELECT r.id FROM director.reports r JOIN director.users u ON u.id=r.owner_id
   WHERE r.id=$1 AND coalesce(u.canonical_owner_id,u.id)=$2 FOR UPDATE OF r`,
        [input.report, user.id],
      );
      if (!rows.length) throw new AppError(404, "Report unavailable.");
      const {
        rows: [last],
      } = await c.query(
        "SELECT id FROM director.impact_permissions WHERE report_id=$1 AND scope='aggregate-research-and-benchmarking' ORDER BY id DESC LIMIT 1",
        [input.report],
      );
      if (String(last?.id || 0) !== input.previous)
        throw new AppError(
          409,
          "This permission changed. Reload to review its current status.",
        );
      await c.query(
        "INSERT INTO director.impact_permissions(report_id,actor_id,version,granted) VALUES($1,$2,$3,$4)",
        [input.report, user.id, consentVersion, input.decision === "grant"],
      );
    });
    revalidatePath("/account/research");
    return {
      ok: true,
      message:
        input.decision === "grant"
          ? "Permission recorded for this report."
          : "Permission withdrawn for future analysis.",
    };
  } catch (e) {
    return errorResult(e);
  }
}
export async function founderImpactAction(
  _: FormResult,
  data: FormData,
): Promise<FormResult> {
  try {
    const user = await founder(await request());
    await rateLimit("impact-founder:" + user.id, 90, 600);
    const obj = Object.fromEntries(data),
      action = z
        .enum(["refresh", "membership", "subject", "sector", "note", "roadmap"])
        .parse(obj.action);
    if (action === "refresh") {
      await refreshImpact(user.id);
      revalidatePath("/impact");
    } else
      await transaction(async (c) => {
        let resource: string, reason: string;
        if (action === "roadmap") {
          const v = z
            .object({
              id: field,
              name: field,
              description: field,
              status: z.enum(roadmapStatuses),
              next: field,
              date: z.union([z.iso.date(), z.literal("")]),
              link: z.union([z.url({ protocol: /^https?$/ }), z.literal("")]),
              stamp: field,
            })
            .parse(obj);
          const updated = await c.query(
            "UPDATE director.impact_roadmap SET name=$2,description=$3,status=$4,next_action=$5,target_date=nullif($6,'')::date,project_link=nullif($7,''),updated_at=now() WHERE id=$1 AND updated_at=$8::timestamptz RETURNING id",
            [
              v.id,
              v.name,
              v.description,
              v.status,
              v.next,
              v.date,
              v.link,
              v.stamp,
            ],
          );
          if (!updated.rowCount)
            throw new AppError(
              409,
              "This item changed. Reload before editing it again.",
            );
          resource = v.id;
          reason = JSON.stringify(v);
        } else if (action === "membership") {
          const v = z
            .object({
              account: field,
              org: reference,
              evidence: field,
              decision: z.enum(["verify", "remove"]),
            })
            .parse(obj);
          const result =
            v.decision === "remove"
              ? await c.query(
                  "DELETE FROM director.impact_members WHERE account_id=$1 AND organisation_ref=$2",
                  [v.account, v.org],
                )
              : await c.query(
                  `${accountScope} INSERT INTO director.impact_members(account_id,organisation_ref,evidence_ref,verified_by)
      SELECT id,$2,$3,$4 FROM accounts WHERE id=$1 AND class='customer' ON CONFLICT(account_id) DO UPDATE SET organisation_ref=excluded.organisation_ref,evidence_ref=excluded.evidence_ref,verified_by=excluded.verified_by,verified_at=now()`,
                  [v.account, v.org, v.evidence, user.id],
                );
          if (!result.rowCount)
            throw new AppError(
              400,
              "Check the screened customer account and organisation reference.",
            );
          resource = v.account;
          reason = JSON.stringify(v);
        } else if (action === "subject") {
          const v = z
            .object({
              report: z.uuid(),
              org: reference,
              type: field,
              region: z.string().trim().max(80),
              size: z.string().trim().max(80),
              evidence: field,
            })
            .parse(obj);
          const result = await c.query(
            `${impactScope} INSERT INTO director.impact_report_context(report_id,organisation_ref,report_type,country,size_band,evidence_ref,verified_by)
    SELECT id,org,$3,nullif($4,''),nullif($5,''),$6,$7 FROM submissions WHERE id=$1 AND org=$2
    ON CONFLICT(report_id) DO UPDATE SET organisation_ref=excluded.organisation_ref,report_type=excluded.report_type,country=excluded.country,size_band=excluded.size_band,evidence_ref=excluded.evidence_ref,verified_by=excluded.verified_by`,
            [v.report, v.org, v.type, v.region, v.size, v.evidence, user.id],
          );
          if (!result.rowCount)
            throw new AppError(
              400,
              "The report must belong to a verified customer reporting on its own organisation.",
            );
          resource = v.report;
          reason = JSON.stringify(v);
        } else if (action === "sector") {
          const v = z
            .object({
              org: reference,
              sector: z.enum(sectors),
              basis: z.enum(["Self-declared", "Verified", "Remove"]),
              evidence: field,
            })
            .parse(obj);
          const result =
            v.basis === "Remove"
              ? await c.query(
                  "DELETE FROM director.impact_categories WHERE organisation_ref=$1 AND sector=$2",
                  [v.org, v.sector],
                )
              : await c.query(
                  `INSERT INTO director.impact_categories(organisation_ref,sector,basis,evidence_ref,recorded_by)
    SELECT $1,$2,$3,$4,$5 WHERE EXISTS(SELECT 1 FROM director.impact_members WHERE organisation_ref=$1)
    ON CONFLICT(organisation_ref,sector) DO UPDATE SET basis=excluded.basis,evidence_ref=excluded.evidence_ref,recorded_by=excluded.recorded_by`,
                  [v.org, v.sector, v.basis, v.evidence, user.id],
                );
          if (!result.rowCount)
            throw new AppError(
              400,
              "Check the organisation reference and classification.",
            );
          resource = v.org;
          reason = JSON.stringify(v);
        } else {
          const v = z
            .object({
              metric: z.enum([...metricIds, "follow-up", "collaboration"]),
              evidence: field,
              limitation: field,
              responsible: field,
              next: field,
              target: z.union([
                z.literal(""),
                z.coerce.number().int().nonnegative().max(2147483647),
              ]),
              baseline: z.union([z.uuid(), z.literal("")]),
              follow: z.union([z.uuid(), z.literal("")]),
            })
            .parse(obj);
          if (v.baseline || v.follow) {
            const { rowCount } = await c.query(
              `${impactScope} SELECT 1 FROM assessments a JOIN assessments b ON a.org=b.org AND a.framework=b.framework AND a.version=b.version AND a.methodology=b.methodology
     JOIN director.impact_report_context ca ON ca.report_id=a.report_id AND ca.organisation_ref=a.org JOIN director.impact_report_context cb ON cb.report_id=b.report_id AND cb.organisation_ref=b.org AND cb.report_type=ca.report_type
     WHERE a.id=$1 AND b.id=$2 AND a.report_id<>b.report_id AND a.updated_at<b.updated_at`,
              [v.baseline || null, v.follow || null],
            );
            if (!rowCount)
              throw new AppError(
                400,
                "Choose a comparable baseline and later assessment for the same organisation.",
              );
          }
          await c.query(
            "INSERT INTO director.impact_reviews(metric,evidence,limitation,responsible,next_action,proposed_target,baseline,follow_up,recorded_by) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)",
            [
              v.metric,
              v.evidence,
              v.limitation,
              v.responsible,
              v.next,
              v.target === "" ? null : v.target,
              v.baseline || null,
              v.follow || null,
              user.id,
            ],
          );
          resource = v.metric;
          reason = v.evidence;
        }
        await c.query(
          "INSERT INTO director.audit(actor_id,action,resource_id,reason) VALUES($1,$2,$3,$4)",
          [user.id, "impact-" + action, resource, reason],
        );
      });
    revalidatePath("/founder/impact");
    revalidatePath("/founder/roadmap");
    return {
      ok: true,
      message:
        action === "refresh"
          ? "Verified snapshot refreshed."
          : "Change recorded in the audit history.",
    };
  } catch (e) {
    return errorResult(e);
  }
}
