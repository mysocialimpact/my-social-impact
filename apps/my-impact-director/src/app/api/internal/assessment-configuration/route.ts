import { readLiveConfiguration } from "@/lib/assessment-lab-production";
import { secretMatches } from "@/lib/security";

export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (
    !secret ||
    !secretMatches(req.headers.get("authorization") ?? "", `Bearer ${secret}`)
  )
    return new Response(null, { status: 401 });
  if (process.env.VERCEL_ENV !== "production")
    return new Response(null, { status: 204 });
  try {
    return new Response(null, {
      status: (await readLiveConfiguration(true)) ? 204 : 503,
    });
  } catch {
    return new Response(null, { status: 503 });
  }
}
