import { z } from "zod";
import { founder } from "@/lib/auth";
import { labDownload, storeLabAssetPart } from "@/lib/assessment-lab-data";
import { AppError, failure, sameOrigin } from "@/lib/security";
import { UPLOAD_CHUNK } from "@/lib/file-limits";

type Context = { params: Promise<{ id: string }> };
export async function GET(req: Request, { params }: Context) {
  try {
    await founder(req);
    const file = await labDownload(z.uuid().parse((await params).id));
    if (!file) throw new AppError(404, "This original file is unavailable.");
    const name = file.name.replace(/[^a-zA-Z0-9 ._-]/g, "_");
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        for (let offset = 0; offset < file.bytes.length; offset += 65536)
          controller.enqueue(
            new Uint8Array(file.bytes.subarray(offset, offset + 65536)),
          );
        controller.close();
      },
    });
    return new Response(stream, {
      headers: {
        "content-type": "application/octet-stream",
        "content-disposition": `attachment; filename="${name}"`,
        "content-length": String(file.bytes.length),
        "cache-control": "private, no-store",
        "content-security-policy": "sandbox; default-src 'none'",
        "x-content-type-options": "nosniff",
      },
    });
  } catch (error) {
    return failure(error);
  }
}

export async function PUT(req: Request, { params }: Context) {
  try {
    sameOrigin(req);
    const actor = await founder(req);
    const id = z.uuid().parse((await params).id);
    const token = z.uuid().parse(req.headers.get("x-lab-upload"));
    const part = z.coerce
      .number()
      .int()
      .min(0)
      .max(99)
      .parse(new URL(req.url).searchParams.get("part") ?? "-1");
    if (Number(req.headers.get("content-length") ?? 0) > UPLOAD_CHUNK)
      throw new AppError(413, "The upload part is too large.");
    const reader = req.body?.getReader();
    if (!reader) throw new AppError(400, "Provide a file part.");
    let size = 0;
    const chunks: Uint8Array[] = [];
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.length;
        if (size > UPLOAD_CHUNK) {
          await reader.cancel();
          throw new AppError(413, "The upload part is too large.");
        }
        chunks.push(value);
      }
    } finally {
      reader.releaseLock();
    }
    return Response.json(
      await storeLabAssetPart(actor.id, id, token, part, Buffer.concat(chunks)),
    );
  } catch (error) {
    return failure(error);
  }
}
