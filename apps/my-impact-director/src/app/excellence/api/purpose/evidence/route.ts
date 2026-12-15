import { sameOrigin } from "@/lib/security";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { currentUser } from "@/sie/lib/auth";
import { addPurposeEvidence, getPurposeWorkspace, userHasActivePillar } from "@/sie/lib/database";
import { PURPOSE_EVIDENCE_CATEGORIES } from "@/sie/lib/purpose";

export const runtime = "nodejs";

const MAX_FILE_SIZE = 15 * 1024 * 1024;
const ALLOWED_EXTENSIONS = new Set([".pdf", ".doc", ".docx", ".ppt", ".pptx", ".xls", ".xlsx", ".txt", ".rtf", ".odt"]);

export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const user = await currentUser();
    if (!user) return NextResponse.json({ error: "Log in to upload supporting evidence." }, { status: 401 });
    if (!await userHasActivePillar(user.id, "purpose", user.organisation_id)) return NextResponse.json({ error: "Purpose is not currently active in your programme." }, { status: 403 });
    const workspace = await getPurposeWorkspace(user.id, user.organisation_id);
    if (!workspace?.assessmentId || (workspace.status !== "assessment_complete" && workspace.status !== "complete")) throw new Error("Complete the Purpose assessment before adding evidence.");
    const form = await request.formData();
    if (!user.organisation_id || form.get("organisationId") !== user.organisation_id) return NextResponse.json({ error: "Your workspace has changed. Reopen this assessment from its dashboard." }, { status: 409 });
    const file = form.get("file");
    const category = String(form.get("category") || "Other Relevant Documents");
    const notes = String(form.get("notes") || "").trim();
    if (!(file instanceof File) || !file.name) throw new Error("Choose a document to upload.");
    if (file.size > MAX_FILE_SIZE) throw new Error("Each document must be 15MB or smaller.");
    const extension = path.extname(file.name).toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(extension)) throw new Error("Upload a PDF, Office document, text file or presentation.");
    if (!PURPOSE_EVIDENCE_CATEGORIES.includes(category as (typeof PURPOSE_EVIDENCE_CATEGORIES)[number])) throw new Error("Choose a valid evidence category.");
    const storedName = `${randomUUID()}${extension}`;
    await addPurposeEvidence(user.id, { fileName: path.basename(file.name), storedName, mimeType: file.type || "application/octet-stream", size: file.size, category, notes, fileData: Buffer.from(await file.arrayBuffer()) }, user.organisation_id);
    return NextResponse.json({ workspace: await getPurposeWorkspace(user.id, user.organisation_id) }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to upload this document." }, { status: 400 });
  }
}
