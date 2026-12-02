import { after } from "next/server";
import { z } from "zod";
import { protectUpload } from "@/lib/upload-protection";
import { assertSorpIntakeProof } from "@/lib/sorp-intake-proof";
import { AppError, failure, rateLimit } from "@/lib/security";
import { discoverReports, verifyCandidate } from "@/lib/discovery";
import { publicFetch } from "@/lib/public-fetch";
import {
  createReview,
  getReview,
  listReviews,
  ready,
  retryReview,
  reviewAccess,
  startFramework,
} from "@/lib/reviews";
import {
  beginUpload,
  discardUpload,
  finishSchema,
  finishUpload,
  storePart,
  uploadSchema,
} from "@/lib/uploads";
import { drain, type ReviewResult } from "@/lib/pipeline";
import { publication, identity, brief } from "@/lib/publication";
import { query, transaction } from "@/lib/db";
import {
  resolveVerifiedAccount,
  hydrateVerifiedIdentity,
} from "@/lib/verified-account";
import { UPLOAD_CHUNK } from "@/lib/file-limits";

export const maxDuration = 300;
const id = z.uuid();
const privateHeaders = {
  "cache-control": "private, no-store",
  "x-robots-tag": "noindex",
};
const answer = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: privateHeaders });
const jsonLimit = 16000;

async function readBounded(request: Request, limit: number) {
  if (Number(request.headers.get("content-length") || 0) > limit)
    throw new AppError(413, "This report part is too large.");
  const reader = request.body?.getReader();
  if (!reader) throw new AppError(400, "Provide the requested information.");
  const parts: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const next = await reader.read();
      if (next.done) break;
      size += next.value.byteLength;
      if (size > limit) {
        await reader.cancel();
        throw new AppError(413, "This report part is too large.");
      }
      parts.push(next.value);
    }
  } finally {
    reader.releaseLock();
  }
  return Buffer.concat(parts, size);
}

