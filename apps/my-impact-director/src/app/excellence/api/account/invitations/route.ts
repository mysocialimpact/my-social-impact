import { AssessmentInputError } from "@/sie/lib/database";
import { failure } from "@/lib/security";
import { sameOrigin } from "@/lib/security";
import { NextResponse } from "next/server";
import { currentUser } from "@/sie/lib/auth";
import { cancelOrganisationInvitation, createOrganisationInvitation } from "@/sie/lib/database";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const user = await currentUser();
    if (!user || user.active_context_type === "founder" || !user.organisation_id) return NextResponse.json({ error: "Open an organisation account to invite colleagues." }, { status: 403 });
    const body = await request.json();
    const invitation = await createOrganisationInvitation(user.id, user.organisation_id, { name: String(body.name || ""), email: String(body.email || ""), memberRole: String(body.memberRole || "member") });
    const origin = process.env.APP_ORIGIN || new URL(request.url).origin;
    return NextResponse.json({ invitation: { id: invitation.id, email: invitation.email, url: `${origin}/excellence/join/${invitation.token}`, expiresInDays: invitation.expiresInDays } }, { status: 201 });
  } catch (error) {
    if (!(error instanceof AssessmentInputError)) return failure(error);
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  try {
    sameOrigin(request);
    const user = await currentUser();
    if (!user || user.active_context_type === "founder" || !user.organisation_id) return NextResponse.json({ error: "Open an organisation account to manage invitations." }, { status: 403 });
    const body = await request.json();
    await cancelOrganisationInvitation(user.id, user.organisation_id, String(body.invitationId || ""));
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (!(error instanceof AssessmentInputError)) return failure(error);
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
