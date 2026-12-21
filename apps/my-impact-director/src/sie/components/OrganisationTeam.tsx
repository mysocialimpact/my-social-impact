import type { OrganisationTeamMember } from "@/sie/lib/database";
import Link from "next/link";
import type { OrganisationResults } from "@/sie/lib/organisation-results";

export function OrganisationTeam({ members, results }: { members: OrganisationTeamMember[]; results?: OrganisationResults }) {
  return <section className="organisation-team" aria-labelledby="team-heading">
    <div className="hub-heading"><div><p className="eyebrow">Our organisation</p><h2 id="team-heading">Team members.</h2></div><p>{members.length} people · {members.filter(member => member.completedAt).length} assessments completed</p></div>
    <p className="team-note">Individual contributions, kept in their own words. Original answers and assessment history remain available.</p>
    <ul className="team-list">{members.map(member => { const contribution = results?.contributors.find(item => item.userId === member.id); return <li key={member.id}>
      <div className="team-person"><strong>{member.name}</strong>{member.email && <a href={`mailto:${member.email}`}>{member.email}</a>}{member.memberRole === 'expected-participant' && <small>Expected participant · no platform account yet</small>}</div>
      <span className="team-role">{member.memberRole === 'owner' ? 'Owner' : member.memberRole === 'expected-participant' ? 'Team contact' : member.memberRole === 'viewer' ? 'Viewer' : 'Contributor'}</span>
      <div className="team-completion"><span className={`status ${member.completedAt ? 'status-active' : 'status-muted'}`}>{member.completedAt ? 'Assessment complete' : member.inProgress ? 'In progress' : 'Awaiting assessment results'}</span>
      {member.completedAt && <time dateTime={new Date(member.completedAt).toISOString()}>{new Date(member.completedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/London' })}</time>}
      {contribution && <div className="team-contribution"><strong>{contribution.score!.toFixed(1)} <span>/ 5</span></strong>{contribution.reportId && contribution.canViewReport && <Link href={`/excellence/reports/${contribution.reportId}`} aria-label={`View ${member.name}’s individual report`}>View report</Link>}</div>}</div>
    </li>; })}</ul>
  </section>;
}