export async function POST(request: Request) {
  try {
    const secret = process.env.MID_SORP_REVIEW_SERVICE_SECRET || "";
    if (process.env.MID_SORP_REVIEW_ENABLED !== "true" || !secret)
      throw new AppError(503, "Charity reviews are not available here yet.");
    const type = request.headers.get("content-type");
    const part = type === "application/octet-stream";
    if (!part && type !== "application/json")
      throw new AppError(415, "Unexpected request format.");
    const body = await readBounded(
      request,
      part ? UPLOAD_CHUNK + 38 : jsonLimit,
    );
    const proof = assertSorpIntakeProof(request, body, secret);
    if (part !== (proof.action === "part"))
      throw new AppError(415, "Unexpected request format.");
    // The user's address is only accepted after the dedicated SORP server
    // signature, and that server must first verify the mailbox-bound session.
    const actor = proof.actor;
    const owner = await transaction((c) =>
      resolveVerifiedAccount(c, actor.email, actor.name, "sorp2026"),
    );
    const user = await hydrateVerifiedIdentity({
      id: owner,
      email: actor.email,
      name: actor.name,
      emailVerified: true,
      founder: false,
    });
    // SORP does not grant MID Founder authority or the founder allowance.
    user.founder = false;
    if (part) {
      // ID and index are signed inside the body prefix, not taken from headers or URL.
      if (body.length <= 38)
        throw new AppError(400, "The report part is incomplete.");
      const key = body.subarray(0, 38).toString("ascii");
      const parsed = /^([a-f0-9-]{36})(\d{2})$/i.exec(key);
      if (!parsed) throw new AppError(400, "The report part is incomplete.");
      await rateLimit(`sorp-part:${user.id}`, 280, 3600);
      return answer(
        await storePart(
          user,
          id.parse(parsed[1]),
          Number(parsed[2]),
          body.subarray(38),
        ),
      );
    }
    let input: unknown;
    try {
      input = JSON.parse(body.toString("utf8"));
    } catch {
      throw new AppError(400, "Check the report details and try again.");
    }
    const queueReportAssessments = async (reportId: string) => {
      // These are the three included standard frameworks. Intake already
      // checked consent, the document quota and free allowance.
      const frameworks = ["claims", "excellence", "report"] as const;
      const settled = await Promise.allSettled(frameworks.map(framework =>
        startFramework(user, reportId, framework)));
      const ids = settled.flatMap(job => job.status === "fulfilled" ? [job.value.id] : []);
      after(async () => {
        try { await drain(reportId); } catch { /* The normal worker may pick it up again. */ }
        await Promise.allSettled(ids.map(job => drain(job)));
      });
    };
    switch (proof.action) {
      case "begin":
        await protectUpload(request, user);
        return answer(
          await beginUpload(user, uploadSchema.parse(input), "sorp2026"),
          201,
        );
      case "finish": {
        const { id: document, ...consent } = finishSchema
          .extend({ id })
          .strict()
          .parse(input);
        await rateLimit(`upload-finish:${user.id}`, 30, 3600);
        const review = await finishUpload(user, document, consent);
        await queueReportAssessments(review.id);
        return answer(review, 201);
      }
      case "discard":
        await discardUpload(user, z.object({ id }).strict().parse(input).id);
        return answer({ ok: true });
      case "search": {
        if (!ready())
          throw new AppError(503, "Report search is not currently available.");
        const { organisation } = z
          .object({ organisation: z.string().trim().min(2).max(160) })
          .strict()
          .parse(input);
        await rateLimit(`search:${user.id}`, 5, 86400);
        await rateLimit("search:global", 200, 86400);
        return answer({
          candidates: await discoverReports(user.id, organisation),
        });
      }
      case "confirm": {
        const data = z
          .object({
            url: z.url().max(3000),
            token: z.string().length(64),
            expires: z.number(),
            consent: z.literal(true),
            qualityConsent: z.boolean(),
          })
          .strict()
          .parse(input);
        verifyCandidate(user.id, data);
        await protectUpload(request, user);
        await rateLimit(`retrieve:${user.id}`, 10, 3600);
        const file = await publicFetch(data.url);
        if (file.status !== 200)
          throw new AppError(
            422,
            "This report cannot currently be retrieved. Please upload it instead.",
          );
        const review = await createReview(
          user,
          file.bytes,
          "Published charity impact report.pdf",
          true,
          data.qualityConsent,
          file.url,
          true,
          "sorp2026",
        );
        await queueReportAssessments(review.id);
        return answer(review, 201);
      }
      case "list":
        z.object({}).strict().parse(input);
        return answer({ reports: await listReviews(user) });
      case "review": {
        const { id: reviewId } = z.object({ id }).strict().parse(input);
        const row = await getReview(user, reviewId);
        const full = await reviewAccess(user, row);
        const reviews = await query(
          "SELECT id,framework,version,status,COALESCE(jsonb_typeof(result->'scores'->framework)='object',false) AS has_result FROM director.reviews WHERE report_id=$1 AND framework IN ('claims','excellence','report') ORDER BY created_at DESC",
          [row.report_id],
        );
        const framework = z
          .enum(["claims", "excellence", "report"])
          .safeParse(row.framework);
        const result = row.result as ReviewResult | null;
        const [ingestion] =
          row.framework && row.framework !== "document"
            ? await query(
                "SELECT id,status,error_message AS error FROM director.reviews WHERE report_id=$1 AND framework='document'",
                [row.report_id],
              )
            : [];
        const report =
          full &&
          row.status === "complete" &&
          framework.success &&
          result?.scores[framework.data]
            ? {
                ...publication(result, framework.data),
                note: identity[framework.data].note,
                strengths: result.actions.strengths
                  .slice(0, 3)
                  .map((value) => brief(value)),
                opportunities: result.actions.opportunities
                  .slice(0, 3)
                  .map((value) => brief(value)),
              }
            : null;
        return answer({
          id: row.id,
          title: row.title,
          framework: row.framework,
          stage: row.stage,
          status: row.status,
          error: row.error_message,
          version: row.version,
          siblings: reviews,
          result: report,
          ingestion,
        });
      }
      case "start": {
        const data = z
          .object({ id, framework: z.enum(["claims", "excellence", "report"]) })
          .strict()
          .parse(input);
        const result = await startFramework(user, data.id, data.framework);
        after(async () => {
          await drain(data.id);
          await drain(result.id);
        });
        return answer({ id: result.id }, 201);
      }
      case "retry": {
        const { id: reviewId } = z.object({ id }).strict().parse(input);
        await retryReview(user, reviewId);
        after(() => drain(reviewId));
        return answer({ ok: true });
      }
      default:
        throw new AppError(400, "This charity operation is not available.");
    }
  } catch (error) {
    return failure(error);
  }
}
