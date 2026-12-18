import { reportContextSchema } from "@/lib/report-context";
import { browserEntryPlatform } from "@/lib/uploads";
import { privateNetworkKey } from "@/lib/access";
import { protectUpload } from "@/lib/upload-protection";
import { z } from "zod";
import { after } from "next/server";
import { visitor, reviewAccount } from "@/lib/auth";
import {
  AppError,
  failure,
  rateLimit,
  sameOrigin,
  readJson,
} from "@/lib/security";
import { discoverReports, verifyCandidate } from "@/lib/discovery";
import { publicFetch } from "@/lib/public-fetch";
import { createReview, ready, startUploadSnapshot } from "@/lib/reviews";
import { drain } from "@/lib/pipeline";
export const maxDuration = 300;
const schema = z.discriminatedUnion("action", [
  z
    .object({
      action: z.literal("search"),
      organisation: z.string().trim().min(2).max(160),
    })
    .strict(),
  z
    .object({
      action: z.literal("confirm"),
      url: z.url().max(3000),
      token: z.string().length(64),
      expires: z.number(),
      consent: z.boolean(),
      qualityConsent: z.boolean(),
      reportContext: reportContextSchema,
      sourcePlatform: z.enum(["mid", "sorp2026"]).optional(),
    })
    .strict(),
]);
export async function POST(req: Request) {
  try {
    sameOrigin(req);
    const user = await reviewAccount(req);
    if (!ready())
      throw new AppError(
        503,
        "Reviews are not open yet while live validation is completed.",
      );
    const input = schema.parse(await readJson(req));
    if (input.action === "search") {
      if (user.anonymous)
        await rateLimit(`anonymous-search:${privateNetworkKey(req)}`, 5, 86400);
      await rateLimit(`search:${user.id}`, 5, 86400);
      await rateLimit("search:global", 200, 86400);
      return Response.json({
        candidates: await discoverReports(user.id, input.organisation),
      });
    }
    verifyCandidate(user.id, input);
    await protectUpload(req, user);
    await rateLimit(`retrieve:${user.id}`, 10, 3600);
    const f = await publicFetch(input.url);
    if (f.status !== 200)
      throw new AppError(
        422,
        "This report cannot currently be retrieved. Please upload it instead.",
      );
    const r = await createReview(
      user,
      f.bytes,
      "Published impact report.pdf",
      input.consent,
      input.qualityConsent,
      f.url,
      true,
      "snapshot_v1",
      browserEntryPlatform(input.sourcePlatform),
      input.reportContext,
    );
    const child = await startUploadSnapshot(user, r.id);
    after(async () => {
      await drain(r.id);
      if (child) await drain(child.id);
    });
    return Response.json(child ?? r, { status: 201 });
  } catch (e) {
    return failure(e);
  }
}
