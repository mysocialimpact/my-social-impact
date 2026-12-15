import Link from 'next/link';
import { SiteHeader } from '@/sie/components/SiteHeader';
import { requireClient } from '@/sie/lib/auth';
import { getClientDashboard } from '@/sie/lib/database';
import { validTeamAssessment } from '@/sie/lib/organisation-results';

export const dynamic = 'force-dynamic';

export default async function ClientReportsPage() {
  const user = await requireClient();
  const dashboard = await getClientDashboard(user.id, user.organisation_id);
  const individualAccount = dashboard?.organisation.organisation_type === 'individual';
  const reports = dashboard?.teamAssessments.filter(item => item.reportId && item.canViewReport && validTeamAssessment(item)) || [];
return <div className="app-shell"><SiteHeader area="client" /><main className="page-wrap"><header className="page-title"><div><p className="eyebrow">Report library</p><h1>{individualAccount ? 'Your' : 'Our organisation’s'} <em>evidence.</em></h1></div><p>Private digital reports for {dashboard?.organisation.name}. {individualAccount ? 'Only your own reports are shown.' : dashboard?.canViewTeamDetails ? 'You can review the team’s individual reports.' : 'Your own individual reports are available here.'}</p></header><section className="report-library">{dashboard?.organisation.slug === 'brainstrust' && <article className="panel"><p className="eyebrow">INTERIM · Collective team results</p><h2>Brainstrust — Interim Social Impact Maturity Report</h2><p>All five pillars, individual perspectives, findings and the proposed Data Diagnostic.</p><Link className="button button-orange" href="/excellence/reports/brainstrust-interim">View Interim Maturity Report →</Link></article>}{reports.map(item => <article className="panel" key={item.reportId}><p className="eyebrow">{item.respondentName}</p><h2>Social Impact Maturity Assessment</h2><p>{new Date(item.submittedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/London' })} · {item.score?.toFixed(1)} / 5</p><div className="hero-actions"><Link className="button button-small" href={`/excellence/reports/${item.reportId}`}>Open report</Link></div></article>)}</section></main></div>;
}
