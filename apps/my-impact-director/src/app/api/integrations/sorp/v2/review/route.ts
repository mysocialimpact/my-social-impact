import { accountEvent } from "@/lib/account-events";
import { assessmentStripeConfig } from "@/lib/assessment-stripe";
import { consultationDeposit } from "@/lib/assessment-pricing";
import { sendReportCode, confirmReportCode } from "@/lib/sorp-review-mailbox";
import { after } from "next/server";
import { createHash } from "node:crypto";
import { z } from "zod";
import { authenticatedPlatformAccount } from "@/lib/auth";
import { verifySorpRequest } from "@/lib/sorp-review-proof";
import { sorpReportView } from "@/lib/sorp-report-view";
import { query } from "@/lib/db";
import { AppError, failure, rateLimit } from "@/lib/security";
import { protectUpload } from "@/lib/upload-protection";
import {
  createReview,
  getReview,
  listReviews,
  ready,
  retryReview,
  startFramework,
} from "@/lib/reviews";
import {
  beginUpload,
  discardUpload,
  finishUpload,
  storePart,
  uploadSchema,
} from "@/lib/uploads";
import { UPLOAD_CHUNK } from "@/lib/file-limits";
import { discoverReports, verifyCandidate } from "@/lib/discovery";
import { publicFetch } from "@/lib/public-fetch";
import { drain } from "@/lib/pipeline";
import { consentVersion } from "@/lib/impact-definitions";
import { saveResearchPermission } from "@/lib/report-research-permission";
import {
  assessmentOrderInput,
  assessmentOrderStatus,
  openAssessmentOrder,
  quoteAssessmentOrder,
} from "@/lib/assessment-orders";
import { shed } from "@/lib/shed-service";

export const maxDuration = 300;
const id = z.uuid(),
  empty = z.strictObject({}),
  byId = z.strictObject({ id }),
  consent = { consent: z.literal(true), qualityConsent: z.boolean() };
const answer = (data: unknown, status = 200) =>
  Response.json(data, {
    status,
    headers: {
      "cache-control": "private, no-store",
      "x-robots-tag": "noindex",
    },
  });
async function readBounded(request: Request, limit: number) {
  if (Number(request.headers.get("content-length") || 0) > limit)
    throw new AppError(413, "The report part is too large.");
  const reader = request.body?.getReader();
  if (!reader) throw new AppError(400, "Provide a report request.");
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const next = await reader.read();
      if (next.done) break;
      size += next.value.byteLength;
      if (size > limit) {
        await reader.cancel();
        throw new AppError(413, "The report part is too large.");
      }
      chunks.push(next.value);
    }
  } finally {
    reader.releaseLock();
  }
  return Buffer.concat(chunks, size);
}

