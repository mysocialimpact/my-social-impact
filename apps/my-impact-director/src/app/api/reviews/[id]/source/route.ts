import { pdfResponse } from "@/lib/pdf-response";
import { visitor } from "@/lib/auth";
import { sourceFile } from "@/lib/reviews";
import { failure } from "@/lib/security";
export async function GET(
  req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  try {
    const file = await sourceFile(await visitor(req), (await ctx.params).id);
    return pdfResponse(file);
  } catch (e) {
    return failure(e);
  }
}
