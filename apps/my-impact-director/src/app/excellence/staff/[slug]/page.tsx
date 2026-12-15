import Link from "next/link";
import { notFound } from "next/navigation";
import { requireFounderPage } from "@/lib/founder-page";
import { excellenceEnabled } from "@/sie/lib/auth";
import { getOrganisationBySlug } from "@/sie/lib/database";
import { PURPOSE_OPEN_QUESTIONS, PURPOSE_SECTIONS } from "@/sie/lib/purpose";
import { DATA_QUESTIONS } from "@/sie/lib/data";
import { PILLARS, QUESTIONS } from "@/sie/lib/questions";
import { ProgrammePillars } from "@/sie/components/ProgrammePillars";

const purposeQuestions = [...PURPOSE_SECTIONS.flatMap((section) => section.questions), ...PURPOSE_OPEN_QUESTIONS];

export const dynamic = "force-dynamic";

export default async function OrganisationPage({ params }: { params: Promise<{ slug: string }> }) {
  if (!excellenceEnabled()) notFound();
  const { slug } = await params;
  await requireFounderPage(`/excellence/staff/${slug}`);
  const record = await getOrganisationBySlug(slug);
  if (!record) notFound();
  const { organisation, purposeAssessments, dataAssessments } = record;
  return (
    <main className="page-wrap account-page">
      <header className="page-title">
        <div><p className="eyebrow">Excellence programme</p><h1>{organisation.name}</h1></div>
        <Link href="/excellence/staff">All organisations</Link>
      </header>
      <ProgrammePillars organisationId={organisation.id} hasMaturity={organisation.assessmentCount > 0}
        pillars={PILLARS.map(({ key, label }) => ({ key, label, active: organisation.activePillars.includes(key) }))} />
      <section className="panel">
        <h2>Maturity responses</h2>
        {record.assessments.map((assessment) => <details key={assessment.id}>
          <summary>{assessment.respondent_name} · {assessment.maturity}</summary>
          <ol>{assessment.responses.map((r) => <li key={r.questionId}>{QUESTIONS.find(q => q.id === r.questionId)?.statement} · {r.score}</li>)}</ol>
        </details>)}
      </section>
      <section className="panel">
        <h2>Purpose responses</h2>
        {purposeAssessments.map((assessment) => <details key={assessment.id}>
          <summary>{assessment.participant_name} · {assessment.status}</summary>
          <ol>{assessment.responses.map((r) => <li key={r.questionNumber}>{purposeQuestions[r.questionNumber - 1]} · {[r.score, r.comment, r.answer].filter(Boolean).join(" · ") || "No response"}</li>)}</ol>
          {assessment.status === "complete" && <ul>{assessment.evidence.map((file) => (
            <li key={file.id}><a href={`/excellence/api/staff/evidence/${file.id}`}>{file.fileName}</a></li>
          ))}</ul>}
        </details>)}
      </section>
      <section className="panel">
        <h2>Data responses</h2>
        {dataAssessments.map((assessment) => <details key={assessment.id}>
          <summary>{assessment.respondent_name} · {assessment.status}</summary>
          <ol>{assessment.responses.map((r) => <li key={r.questionNumber}>{DATA_QUESTIONS[r.questionNumber - 1]?.question} · {[r.score, r.comment, r.answer].filter(Boolean).join(" · ") || "No response"}</li>)}</ol>
        </details>)}
      </section>
    </main>
  );
}
