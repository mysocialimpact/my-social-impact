import { AssessmentInputError } from "@/sie/lib/database";
import { failure } from "@/lib/security";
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
    if (!contextId || contextId.length > 100) throw new AssessmentInputError("Choose a valid account.");
    return NextResponse.json(await setActiveAccountContext(user.session_id, contextId));
  } catch (error) {
    if (!(error instanceof AssessmentInputError)) return failure(error);
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
