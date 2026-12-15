import { sameOrigin } from "@/lib/security";
import { NextResponse } from "next/server";
import { currentUser } from "@/sie/lib/auth";
import { acceptOrganisationInvitation, setActiveAccountContext } from "@/sie/lib/database";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const user = await currentUser();
    if (!user) return NextResponse.json({ error: "Sign in to accept." }, { status: 401 });
    const body = await request.json();
    const result = await acceptOrganisationInvitation(String(body.token || ""), user.id, user.email);
    const response = NextResponse.json({ ok: true, destination: "/excellence/dashboard" });
    await setActiveAccountContext(user.session_id, result.organisationId);
    return response;
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to accept this invitation." }, { status: 400 });
  }
}
