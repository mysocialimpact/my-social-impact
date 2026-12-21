import { AssessmentInputError } from "@/sie/lib/database";
import { failure } from "@/lib/security";
import { sameOrigin } from "@/lib/security";
import { NextResponse } from "next/server";
import { currentUser } from "@/sie/lib/auth";
import { getDataWorkspace, saveDataAssessment, userHasActivePillar } from "@/sie/lib/database";

export const runtime = "nodejs";

export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Log in to access the Data assessment." }, { status: 401 });
  if (!await userHasActivePillar(user.id, "data", user.organisation_id)) return NextResponse.json({ error: "Data is not currently active in your programme." }, { status: 403 });
  return NextResponse.json({ workspace: await getDataWorkspace(user.id, user.organisation_id) });
}

export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const user = await currentUser();
    if (user?.member_role === "viewer") return NextResponse.json({ error: "This account has view-only access." }, { status: 403 });
    if (!user) return NextResponse.json({ error: "Log in to access the Data assessment." }, { status: 401 });
    if (!await userHasActivePillar(user.id, "data", user.organisation_id)) return NextResponse.json({ error: "Data is not currently active in your programme." }, { status: 403 });
    const body = await request.json();
    if (!user.organisation_id || body.organisationId !== user.organisation_id || body.principalId !== user.id) return NextResponse.json({ error: "Your workspace has changed. Reopen this assessment from its dashboard." }, { status: 409 });
    const workspace = await saveDataAssessment(user.id, {
      answers: Array.isArray(body.answers) ? body.answers : [],
      submit: body.action === "submit",
      currentQuestion: body.currentQuestion,
      timing: body.timing
    }, user.organisation_id);
    return NextResponse.json({ workspace });
  } catch (error) {
    if (!(error instanceof AssessmentInputError)) return failure(error);
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
