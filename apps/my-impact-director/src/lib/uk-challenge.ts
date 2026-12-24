import { publishedReports } from "./pwc-public";
import { challengeVersion, percentages, type Benchmark } from "./challenge";
import { benchmark } from "./challenge-store";
import { publicEvidenceMilestone } from "./impact-public";
import { impactScope } from "./impact";
import { consentVersion } from "./impact-definitions";
import { qualifyingPurchase } from "./founding-50";
import { query } from "./db";

export type Progress = Benchmark & {
  participants: number;
  customers: number;
  comparable: number | null;
  historic: number | null;
  milestone: number;
};
export type Example = { key: string; score: number | null };

// Only UK, current, explicitly authorised research. Check the latest choice
// before testing permission. Private scores never leave this module.
async function historical() {
  const rows = await query<{
    digest: string;
    score: Parameters<typeof percentages>[0];
  }>(
    `${impactScope}
 select distinct s.sha256 as digest,a.score
 from submissions s join assessments a on a.report_id=s.id
 join director.impact_report_context c on c.report_id=s.id and c.organisation_ref=s.org
 join director.impact_categories cat on cat.organisation_ref=c.organisation_ref
 join lateral (select version,granted from director.impact_permissions
 where report_id=s.id and scope='aggregate-research-and-benchmarking' order by id desc limit 1) p
 on p.granted and p.version=$1
 where a.framework='excellence' and a.version=$2 and s.commercial_model='snapshot_v1'
 and c.country in ('UK','GB','United Kingdom') and nullif(trim(s.reporting_period),'') is not null
 and nullif(a.methodology,'') is not null and a.score->>'provisional'='false' and (cat.sector<>'B Corps' or cat.basis='Verified')
 and not exists(select 1 from director.audit e where e.action in ('gbic-entry','gbic-start') and e.resource_id=a.id::text)`,
    [consentVersion, challengeVersion],
  );
  return rows
    .filter((x) => x.score?.principles?.length === 5 && percentages(x.score))
    .map((x) => x.digest);
}

// Keep enrolment, authorised comparable documents and commerce independent.
// A start and a later verified profile refer to the same review.
async function participation() {
  const [counts] = await query<{
    participants: number;
    completed: number;
    customers: number;
    eligible_files: string[] | null;
  }>(
    `
 with entries as (
 select distinct on (e.resource_id) e.resource_id,e.actor_id,e.created_at,e.metadata->>'report' report
 from director.audit e where e.action in ('gbic-start','gbic-entry') and coalesce(e.metadata->>'region','uk')='uk'
 order by e.resource_id,e.id
 ), finished as (
 select e.* from entries e join director.audit done on done.event_key='gbic-ready:'||e.resource_id
 )
 select count(distinct coalesce(account.canonical_owner_id,f.actor_id))::int participants,count(*)::int completed,
 (select count(distinct coalesce(u.canonical_owner_id,u.id))::int from entries e
 join director.assessment_orders o on o.report_id::text=e.report and o.paid_at>=e.created_at
 join director.users u on u.id=o.owner_id join director.reports r on r.id=o.report_id where ${qualifyingPurchase}) customers,
 (select array_agg(distinct metadata->>'pdf') from director.audit where action='gbic-place'
 and metadata->>'region'='uk' and metadata->>'version'=$1 and metadata->>'eligible'='true'
 and metadata->>'contribute'='true') eligible_files
 from finished f left join director.users account on account.id=f.actor_id`,
    [challengeVersion],
  );
  return counts;
}
export function combineHistory(active: string[], history: string[]) {
  const unique = new Set(active.filter(Boolean));
  const current = unique.size;
  for (const id of history) if (id) unique.add(id);
  return { comparable: unique.size, historic: unique.size - current };
}
export async function publicExamples() {
  const pub = await publishedReports().catch(() => null);
  const examples: Example[] = ["wwf", "migrateful", "national-trust"].map(
    (key) => ({
      key,
      score: pub?.scores.find((r) => r.key === key)?.score ?? null,
    }),
  );
  return { pub, examples };
}
export async function ukChallenge() {
  const [{ pub, examples }, primary, counts, research] = await Promise.all([
    publicExamples(),
    benchmark("uk").catch(() => null),
    participation().catch(() => null),
    historical().catch(() => null),
  ]);
  if (!primary || !counts) return { examples, progress: null };
  const totals =
    pub?.complete && research
      ? combineHistory(counts.eligible_files ?? [], [
          ...research,
          ...pub.documents
            .filter((x) => x.version === challengeVersion)
            .map((x) => x.digest),
        ])
      : { comparable: null, historic: null };
  const progress: Progress = {
    ...primary,
    ...totals,
    participants: counts.participants,
    completed: counts.completed,
    customers: counts.customers,
    milestone: publicEvidenceMilestone,
    // Never show an award-selected sample as a participant average.
    ...(totals.comparable == null || totals.comparable < publicEvidenceMilestone
      ? { averages: null, date: null, sample: 0 }
      : {}),
  };
  return { examples, progress };
}
