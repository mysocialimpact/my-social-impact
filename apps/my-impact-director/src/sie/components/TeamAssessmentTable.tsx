import Link from 'next/link';
import { validTeamAssessment, type TeamAssessment } from '@/sie/lib/organisation-results';
import type { OrganisationTeamMember } from '@/sie/lib/database';

export function TeamAssessmentTable({ assessments, members }: { assessments: TeamAssessment[]; members: OrganisationTeamMember[] }) {
  const pending = members.filter(member => !member.completedAt && !assessments.some(item => item.userId === member.id));
  if (!assessments.length && !pending.length) return <div className="empty-state">No team assessments have been submitted yet.</div>;
  return <div className="table-panel team-assessment-panel"><table className="data-table team-assessment-table">
    <caption className="sr-only">Individual assessments, including retained historical submissions and pending respondents</caption>
    <thead><tr><th scope="col">Respondent</th><th scope="col">Assessment</th><th scope="col">Completion date</th><th scope="col">Status</th><th scope="col">Score</th><th scope="col">Results</th></tr></thead>
    <tbody>{assessments.map(item => {
      const valid = validTeamAssessment(item);
      return <tr key={item.id} data-assessment-id={item.id}>
        <th scope="row" data-label="Respondent"><strong>{item.respondentName}</strong></th>
        <td data-label="Assessment">{item.version === 'snapshot-v1' ? 'Maturity Assessment' : item.version}</td>
        <td data-label="Completion date">{item.status === 'completed' ? <time dateTime={new Date(item.submittedAt).toISOString()}>{new Date(item.submittedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/London' })}</time> : 'Not completed'}</td>
        <td data-label="Status"><span className={`status ${valid ? 'status-active' : 'status-muted'}`}>{valid ? 'Complete' : item.status === 'completed' ? 'Needs review' : 'Incomplete'}</span></td>
        <td data-label="Score" className="score-cell">{valid ? `${item.score!.toFixed(1)} / 5` : '—'}</td>
        <td data-label="Results">{valid && item.reportId && item.canViewReport ? <Link href={`/excellence/reports/${item.reportId}`} aria-label={`View ${item.respondentName}’s assessment report`}>View report</Link> : <span className="team-note">{valid && item.reportId ? 'Respondent / owner access' : 'Not available'}</span>}</td>
      </tr>;
    })}{pending.map(member => <tr key={member.id} className="team-assessment-pending"><th scope="row" data-label="Respondent"><strong>{member.name}</strong></th><td data-label="Assessment">Maturity Assessment</td><td data-label="Completion date">—</td><td data-label="Status"><span className="status status-muted">{member.inProgress ? 'In progress' : 'Awaiting assessment results'}</span></td><td data-label="Score">—</td><td data-label="Results">Not yet available</td></tr>)}</tbody>
  </table></div>;
}
