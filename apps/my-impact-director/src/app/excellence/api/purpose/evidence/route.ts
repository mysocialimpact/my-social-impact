import { AssessmentInputError } from "@/sie/lib/database";
import { failure } from "@/lib/security";
import { sameOrigin } from "@/lib/security";
import path from "node:path";
import { NextResponse } from "next/server";
import { z } from "zod";
import { currentUser } from "@/sie/lib/auth";
import { getPurposeWorkspace, storePurposeEvidencePart } from "@/sie/lib/database";
import { evidencePartBytes, maxEvidenceBytes } from "@/sie/lib/evidence-size";
import { PURPOSE_EVIDENCE_CATEGORIES } from "@/sie/lib/purpose";

export const runtime = "nodejs";

const extensions = new Set([".pdf", ".doc", ".docx", ".ppt", ".pptx", ".xls", ".xlsx", ".txt", ".rtf", ".odt"]);
const upload = z.object({
  uploadId: z.uuid(),
  part: z.coerce.number().int().nonnegative(),
  size: z.coerce.number().int().positive().max(maxEvidenceBytes),
  fileName: z.string().trim().min(1).max(255),
  mimeType: z.string().max(120),
  category: z.enum(PURPOSE_EVIDENCE_CATEGORIES),
  notes: z.string().trim().max(2000),
});

export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const user = await currentUser();
    if (user?.member_role === "viewer") return NextResponse.json({ error: "This account has view-only access." }, { status: 403 });
    if (!user) return NextResponse.json({ error: "Log in to upload supporting evidence." }, { status: 401 });
    const form = await request.formData();
    if (!user.organisation_id || form.get("organisationId") !== user.organisation_id || form.get("principalId") !== user.id)
      return NextResponse.json({ error: "Your workspace has changed. Reopen this assessment from its dashboard." }, { status: 409 });
    const values = upload.parse(Object.fromEntries(form));
    const fileName = path.basename(values.fileName);
    if (!extensions.has(path.extname(fileName).toLowerCase()))
      throw new AssessmentInputError("Upload a PDF, Office document, text file or presentation.");
    const file = form.get("file");
    const remaining = values.size - values.part * evidencePartBytes;
    if (!(file instanceof File) || remaining <= 0 || file.size !== Math.min(evidencePartBytes, remaining))
      throw new AssessmentInputError("This part of the evidence file is incomplete.");
    const complete = await storePurposeEvidencePart(user.id, user.organisation_id, {
      ...values, fileName, contents: Buffer.from(await file.arrayBuffer()),
    });
    return NextResponse.json({
      complete,
      workspace: complete ? await getPurposeWorkspace(user.id, user.organisation_id) : undefined,
    }, { status: complete ? 201 : 202 });
  } catch (error) {
    if (!(error instanceof AssessmentInputError) && !(error instanceof z.ZodError)) return failure(error);
    return NextResponse.json({ error: error instanceof z.ZodError ? "Check file type, size and notes." : error.message }, { status: 400 });
  }
}
