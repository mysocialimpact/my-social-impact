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
    const response = failure(e);
    if (!req.headers.get("accept")?.includes("text/html")) return response;
    const { reference } = await response.json();
    const access = [400, 401, 403, 404, 410].includes(response.status);
    return new Response(null, {
      status: 303,
      headers: {
        "cache-control": "private, no-store",
        location:
          "/download-help?ref=" + reference + (access ? "&access=1" : ""),
      },
    });
  }
}
