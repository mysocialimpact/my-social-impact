import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import {
  assessmentLibraryPath,
  libraryHistory,
} from "@/lib/founder-assessment-library";
import { requireFounderPage } from "@/lib/founder-page";
import { AssessmentLibraryDetail } from "@/components/assessment-library-detail";
import "../library.css";

export const metadata = {
  title: "Saved assessment · Founder Assessment Library",
};
export default async function AssessmentHistory({
  params,
  searchParams,
}: {
  params: Promise<{ review: string }>;
  searchParams: Promise<{ run?: string; compare?: string }>;
}) {
  const { review } = await params;
  const { run, compare } = await searchParams;
  const actor = await requireFounderPage(
    assessmentLibraryPath + "/" + encodeURIComponent(review),
  );
  if (!z.uuid().safeParse(review).success) notFound();
  const history = await libraryHistory(actor.id, review);
  const selected = history.find((r) => r.review === review);
  if (!selected) notFound();
  return (
    <main className="founder-library">
      <header className="founder-library-hero">
        <div>
          <Link href={assessmentLibraryPath}>← Assessment Library</Link>
          <h1>{selected.organisation || selected.title}</h1>
          {selected.organisation && <p>{selected.title}</p>}
        </div>
        <Link href="/founder/assessment-lab">Intelligence Experiments →</Link>
      </header>
      <AssessmentLibraryDetail
        history={history}
        initialReview={review}
        initialRun={run}
        initialCompare={compare}
      />
    </main>
  );
}
