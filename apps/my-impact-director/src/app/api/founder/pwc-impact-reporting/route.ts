import { after } from "next/server";
import { z } from "zod";
import { founder } from "@/lib/auth";
import { pwcCohort } from "@/lib/pwc-impact-cohort";
import { associatePwcReview, pwcReviews } from "@/lib/pwc-impact-reviews";
import { createReview, startFramework, retryReview } from "@/lib/reviews";
import { finishUpload } from "@/lib/uploads";
import { drain } from "@/lib/pipeline";
import { publicFetch } from "@/lib/public-fetch";
import { MAX_FILE } from "@/lib/file-limits";
import {
  AppError,
  sameOrigin,
  readJson,
  failure,
  rateLimit,
} from "@/lib/security";
export const maxDuration = 300;
const input = z
  .object({
    key: z.string(),
    confirmed: z.literal(true),
    uploadId: z.uuid().optional(),
  })
  .strict();

export async function POST(req: Request) {
  try {
    sameOrigin(req);
    const user = await founder(req),
      body = input.parse(await readJson(req));
    const entry = pwcCohort.find((e) => e.key === body.key);
    if (!entry) throw new AppError(404, "Unknown benchmark report.");
    await rateLimit(`pwc-import:${user.id}`, 30, 3600);
    const existing = (await pwcReviews(user)).find(
      (r) => r.source_url === entry.source,
    );
    if (existing && body.uploadId)
      throw new AppError(
        409,
        "A report is already linked to this award entry.",
      );
    const context = { stage: "published" as const, priorities: "" };
    let id = existing?.document_id;
    if (!id) {
      if (body.uploadId) {
        id = (
          await finishUpload(user, body.uploadId, {
            consent: true,
            qualityConsent: false,
            reportContext: context,
            sourcePlatform: "mid",
          })
        ).id;
      } else {
        if (!entry.pdf)
          throw new AppError(
            400,
            "Locate the correct PDF and upload it first.",
          );
        const downloaded = await publicFetch(entry.pdf, MAX_FILE);
        if (
          downloaded.status !== 200 ||
          !downloaded.bytes.subarray(0, 5).equals(Buffer.from("%PDF-"))
        )
          throw new AppError(
            422,
            "The source did not return a PDF. Download and upload the verified document instead.",
          );
        // Source and award information are neither part of the file name nor the AI author context.
        id = (
          await createReview(
            user,
            downloaded.bytes,
            `${entry.title}.pdf`,
            true,
            false,
            null,
            true,
            "snapshot_v1",
            "mid",
            context,
          )
        ).id;
      }
      await associatePwcReview(user, id, entry.source);
    }
    if (existing?.document_status === "failed") await retryReview(user, id);
    else if (existing?.status === "failed" && existing.review_id)
      await retryReview(user, existing.review_id);
    // Queue only the live free SIE framework, retaining existing allowance, dedupe and cost safeguards.
    const review = existing?.review_id
      ? { id: existing.review_id }
      : await startFramework(user, id, "excellence");
    after(async () => {
      await drain(id);
      await drain(review.id);
    });
    return Response.json(
      { id: review.id },
      { headers: { "cache-control": "private, no-store" } },
    );
  } catch (e) {
    return failure(e);
  }
}
