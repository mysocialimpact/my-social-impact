import { NextResponse } from "next/server";
import { getReport, userCanAccessReport } from "@/sie/lib/database";
import { currentUser } from "@/sie/lib/auth";
import { buildReportPdf } from "@/sie/lib/pdf-report";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await currentUser();
  const founderView = Boolean(user?.active_context_type === "founder" && ["founder", "admin"].includes(user.role));
  if (!user || !await userCanAccessReport(user.id, id, founderView ? null : user.organisation_id)) return NextResponse.json({ error: "Report not found" }, { status: 404 });
  const report = await getReport(id);
  if (!report) return NextResponse.json({ error: "Report not found" }, { status: 404 });
  const pdf = await buildReportPdf(report);
  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${report.organisationName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-social-impact-maturity-assessment.pdf"`,
      "Cache-Control": "private, no-store"
    }
  });
}
