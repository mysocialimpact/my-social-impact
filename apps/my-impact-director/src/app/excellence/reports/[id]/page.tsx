import { notFound, redirect } from "next/navigation";
import { ReportContent } from "@/sie/components/ReportContent";
import { SiteHeader } from "@/sie/components/SiteHeader";
import { requireClient } from "@/sie/lib/auth";
import { getReport, userCanAccessReport } from "@/sie/lib/database";

export const dynamic = "force-dynamic";

export default async function ReportPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ delivery?: string }> }) {
  const { id } = await params;
  const user = await requireClient("/excellence/reports/" + id);
  const founderView = user.active_context_type === "founder" && ["founder", "admin"].includes(user.role);
  if (!await userCanAccessReport(user.id, id, founderView ? null : user.organisation_id)) notFound();
  const report = await getReport(id);
  if (!report) notFound();
  const delivery = (await searchParams).delivery;
  return (
    <div className="app-shell">
      <SiteHeader area={founderView ? "admin" : "client"} />
      <main className="page-wrap">
        <header className="page-title"><div><p className="eyebrow"><span className="completion-tick">✓</span> Assessment complete</p><h1>Your report is <em>ready.</em></h1><p>{delivery === "sent" ? "We’ve emailed your private digital report link. You can also return to it securely through your account." : delivery === "failed" ? "Your report is safely stored in your account. The email could not be sent, and MSI has the delivery record for follow-up." : delivery === "not_configured" ? "Your private digital report is safely stored in your account. Email delivery is not yet enabled." : delivery === "pending" ? "Your report is safely stored in your account. Email delivery is being prepared." : "Your private digital report is safely stored in your account."}</p></div></header>
        <ReportContent report={report} meetingHref={`mailto:marcus@mysocialimpact.org?subject=${encodeURIComponent(`Maturity Assessment review request - ${report.organisationName}`)}`} />
      </main>
    </div>
  );
}
