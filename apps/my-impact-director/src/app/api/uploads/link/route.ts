import { z } from "zod";
import { visitor } from "@/lib/auth";
import { privateNetworkKey } from "@/lib/access";
import { protectUpload } from "@/lib/upload-protection";
import {
  sameOrigin,
  AppError,
  readJson,
  rateLimit,
  failure,
} from "@/lib/security";
import { ready } from "@/lib/reviews";
import { beginUpload, discardUpload, storePart } from "@/lib/uploads";
import { importReport } from "@/lib/report-link";

export const maxDuration = 120;
const schema = z
  .object({ url: z.string().trim().min(1).max(3000), consent: z.literal(true) })
  .strict();

export async function POST(req: Request) {
  try {
    sameOrigin(req);
    const { url, consent } = schema.parse(await readJson(req));
    const user = await visitor(req);
    if (!ready()) throw new AppError(503, "Reviews are temporarily paused.");
    await protectUpload(req, user);
    await rateLimit("report-link:" + user.id, 10, 3600);
    await rateLimit("report-link-network:" + privateNetworkKey(req), 50, 3600);
    const { bytes, ...preview } = await importReport(url);
    const { id, chunkSize } = await beginUpload(user, {
      name: preview.name,
      size: bytes.length,
      consent,
    });
    try {
      for (let offset = 0; offset < bytes.length; offset += chunkSize)
        await storePart(
          user,
          id,
          offset / chunkSize,
          bytes.subarray(offset, offset + chunkSize),
        );
    } catch (error) {
      await discardUpload(user, id).catch(() => {});
      throw error;
    }
    return Response.json(
      { id, ...preview },
      { status: 201, headers: { "cache-control": "no-store" } },
    );
  } catch (e) {
    return failure(e);
  }
}
