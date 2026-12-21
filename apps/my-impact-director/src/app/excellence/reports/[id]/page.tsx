import { CustomerError } from "@/components/customer-error";
import { ShareExcellenceReport } from "@/sie/components/ShareExcellenceReport";
import { notFound } from "next/navigation";
import { ReportContent } from "@/sie/components/ReportContent";
import { SiteHeader } from "@/sie/components/SiteHeader";
import { requireClient } from "@/sie/lib/auth";
import { authorShareVersion, getReport, reportDeliveryStatus, userCanAccessReport } from "@/sie/lib/database";

export const dynamic = "force-dynamic";

export default async function ReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireClient("/excellence/reports/" + id);
  const founderView = user.active_context_type === "founder" && ["founder", "admin"].includes(user.role);
  if (!await userCanAccessReport(user.id, id, founderView ? null : user.organisation_id)) notFound();
  const report = await getReport(id);
  if (!report) notFound();
  const [delivery, shareVersion] = await Promise.all([reportDeliveryStatus(id), authorShareVersion(user.id, user.organisation_id, id)]);
  return (
    <div className="app-shell">
      <SiteHeader area={founderView ? "admin" : "client"} />
      <main className="page-wrap">
        <header className="page-title"><div><p className="eyebrow"><span className="completion-tick">✓</span> Assessment complete</p><h1>Your report is <em>ready.</em></h1><p>{delivery === "sent" ? "We’ve emailed your private digital report link. You can also return to it securely through your account." : delivery === "failed" ? <CustomerError message="Your report is safely stored in your account. We couldn’t email the link, but you can open the report here."/> : delivery === "not_configured" ? <CustomerError unexpected={false} message="Your private digital report is safely stored in your account. Email delivery is not yet enabled."/> : delivery === "pending" ? "Your report is safely stored in your account. Email delivery is being prepared." : "Your private digital report is safely stored in your account."}</p></div></header>
        <ReportContent report={report} meetingHref={`mailto:marcus@mysocialimpact.org?subject=${encodeURIComponent(`Maturity Assessment review request - ${report.organisationName}`)}`} />
        {shareVersion !== null && <ShareExcellenceReport reportId={id} />}
      </main>
    </div>
  );
}
