import Link from 'next/link';
import { ScoreRing } from '@/sie/components/ScoreRing';
import type { OrganisationResults } from '@/sie/lib/organisation-results';

export function OrganisationMaturity({ results, assessmentHref }: { results: OrganisationResults; assessmentHref?: string }) {
  if (results.score === null) return null;
  return <section id="collective-maturity" className="client-summary organisation-maturity" aria-labelledby="organisation-maturity-heading" data-testid="team-maturity">
    <div><p className="eyebrow">Our collective starting point</p><h2 id="organisation-maturity-heading">{results.maturity}</h2>
      <p className="organisation-result-count"><strong>{results.count} respondent{results.count === 1 ? '' : 's'}</strong> contributing to our team average.</p>
      <p>A shared view of social impact maturity, drawn from the team’s individual assessments. This is a team average, not a separately validated organisational assessment.</p>
      <details className="organisation-method"><summary>How this is calculated</summary><p>Each person contributes equally, using their latest completed, valid Maturity Assessment. Earlier submissions are retained but counted only once per person. Incomplete or invalid submissions are excluded. The average updates as the team completes further assessments.</p><p>The classification uses the full-precision average and existing maturity bands, before rounding the displayed score to one decimal place.</p></details>
      {assessmentHref && <div className="hero-actions"><Link href={assessmentHref} className="button button-small button-secondary">View all assessments <span aria-hidden="true">→</span></Link></div>}
    </div><ScoreRing score={results.score} size="large" label="team average / 5" />
  </section>;
}
