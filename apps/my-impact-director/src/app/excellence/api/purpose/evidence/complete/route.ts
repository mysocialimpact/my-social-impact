import { AssessmentInputError } from "@/sie/lib/database";
import { failure } from "@/lib/security";
import { sameOrigin } from "@/lib/security";
import { NextResponse } from "next/server";
import { currentUser } from "@/sie/lib/auth";
import { completePurposeEvidence, userHasActivePillar } from "@/sie/lib/database";

export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const user = await currentUser();
    if (user?.member_role === "viewer") return NextResponse.json({ error: "This account has view-only access." }, { status: 403 });
    if (!user) return NextResponse.json({ error: "Log in to complete this step." }, { status: 401 });
    if (!await userHasActivePillar(user.id, "purpose", user.organisation_id)) return NextResponse.json({ error: "Purpose is not currently active in your programme." }, { status: 403 });
    const body = await request.json();
    if (!user.organisation_id || body.organisationId !== user.organisation_id || body.principalId !== user.id) return NextResponse.json({ error: "Your workspace has changed. Reopen this assessment from its dashboard." }, { status: 409 });
    return NextResponse.json({ workspace: await completePurposeEvidence(user.id, user.organisation_id) });
  } catch (error) {
    if (!(error instanceof AssessmentInputError)) return failure(error);
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
