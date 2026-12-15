import { founder } from "@/lib/auth";
import { AppError } from "@/lib/security";
import { excellenceEnabled } from "@/sie/lib/auth";
import { staffPurposeEvidence } from "@/sie/lib/database";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!excellenceEnabled()) return new Response(null, { status: 404 });
  try {
    const actor = await founder(request);
    if (!actor.emailVerified) return new Response(null, { status: 403 });
    const file = await staffPurposeEvidence((await params).id, actor.id);
    if (!file?.file_data) return new Response(null, { status: 404 });
    const bytes = file.file_data;
    const chunkSize = 256 * 1024;
    let offset = 0;
    const body = new ReadableStream<Uint8Array>({
      pull(controller) {
        if (offset >= bytes.length) return controller.close();
        controller.enqueue(new Uint8Array(bytes.subarray(offset, offset + chunkSize)));
        offset += chunkSize;
      },
    });
    const name = file.file_name.replace(/[^a-z0-9._ -]/gi, "_");
    return new Response(body, { headers: {
      "Content-Type": "application/octet-stream",
      "Content-Disposition": `attachment; filename="${name}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    } });
  } catch (error) {
    if (error instanceof AppError) return new Response(null, { status: error.status });
    throw error;
  }
}
