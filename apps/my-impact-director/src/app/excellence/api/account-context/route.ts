import { sameOrigin } from "@/lib/security";
import { NextResponse } from "next/server";
import { currentUser } from "@/sie/lib/auth";
import { setActiveAccountContext } from "@/sie/lib/database";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const user = await currentUser();
    if (!user) return NextResponse.json({ error: "Log in to switch accounts." }, { status: 401 });
    const body = await request.json();
    const contextId = String(body.contextId || "");
    if (!contextId || contextId.length > 100) throw new Error("Choose a valid account.");
    return NextResponse.json(await setActiveAccountContext(user.session_id, contextId));
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to switch accounts." }, { status: 400 });
  }
}
