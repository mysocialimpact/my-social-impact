import { revalidatePath } from "next/cache";
import { refreshImpact } from "@/lib/impact";
import { secretMatches, failure, rateLimit } from "@/lib/security";
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (
    !secret ||
    !secretMatches(
      request.headers.get("authorization") || "",
      `Bearer ${secret}`,
    )
  )
    return new Response(null, { status: 401 });
  try {
    await rateLimit("impact-scheduled", 4, 3600);
    await refreshImpact("scheduled");
    revalidatePath("/impact");
    return Response.json({ ok: true });
  } catch (e) {
    return failure(e);
  }
}
