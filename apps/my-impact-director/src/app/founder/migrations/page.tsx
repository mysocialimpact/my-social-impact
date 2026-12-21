import Link from "next/link";
import { requireFounderPage } from "@/lib/founder-page";
import { query } from "@/lib/db";
import { PURPOSE_OPEN_QUESTIONS, PURPOSE_SECTIONS } from "@/sie/lib/purpose";
import { OwnerHandover } from "./owner-handover";
import { DATA_QUESTIONS } from "@/sie/lib/data";

export const dynamic = "force-dynamic";
export const metadata = { title: "Migrations · Founder", robots: { index: false, follow: false } };
type Person = { id: string | null; name: string; job: string | null; role: string | null; relationship: string };
type Draft = { id: string; contact_profile_id?: string; participant_contact_profile_id?: string; ratings: [number, number | null][]; updated_at: string; written_count: number };
type ImportRecord = { people: Person[]; purpose: Draft[]; data: Draft[] };
const questionLabels = {
  Purpose: [...PURPOSE_SECTIONS.flatMap((section) => section.questions), ...PURPOSE_OPEN_QUESTIONS],
  Data: DATA_QUESTIONS.map((question) => question.question),
};
const date = (value: string) => new Date(value).toLocaleDateString("en-GB", { timeZone: "Europe/London" });

export default async function FounderMigrations() {
  await requireFounderPage("/founder/migrations");
  const [workspaces, snapshots] = await Promise.all([
    query<{ name: string; body: string; created_at: string; other_members: number; invites: number; staged: boolean }>(`
      SELECT o.name,n.body,n.created_at::text,n.source='legacy-sie-private-migration' staged,
        (SELECT count(*)::int FROM mid_excellence.organisation_members m
         WHERE m.organisation_id=o.id AND NOT EXISTS (SELECT 1 FROM mid_excellence.mid_account_links l
          WHERE l.user_id=m.user_id AND l.mid_subject='mid:founder_marcus_warry')) other_members,
        (SELECT count(*)::int FROM mid_excellence.organisation_invitations i
          WHERE i.organisation_id=o.id AND i.status='pending') invites
      FROM mid_excellence.organisations o JOIN mid_excellence.restricted_notes n ON n.organisation_id=o.id
      WHERE o.slug='brainstrust' AND n.source IN ('legacy-sie-private-migration','legacy-sie-activated-migration') AND o.deleted_at IS NULL LIMIT 1`),
    query<{ id: string; name: string; submitted_at: string; overall_score: number; ratings: number }>(`
      SELECT a.id,cp.full_name name,a.submitted_at::text,a.overall_score,
        (SELECT count(*)::int FROM mid_excellence.responses r WHERE r.assessment_id=a.id) ratings
      FROM mid_excellence.assessments a JOIN mid_excellence.organisations o ON a.organisation_id=o.id
      JOIN mid_excellence.contact_profiles cp ON cp.id=a.contact_profile_id
      WHERE o.slug='brainstrust' AND o.deleted_at IS NULL AND a.status='completed'
        AND a.source='legacy-sie' AND a.archived_at IS NULL ORDER BY a.submitted_at,cp.full_name`),
  ]);
  const row = workspaces[0];
  const staged = row ? JSON.parse(row.body) as ImportRecord : null;
  return <main className="page-wrap" style={{ maxWidth: 1000, margin: "2rem auto", padding: "0 1rem" }}>
    <Link href="/founder">← Founder Dashboard</Link>
    <p className="eyebrow">Founder only</p>
    <h1>Account migrations</h1>
    {!staged || !row ? <p>No private migration is staged.</p> : <>
      <section className="panel">
        <p className="eyebrow">{row.staged ? "Private preview · not activated" : "Owner access activated"}</p>
        <h2>{row.name}</h2>
        <p>{snapshots.length} completed Maturity Assessments · {snapshots.reduce((sum, item) => sum + item.ratings, 0)} ratings · {staged.people.length} team contacts</p>
        <p>Staged {date(row.created_at)} from Social Impact Excellence. {row.other_members} other accounts have access; {row.invites} invitations pending.</p>
        <Link href="/excellence/staff/brainstrust">Open the full assessment preview →</Link>
      </section>
      <section className="panel">
        <h2>People and proposed access</h2>
        <p>{row.staged ? "Will Jones is the proposed owner. Everyone else is listed for review only." : "Will Jones is the owner. This roster is the original migration record, not a live access list."} The owner can invite a contributor or a read-only viewer from the main account.</p>
        <ul>{[...staged.people].sort((a,b) => Number(b.role === "owner") - Number(a.role === "owner") || a.name.localeCompare(b.name)).map((person) => {
          const assessment = snapshots.find((item) => item.name.trim().toLowerCase() === person.name.trim().toLowerCase());
          return <li key={person.name}><strong>{person.name}</strong>{person.job ? ` · ${person.job}` : ""} · {person.role === "owner" ? row.staged ? "Proposed owner" : "Owner" : "Team contact"}<br />
            {assessment ? `Maturity Assessment complete · ${date(assessment.submitted_at)} · ${assessment.ratings}/25${typeof assessment.overall_score === "number" ? ` · ${assessment.overall_score.toFixed(2)}/5` : ""}` : "No completed Maturity Assessment in the source"}</li>;
        })}</ul>
      </section>
      <section className="panel">
        <h2>In-progress work</h2>
        <p>These are saved as private migration previews. They are not Pinky interviews or finished assessments.</p>
        {(["Purpose","Data"] as const).flatMap((pillar) => staged[pillar === "Purpose" ? "purpose" : "data"].map((draft) => {
          const items = draft.ratings.filter((entry) => entry[1] !== null);
          const person = staged.people.find((p) => p.id && p.id === (draft.contact_profile_id ?? draft.participant_contact_profile_id));
          return <details key={draft.id}><summary>{pillar} · {person?.name ?? "Respondent not recorded"} · {items.length}/25 rated</summary>
            {items.length ? <ul>{items.map(([number, score]) => <li key={number}>{questionLabels[pillar][number - 1] || `Question ${number}`} · {score}/5</li>)}</ul> : <p>No ratings entered.</p>}
          </details>;
        }))}
      </section>
      {row.staged && <OwnerHandover />}
    </>}
  </main>;
}
