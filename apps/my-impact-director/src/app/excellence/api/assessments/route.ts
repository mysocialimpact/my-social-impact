import { AssessmentInputError } from "@/sie/lib/database";
import { failure } from "@/lib/security";
import { notifyCompletedMaturity } from "@/sie/lib/report-notifications";
import { sameOrigin } from "@/lib/security";
import { NextResponse } from "next/server";
import { currentUser } from "@/sie/lib/auth";
import { createClientAssessmentForUser } from "@/sie/lib/database";

export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const user = await currentUser();
    if (user?.member_role === "viewer") return NextResponse.json({ error: "This account has view-only access." }, { status: 403 });
    if (!user) return NextResponse.json({ error: "Log in before completing an assessment." }, { status: 401 });
    const body = await request.json();
    if (body.requestId !== undefined && (typeof body.requestId !== "string" || !/^[0-9a-f-]{36}$/i.test(body.requestId))) throw new AssessmentInputError("Invalid assessment retry key.");
    if (body.route !== undefined && body.route !== "assessment" && body.route !== "quick" && body.route !== "guided") throw new AssessmentInputError("Invalid assessment route.");
    const started = typeof body.startedAt === "string" ? new Date(body.startedAt) : null;
    const startedAt = started && Number.isFinite(started.getTime()) && started.getTime() <= Date.now() ? started.toISOString() : undefined;
    const result = await createClientAssessmentForUser(user.id, Array.isArray(body.answers) ? body.answers : [], { requestId: body.requestId, route: body.route, startedAt, organisationId: user.organisation_id, scope: body.scope });
    const respondent = result.created
      ? await notifyCompletedMaturity(result.reportId, user.email).catch(() => "failed")
      : undefined;
    const delivery = { respondent };
    return NextResponse.json({ reportId: result.reportId, delivery, alreadyCompleted: !result.created }, { status: result.created ? 201 : 200 });
  } catch (error) {
    if (!(error instanceof AssessmentInputError)) return failure(error);
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
