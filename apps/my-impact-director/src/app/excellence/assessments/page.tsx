import { SiteHeader } from '@/sie/components/SiteHeader';
import { TeamAssessmentTable } from '@/sie/components/TeamAssessmentTable';
import { requireClient } from '@/sie/lib/auth';
import { getClientDashboard } from '@/sie/lib/database';

export const dynamic = 'force-dynamic';

export default async function AssessmentsPage() {
  const user = await requireClient("/excellence/assessments");
  const dashboard = await getClientDashboard(user.id, user.organisation_id);
  const individualAccount = dashboard?.organisation.organisation_type === 'individual';
  return <div className="app-shell"><SiteHeader area="client" /><main className="page-wrap">
    <header className="page-title"><div><p className="eyebrow">{dashboard?.organisation.name}</p><h1>{individualAccount ? 'Your' : 'Our'} <em>assessments.</em></h1></div><p>{individualAccount ? 'Your completed assessments and history, available only within your personal account.' : 'Every individual perspective, together in one place. The team average uses each person’s latest valid completion; earlier assessments remain part of our history.'}</p></header>
    <TeamAssessmentTable assessments={dashboard?.teamAssessments || []} members={dashboard?.team || []} />
  </main></div>;
}
