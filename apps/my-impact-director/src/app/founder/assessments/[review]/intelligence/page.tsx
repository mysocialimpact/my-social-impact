import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireFounderPage } from "@/lib/founder-page";
import {
  assessmentLibraryPath,
  libraryHistory,
} from "@/lib/founder-assessment-library";
import {
  methodologyHref,
  methodologyVersion,
} from "@/lib/methodology-definitions";
import { frameworkNames } from "@/lib/rubric";
import "../../library.css";

export default async function IntelligenceRecord({
  params,
  searchParams,
}: {
  params: Promise<{ review: string }>;
  searchParams: Promise<{ run?: string; framework?: string }>;
}) {
  const { review } = await params;
  const path = assessmentLibraryPath + "/" + encodeURIComponent(review);
  const actor = await requireFounderPage(path + "/intelligence");
  if (!z.uuid().safeParse(review).success) notFound();
  const { run, framework } = await searchParams;
  const selected = (await libraryHistory(actor.id, review)).find(
    (row) => row.run === run && row.framework === framework,
  );
  if (!selected) notFound();
  const method = methodologyVersion(selected.framework, selected.methodology);
  return (
    <main className="founder-library">
      <header className="founder-library-hero">
        <div>
          <Link href={`${path}?run=${run}`}>
            ← Assessment record and Human QA
          </Link>
          <h1>Assessment intelligence</h1>
          <p>
            {selected.organisation || selected.title} ·{" "}
            {frameworkNames[selected.framework]}
          </p>
        </div>
        {method && (
          <Link href={methodologyHref(selected.framework, method)}>
            Operational methodology {method} →
          </Link>
        )}
      </header>
      <section>
        <h2>
          {selected.intelligence_id
            ? "Saved configuration"
            : "Recorded telemetry"}
        </h2>
        <dl className="founder-library-facts">
          <div>
            <dt>Configuration ID</dt>
            <dd style={{ overflowWrap: "anywhere" }}>
              {selected.intelligence_id || "Unverified"}
            </dd>
          </div>
          <div>
            <dt>Prompt revision</dt>
            <dd>
              {selected.prompt_version ||
                "See the saved configuration when available"}
            </dd>
          </div>
          <div>
            <dt>Recorded models</dt>
            <dd>{selected.models.join(" · ") || "Unverified"}</dd>
          </div>
          <div>
            <dt>Recorded reasoning</dt>
            <dd>{selected.reasoning?.join(" · ") || "Unverified"}</dd>
          </div>
        </dl>
        {selected.intelligence_config ? (
          <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
            {JSON.stringify(selected.intelligence_config, null, 2)}
          </pre>
        ) : (
          <p>
            This historical run has no complete saved intelligence
            configuration. The telemetry records observed activity and may
            include interrupted or superseded processing attempts.
          </p>
        )}
        {selected.intelligence_id && (
          <Link
            href={`/founder/assessments?methodology=${framework}&intelligence=${selected.intelligence_id}`}
          >
            Compare assessments with this configuration →
          </Link>
        )}
      </section>
    </main>
  );
}
