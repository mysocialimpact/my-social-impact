import { NextResponse } from "next/server";
import { z } from "zod";
import { founder } from "@/lib/auth";
import { AppError, sameOrigin } from "@/lib/security";
import { excellenceEnabled } from "@/sie/lib/auth";
import { setOrganisationPillar } from "@/sie/lib/database";

const update = z.object({
  organisationId: z.uuid(),
  pillar: z.enum(["purpose", "leadership", "data", "delivery", "communication"]),
  active: z.boolean(),
});

export async function POST(request: Request) {
  if (!excellenceEnabled()) return NextResponse.json({ error: "Not found." }, { status: 404 });
  try {
    sameOrigin(request);
    const staff = await founder(request);
    if (!staff.emailVerified) return NextResponse.json({ error: "Verified founder access is required." }, { status: 403 });
    const { organisationId, pillar, active } = update.parse(await request.json());
    return NextResponse.json(await setOrganisationPillar(organisationId, pillar, active, staff.id));
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to update programme." },
      { status: error instanceof AppError ? error.status : 400 });
  }
}
