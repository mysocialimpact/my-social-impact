import { AssessmentInputError } from "@/sie/lib/database";
import { failure } from "@/lib/security";
import { sameOrigin } from "@/lib/security";
import { NextResponse } from "next/server";
import { currentUser } from "@/sie/lib/auth";
import { AssessmentAlreadyCompletedError, getAssessmentDraftForUser, saveAssessmentDraftForUser } from "@/sie/lib/database";

export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Log in to load assessment progress." }, { status: 401 });
  return NextResponse.json({ draft: await getAssessmentDraftForUser(user.id, user.organisation_id) });
}

export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const user = await currentUser();
    if (user?.member_role === "viewer") return NextResponse.json({ error: "This account has view-only access." }, { status: 403 });
    if (!user) return NextResponse.json({ error: "Log in to save assessment progress." }, { status: 401 });
    const body = await request.json();
    const draft = await saveAssessmentDraftForUser(user.id, {
      requestId: body.requestId,
      route: "assessment",
      answers: body.answers,
      index: body.index,
      startedAt: body.startedAt,
      updatedAt: body.updatedAt
    }, user.organisation_id, body.scope);
    return NextResponse.json({ draft });
  } catch (error) {
    if (!(error instanceof AssessmentInputError)) return failure(error);
    if (error instanceof AssessmentAlreadyCompletedError) return NextResponse.json({ error: error.message, code: error.code, reportId: error.reportId }, { status: 409 });
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
