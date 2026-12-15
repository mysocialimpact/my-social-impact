import { NextResponse } from "next/server";
import { sameOrigin } from "@/lib/security";
import { excellenceEnabled } from "@/sie/lib/auth";
import { getPublicReport } from "@/sie/lib/database";
import { readReportAccessToken } from "@/sie/lib/report-access";

const noStore = { "Cache-Control": "private, no-store" };

export async function POST(request: Request) {
  if (!excellenceEnabled()) return new Response(null, { status: 404, headers: noStore });
  try {
    sameOrigin(request);
    const token: unknown = (await request.json()).token;
    const share = typeof token === "string" && token.length <= 105 ? readReportAccessToken(token) : null;
    const report = share && await getPublicReport(share.reportId, share.version);
    return report
      ? NextResponse.json({ report }, { headers: noStore })
      : NextResponse.json({ error: "This shared link is invalid, expired or revoked." }, { status: 404, headers: noStore });
  } catch {
    return NextResponse.json({ error: "Could not open this report." }, { status: 400, headers: noStore });
  }
}
