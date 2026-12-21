import { readyReport, reportSource, reportTypes } from "@/lib/bi/reports";
import { after } from "next/server";
import { z } from "zod";
import { founder, assertReviewAccount } from "@/lib/auth";
import {
  AppError,
  failure,
  rateLimit,
  readJson,
  sameOrigin,
} from "@/lib/security";
import { query, transaction } from "@/lib/db";
import { publicFetch } from "@/lib/public-fetch";
import { protectUpload } from "@/lib/upload-protection";
import { createReview, startUploadSnapshot } from "@/lib/reviews";
import { drain } from "@/lib/pipeline";
import { audit, lock, byId, bad } from "@/lib/bi/store";
export const maxDuration = 300;
const input = z
  .object({
    id: z.uuid(),
    revision: z.number().int().positive(),
    consent: z.literal(true),
  })
  .strict();
export async function POST(req: Request) {
  try {
    sameOrigin(req);
    const user = assertReviewAccount(await founder(req));
    const a = input.parse(await readJson(req, 1024));
    const report = await transaction((c) => byId(c, a.id));
    if (
      report.kind !== "report" ||
      report.data.reportId ||
      !readyReport(report.data) ||
      report.data.type === reportTypes[2] ||
      a.revision !== report.revision
    )
      throw new AppError(
        409,
        "Refresh and select a verified public PDF ready for review.",
      );
    await protectUpload(req, user);
    await rateLimit("retrieve:" + user.id, 10, 3600);
    await rateLimit("private-snapshot:" + a.id, 2, 3600);
    const file = await publicFetch(reportSource(report.data)).catch(() => null);
    if (
      !file ||
      file.status !== 200 ||
      file.bytes.subarray(0, 5).toString() !== "%PDF-"
    )
      throw new AppError(
        422,
        "A public PDF was unavailable. Check the source or use the review workspace with an authorised copy.",
      );
    const document = await createReview(
      user,
      file.bytes,
      "Published impact report.pdf",
      true,
      false,
      file.url,
      true,
      "snapshot_v1",
      "mid",
      { stage: "published", priorities: "" },
    );
    const [owned] = await query<{ id: string }>(
      "select r.id from director.reports r join director.reviews v on v.report_id=r.id where v.id=$1 and r.owner_id=$2 and r.origin='founder' and r.expires_at>now()",
      [document.id, user.id],
    );
    if (!owned) bad("Only private founder-owned reviews can be linked.");
    const child = await startUploadSnapshot(user, document.id);
    await transaction(async (c) => {
      await lock(c);
      const result = await c.query(
        "update director.bi_records set data=data||jsonb_build_object('reportId',$1::text,'reviewStatus','Linked'),revision=revision+1,updated=now() where kind='report' and id=$2 and revision=$3",
        [owned.id, a.id, a.revision],
      );
      if (!result.rowCount)
        throw new AppError(
          409,
          "Report changed. Check your founder library before retrying.",
        );
      await audit(c, user.id, "Private snapshot authorised", a.id);
    });
    after(async () => {
      await drain(document.id);
      if (child) await drain(child.id);
    });
    return Response.json(
      { message: "Private review linked. Refresh to check processing." },
      { headers: { "Cache-Control": "private,no-store" } },
    );
  } catch (e) {
    return failure(e);
  }
}
