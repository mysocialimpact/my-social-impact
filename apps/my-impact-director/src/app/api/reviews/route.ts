import { reportContextSchema } from "@/lib/report-context";
import { browserEntryPlatform } from "@/lib/uploads";
import { workspaces } from "@/lib/workspace";
import { MAX_FILE } from "@/lib/file-limits";
import { protectUpload } from "@/lib/upload-protection";
import { after } from "next/server";
import { visitor, reviewAccount } from "@/lib/auth";
import { sameOrigin, failure, AppError } from "@/lib/security";
import {
  createReview,
  listReviews,
  ready,
  startUploadSnapshot,
} from "@/lib/reviews";
import { drain } from "@/lib/pipeline";
export const maxDuration = 300;
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  try {
    const user = await visitor(req);
    const [reviews, workspaceRows] = await Promise.all([
      listReviews(user),
      workspaces(user),
    ]);
    return Response.json(
      { reviews, workspaces: workspaceRows, enabled: ready() },
      { headers: { "cache-control": "no-store" } },
    );
  } catch (e) {
    return failure(e);
  }
}
export async function POST(req: Request) {
  try {
    sameOrigin(req);
    const user = await reviewAccount(req);
    await protectUpload(req, user);
    if (Number(req.headers.get("content-length") || 0) > 4_100_000)
      throw new AppError(
        413,
        "Please refresh the page to use the larger-file uploader, then try your report again.",
      );
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File))
      throw new AppError(400, "Choose a PDF to upload.");
    if (file.size > MAX_FILE)
      throw new AppError(
        413,
        "Please refresh the page to use the larger-file uploader, then try your report again.",
      );
    const review = await createReview(
      user,
      Buffer.from(await file.arrayBuffer()),
      file.name,
      form.get("consent") === "true",
      form.get("qualityConsent") === "true",
      null,
      true,
      "snapshot_v1",
      browserEntryPlatform(form.get("sourcePlatform")),
      form.has("stage")
        ? reportContextSchema.parse({
            stage: form.get("stage"),
            priorities: form.get("priorities") ?? "",
          })
        : undefined,
    );
    const child = await startUploadSnapshot(user, review.id);
    after(async () => {
      await drain(review.id);
      if (child) await drain(child.id);
    });
    return Response.json(child ?? review, { status: 201 });
  } catch (e) {
    return failure(e);
  }
}