export async function POST(request: Request) {
  try {
    const key = process.env.MID_SORP_REVIEW_SERVICE_SECRET;
    if (
      process.env.MID_SORP_REVIEW_ENABLED !== "true" ||
      !key ||
      key.length < 48
    )
      throw new AppError(503, "Charity reviews are unavailable.");
    const auth = request.headers.get("authorization");
    if (!auth?.startsWith("SORP-Review "))
      throw new AppError(401, "SORP authorization is required.");
    const content = request.headers.get("content-type"),
      part = content === "application/octet-stream";
    if (!part && content !== "application/json")
      throw new AppError(415, "Unsupported report request.");
    const bytes = await readBounded(request, part ? UPLOAD_CHUNK + 38 : 16000);
    const { action, actor, nonce } = verifySorpRequest(auth, bytes, key);
    if (part !== (action === "part"))
      throw new AppError(415, "Unexpected report format.");
    // The existing shared database enforces one use across instances. Its worker expires these buckets.
    await rateLimit("sorp-proof:" + nonce, 1, 90);
    const actorId =
      actor.authority === "sorp-platform"
        ? actor.id
        : "sorp_independent_" +
          createHash("sha256").update(actor.id).digest("hex");
    const account = await authenticatedPlatformAccount(
      { id: actorId, email: actor.email, name: actor.name },
      actor.mailboxVerified,
      true,
    );
    const user = { ...account, founder: false };
    if (action === "part") {
      const code = bytes.subarray(0, 38).toString("ascii"),
        index = code.slice(36);
      if (bytes.length <= 38 || !/^\d{2}$/.test(index) || Number(index) > 16)
        throw new AppError(400, "Invalid upload part.");
      await rateLimit("sorp-part:" + user.id, 280, 3600);
      return answer(
        await storePart(
          user,
          id.parse(code.slice(0, 36)),
          Number(index),
          bytes.subarray(38),
        ),
      );
    }
    let input: unknown;
    try {
      input = JSON.parse(bytes.toString("utf8"));
    } catch {
      throw new AppError(400, "Invalid report request.");
    }
    switch (action) {
      case "send-code":
        empty.parse(input);
        if (!user.emailVerified) await sendReportCode(actorId, actor.email);
        return answer({ ok: true });
      case "confirm-code": {
        const p = z
          .strictObject({ code: z.string().regex(/^[a-f0-9]{24}$/) })
          .parse(input);
        if (!user.emailVerified)
          await confirmReportCode(actorId, actor.email, p.code);
        return answer({ ok: true });
      }
      case "begin":
        await protectUpload(request, user);
        return answer(await beginUpload(user, uploadSchema.parse(input)), 201);
      case "finish": {
        const parsed = z.strictObject({ id, ...consent }).parse(input);
        await rateLimit("upload-finish:" + user.id, 30, 3600);
        const review = await finishUpload(user, parsed.id, {
          consent: parsed.consent,
          qualityConsent: parsed.qualityConsent,
          sourcePlatform: "sorp2026",
        });
        after(() => drain(review.id));
        return answer({ id: review.id }, 201);
      }
      case "discard":
        await discardUpload(user, byId.parse(input).id);
        return answer({ ok: true });
      case "search": {
        if (!ready())
          throw new AppError(503, "Report search is currently unavailable.");
        const { organisation } = z
          .strictObject({ organisation: z.string().trim().min(2).max(160) })
          .parse(input);
        await rateLimit("search:" + user.id, 5, 86400);
        await rateLimit("search:global", 200, 86400);
        return answer({
          candidates: await discoverReports(user.id, organisation),
        });
      }
      case "confirm": {
        const selected = z
          .strictObject({
            url: z.httpUrl().max(3000),
            token: z.string().length(64),
            expires: z.number().int(),
            ...consent,
          })
          .parse(input);
        verifyCandidate(user.id, selected);
        await protectUpload(request, user);
        await rateLimit("retrieve:" + user.id, 10, 86400);
        const file = await publicFetch(selected.url);
        if (file.status !== 200)
          throw new AppError(
            422,
            "Choose another document or upload your PDF.",
          );
        const review = await createReview(
          user,
          file.bytes,
          "Published impact report.pdf",
          true,
          selected.qualityConsent,
          file.url,
          true,
          "snapshot_v1",
          "sorp2026",
        );
        after(() => drain(review.id));
        return answer({ id: review.id }, 201);
      }
      case "list":
        empty.parse(input);
        return answer({
          reports: (await listReviews(user)).map((r) => ({
            id: r.id,
            title: r.title,
            status: r.status,
          })),
        });
      case "review":
        return answer(await sorpReportView(user, byId.parse(input).id));
      case "start": {
        const p = z
          .strictObject({ id, framework: z.enum(["claims", "excellence"]) })
          .parse(input);
        const parent = await getReview(user, p.id);
        if (parent.commercial_model !== "snapshot_v1")
          throw new AppError(
            409,
            "Use your saved assessment for this earlier report.",
          );
        const review = await startFramework(user, p.id, p.framework);
        after(async () => {
          await drain(p.id);
          await drain(review.id);
        });
        return answer({ id: review.id }, 201);
      }
      case "retry": {
        const p = byId.parse(input);
        await retryReview(user, p.id);
        after(() => drain(p.id));
        return answer({ ok: true });
      }
      case "research": {
        empty.parse(input);
        if (!user.emailVerified) return answer({ reports: [] });
        const reports = await query(
          `SELECT r.id,r.title,coalesce(p.granted AND p.version=$2,false) AS granted,coalesce(p.id::text,'0') AS previous,$2::int AS version FROM director.reports r JOIN director.users u ON u.id=r.owner_id LEFT JOIN LATERAL(SELECT id,granted,version FROM director.impact_permissions WHERE report_id=r.id AND scope='aggregate-research-and-benchmarking' ORDER BY id DESC LIMIT 1)p ON true WHERE coalesce(u.canonical_owner_id,u.id)=$1 ORDER BY r.created_at DESC LIMIT 100`,
          [user.id, consentVersion],
        );
        return answer({ reports });
      }
      case "research-consent": {
        const p = z
          .strictObject({
            id,
            previous: z.string().regex(/^\d{1,20}$/),
            version: z.literal(consentVersion),
            granted: z.boolean(),
          })
          .parse(input);
        await saveResearchPermission(user, {
          report: p.id,
          decision: p.granted ? "grant" : "withdraw",
          previous: p.previous,
        });
        return answer({ ok: true });
      }
      case "slots":
        empty.parse(input);
        await rateLimit("sorp-slots:" + user.id, 30, 900);
        return answer(await shed("slots"));
      case "quote": {
        if (account.founder) return answer({ internal: true });
        await rateLimit("assessment-checkout:" + user.id, 30, 900);
        const p = assessmentOrderInput.parse(input);
        if (p.tier !== "ultimate")
          throw new AppError(
            410,
            "New report reviews are available through Ultimate AI.",
          );
        const result = await quoteAssessmentOrder(user, p, true);
        if (assessmentStripeConfig()?.live)
          await accountEvent(
            user.id,
            "upgrade-price-requested",
            p.review,
            "upgrade-price:" + nonce,
            { platform: "sorp2026" },
          ).catch(() =>
            console.error("Could not record the SORP quote event."),
          );
        return answer({
          ...result,
          depositPence:
            "quote" in result && result.quote?.tier === "human"
              ? consultationDeposit
              : null,
        });
      }
      case "checkout": {
        if (account.founder) return answer({ internal: true });
        const p = assessmentOrderInput
          .extend({ due: z.number().int().min(0).max(1000000) })
          .strict()
          .parse(input);
        await rateLimit("assessment-checkout:" + user.id, 30, 900);
        if (p.tier !== "ultimate")
          throw new AppError(
            410,
            "New report reviews are available through Ultimate AI.",
          );
        const result = await openAssessmentOrder(user, p, true);
        if (
          assessmentStripeConfig()?.live &&
          "id" in result &&
          typeof result.id === "string"
        )
          await accountEvent(
            user.id,
            "commercial-checkout",
            p.review,
            "commercial-order:" + result.id,
            {
              platform: "sorp2026",
              order: result.id,
              target: p.tier,
              due: p.due,
            },
          ).catch(() =>
            console.error("Could not record the SORP checkout event."),
          );
        return answer(result);
      }
      case "order": {
        if (!user.emailVerified)
          throw new AppError(
            403,
            "Verify your account to see payment information.",
          );
        await rateLimit("assessment-status:" + user.id, 90, 900);
        const state = await assessmentOrderStatus(user, byId.parse(input).id);
        return answer({ state: state.state });
      }
    }
  } catch (e) {
    return failure(e);
  }
}
