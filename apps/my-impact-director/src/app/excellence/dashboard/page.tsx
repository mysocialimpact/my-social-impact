import Link from 'next/link';
import { OrganisationTeam } from '@/sie/components/OrganisationTeam';
import { OrganisationMaturity } from '@/sie/components/OrganisationMaturity';
import { PillarIcon } from '@/sie/components/PillarIcon';
import { SiteHeader } from '@/sie/components/SiteHeader';
import { ExcellenceMap, SnapshotStartStatus } from '@/sie/components/JourneyProgress';
import { requireClient } from '@/sie/lib/auth';
import { getAssessmentDraftForUser, getClientDashboard, getDataWorkspace, getPurposeWorkspace } from '@/sie/lib/database';
import { PILLARS } from '@/sie/lib/questions';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const user = await requireClient();
  const dashboard = await getClientDashboard(user.id, user.organisation_id);
  const personalReport = dashboard?.latestReport;
  const assessmentDraft = personalReport ? null : await getAssessmentDraftForUser(user.id, user.organisation_id);
  const assessmentProgress = assessmentDraft?.answers.filter(answer => answer !== null).length || 0;
  const activePillars = dashboard?.activePillars || [];
  const purpose = personalReport && activePillars.includes('purpose') ? await getPurposeWorkspace(user.id, user.organisation_id) : null;
  const data = personalReport && activePillars.includes('data') ? await getDataWorkspace(user.id, user.organisation_id) : null;
  const results = dashboard?.results;
  const individualAccount = dashboard?.organisation.organisation_type === 'individual';
  const journey = dashboard?.journey;
  const snapshotIncomplete = Boolean(journey && journey.completedResponses < journey.expectedResponses);
  const outstandingNames = journey?.outstandingParticipants.map(participant => participant.name) || [];
  const outstandingLabel = outstandingNames.length === 1 ? outstandingNames[0] : outstandingNames.length === 2 ? outstandingNames.join(' and ') : `${outstandingNames.slice(0, -1).join(', ')} and ${outstandingNames.at(-1)}`;
  const dataAvailable = activePillars.includes('data') && Boolean(personalReport);
  return <div className="app-shell"><SiteHeader area="client" /><main className="page-wrap client-hub">
    <header className="page-title journey-dashboard-hero" id="journey-current-position"><div>{dashboard?.organisation.slug === 'brainstrust' ? <div className="brainstrust-hero-identity"><img src="/brand/brainstrust-logo.png" alt="brainstrust — the brain cancer people" width="300" height="100"/><p className="eyebrow">Brainstrust · Organisation dashboard</p></div> : <p className="eyebrow">{dashboard?.organisation.name || user.organisation_name}</p>}<h1>{individualAccount ? 'Your' : 'Our'} path to <em>excellence.</em></h1>{!individualAccount && journey && <div className="journey-snapshot-copy"><span className={`status ${snapshotIncomplete ? 'status-progress' : 'status-active'}`}>{snapshotIncomplete ? 'Provisional maturity snapshot' : 'Starting snapshot complete'}</span><strong>Maturity Snapshot — {journey.completedResponses} of {journey.expectedResponses} responses complete ({journey.completionPercent}%)</strong><p>{journey.completedResponses} team member{journey.completedResponses === 1 ? '' : 's'} {journey.completedResponses === 1 ? 'has' : 'have'} shared {journey.completedResponses === 1 ? 'a perspective' : 'their perspectives'}, providing an initial picture of {journey.organisationName}’s social impact maturity. {snapshotIncomplete && outstandingLabel ? `${outstandingLabel} ${outstandingNames.length === 1 ? 'is' : 'are'} still expected before the team’s starting snapshot is complete.` : 'The team’s confirmed starting snapshot is complete.'}</p></div>}</div><aside className="journey-hero-next"><p>Welcome, {user.name}. {individualAccount ? 'This is your personal view of your assessment progress and results.' : 'This shared view keeps collective results separate from every person’s private assessment responses.'}</p>{results?.score !== null && results?.score !== undefined && <div><span>Current team average</span><strong>{results.score.toFixed(1)} <small>/ 5</small></strong></div>}{dataAvailable ? <Link href="/excellence/data/assessment">Next: Explore your Data Diagnostic <span aria-hidden="true">→</span></Link> : !personalReport ? <Link href="/excellence/snapshot">Next: Complete your Maturity Assessment <span aria-hidden="true">→</span></Link> : <span className="journey-next-unavailable">Next stage will appear when it becomes available.</span>}</aside></header>
    {results && <OrganisationMaturity results={results} assessmentHref="/excellence/assessments" />}
    <ExcellenceMap snapshotComplete={Boolean(results?.count)} userId={user.id} initialProgress={assessmentProgress} activePillars={activePillars} purposeStatus={purpose?.status} purposeProgress={purpose?.progress} dataStatus={data?.status} dataProgress={data?.progress} />
    {!personalReport && <section className="snapshot-mission"><div><p className="eyebrow">Your individual contribution</p><h2>Social Impact Maturity Assessment</h2><p>Add your perspective across Purpose, Leadership, Data, Delivery and Communication. Your completed assessment contributes equally to the team’s starting point.</p><SnapshotStartStatus userId={user.id} initialProgress={assessmentProgress} /></div><div className="mission-action"><strong>10–15</strong><span>minutes</span><p>Pause and return whenever you need to.</p></div></section>}
    <section className="hub-heading"><div><p className="eyebrow">{individualAccount ? 'Your five-pillar baseline' : 'Our five-pillar baseline'}</p><h2>{results?.count ? individualAccount ? 'Where you are today.' : 'Where we are, together.' : 'The journey ahead.'}</h2></div><p>{results?.count ? individualAccount ? 'Each pillar reflects your latest completed assessment.' : 'Each pillar shows the same respondents’ average. Active pillars are the areas selected for deeper work.' : 'The Maturity Assessment will provide the starting point for deeper work.'}</p></section>
    <section className="hub-pillar-grid">{PILLARS.map(pillar => {
      const score = results?.pillarScores.find(item => item.pillar === pillar.key)?.score;
      const active = activePillars.includes(pillar.key);
      const isPurpose = pillar.key === 'purpose';
      const isData = pillar.key === 'data';
      const purposeComplete = isPurpose && purpose?.status === 'complete';
      const purposeStarted = isPurpose && Boolean(purpose && purpose.status !== 'not_started');
      const dataComplete = isData && data?.status === 'complete';
      const dataStarted = isData && Boolean(data && data.status !== 'not_started');
      const pathwayComplete = purposeComplete || dataComplete;
      const pathwayStarted = purposeStarted || dataStarted;
      const statusLabel = !active ? 'Not currently in your programme' : pathwayComplete ? 'Your assessment complete' : pathwayStarted ? 'Your assessment in progress' : 'Active';
      return <article id={isData && active ? 'data-diagnostic' : undefined} className={`hub-pillar ${active ? pathwayComplete ? 'is-complete' : 'is-current' : 'is-disabled'}`} key={pillar.key}>
        <div className="hub-pillar-top"><PillarIcon pillar={pillar.key} /><span className={`status ${active ? 'status-active' : 'status-muted'}`}>{statusLabel}</span></div>
        <span className="number">{pillar.number}</span><h3>{pillar.label}</h3><p>{pillar.strapline}</p>
        {score !== undefined && <div className="hub-score"><span>Team average</span><strong>{score.toFixed(1)}</strong></div>}
        {purposeStarted && <div className="hub-progress"><i style={{ width: `${purpose?.progress || 0}%` }} /><span>{purpose?.progress || 0}% of your Purpose pathway</span></div>}
        {dataStarted && <div className="hub-progress data-hub-progress"><i style={{ width: `${data?.progress || 0}%` }} /><span>{data?.progress || 0}% of your individual Data assessment</span></div>}
        {active && isPurpose && personalReport ? <Link href="/excellence/purpose">{purposeComplete ? 'Review your pathway' : purposeStarted ? 'Continue your pathway →' : 'Begin your pathway →'}</Link>
          : active && isData && personalReport ? <Link className="data-assessment-link" href="/excellence/data/assessment">{dataComplete ? 'Review your assessment' : dataStarted ? 'Continue your Data assessment →' : 'Begin your Data assessment →'}</Link>
          : <span className="muted-link">{!active ? 'Not currently in your programme' : !personalReport ? 'Complete your assessment to continue' : 'Programme active · journey content to follow'}</span>}
      </article>;
    })}</section>
    {dashboard && !individualAccount && <OrganisationTeam members={dashboard.team} results={results} />}
    <div className="organisation-history-link"><Link href="/excellence/assessments">Explore the full assessment history <span aria-hidden="true">→</span></Link></div>
  </main></div>;
}
