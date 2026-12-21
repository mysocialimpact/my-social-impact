import { NextResponse } from "next/server";
import { sameOrigin } from "@/lib/security";
import { currentUser } from "@/sie/lib/auth";
import { authorShareVersion } from "@/sie/lib/database";
import { createReportAccessToken } from "@/sie/lib/report-access";

async function change(request: Request, id: string, revoke: boolean) {
  try {
    sameOrigin(request);
    const user = await currentUser();
    if (user?.member_role === "viewer") return NextResponse.json({ error: "This account has view-only access." }, { status: 403 });
    if (!user?.organisation_id) return NextResponse.json({ error: "Sign in to your workspace." }, { status: 401 });
    const version = await authorShareVersion(user.id, user.organisation_id, id, revoke);
    if (version === null) return NextResponse.json({ error: "Report not found." }, { status: 404 });
    if (revoke) return NextResponse.json({ revoked: true });
    const url = new URL("/excellence/shared", process.env.APP_ORIGIN || "https://www.myimpactdirector.com");
    url.hash = createReportAccessToken(id, version);
    return NextResponse.json({ link: url.href });
  } catch {
    return NextResponse.json({ error: "Could not change sharing for this report." }, { status: 400 });
  }
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return change(request, (await params).id, false);
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return change(request, (await params).id, true);
}
