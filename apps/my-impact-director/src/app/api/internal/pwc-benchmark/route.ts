import { secretMatches } from "@/lib/security";
import { runPwcBenchmark } from "@/lib/pwc-benchmark-worker";
export const dynamic = "force-dynamic";
export const maxDuration = 300;
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (
    !secret ||
    !secretMatches(req.headers.get("authorization") || "", `Bearer ${secret}`)
  )
    return new Response(null, { status: 401 });
  try {
    const status = await runPwcBenchmark();
    return Response.json(
      { status },
      { headers: { "cache-control": "private, no-store" } },
    );
  } catch {
    console.warn("PwC benchmark worker deferred");
    return new Response(null, { status: 503 });
  }
}
