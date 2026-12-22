"use client";
import { CustomerError } from "@/components/customer-error";
import { useState, useEffect } from "react";
import { useReadiness } from "./readiness-state";
import { ProjectHistory } from "./ProjectHistory";
import { recommendation } from "./progress";
import { UK_PROJECT_TERMS as offer } from "./project-rules";
import { score } from "./readiness";
import Image from "next/image";
import Link from "next/link";
import {
  aiConsultancyPath,
  aiReadinessAssessmentPath,
  bespokeSolutionsPath,
} from "@/lib/service-journeys";

type Reference = { id: string; expires: number };
export function RecentProjects({
  scope,
  organisation = "",
}: {
  scope: string;
  organisation?: string;
}) {
  const [org, selectOrg] = useState("");
  const [interest, selectInterest] = useState("");
  const [label, target] = recommendation(org || organisation, interest);
  const [conversation, resume] = useState("");
  useEffect(() => {
    const abort = new AbortController();
    fetch("/api/we-build/pinky/conversation?resume=1", {
      cache: "no-store",
      headers: { "x-workshop-account": scope },
      signal: AbortSignal.any([abort.signal, AbortSignal.timeout(10000)]),
    })
      .then(async (r) => {
        if (!r.ok) throw Error();
        const data = await r.json();
        if (!abort.signal.aborted)
          resume(
            data?.assessment
              ? "View my brief"
              : data?.exchanges?.length
                ? "Continue my brief"
                : "Start a new project",
          );
      })
      .catch(() => {
        if (!abort.signal.aborted) resume("retry");
      });
    return () => abort.abort();
  }, [scope]);
  const [recent, setRecent] = useState<Reference[]>([]);
  useEffect(() => {
    try {
      const key = "mid-shed-visits-" + scope;
      const visits = JSON.parse(
        localStorage.getItem(key) || "[]",
      ) as Reference[];
      const list = visits
        .filter(
          (item) =>
            item.expires > Date.now() && /^[0-9a-f-]{36}$/.test(item.id),
        )
        .slice(0, 8);
      if (list.length !== visits.length)
        localStorage.setItem(key, JSON.stringify(list));
      setRecent(list);
    } catch {
      /* Browser history is optional. */
    }
  }, [scope]);
  const { data, error } = useReadiness(scope);
  const answered = data?.draft?.ratings.filter(Boolean).length ?? 0;
  const latest = data?.results[0];
  const previous = data?.results[1];
  const change =
    latest && previous
      ? score(latest.ratings).overall - score(previous.ratings).overall
      : undefined;
  return (
    <section className="progress-ai" id="ai-journey">
      <div className="progress-wrap">
        <header className="ai-feature">
          <div>
            <p className="progress-kicker">With The Ideas Shed</p>
            <h2>
              What could we build for you<span>?</span>
            </h2>
            <p>
              {offer.deposit} to start, included in {offer.standard} standard or{" "}
              {offer.discounted} for eligible projects. Pay the balance only
              when you’re happy.
            </p>
          </div>
          <Image
            src="/pinky/tea.png"
            width={800}
            height={1000}
            sizes="(max-width: 600px) 50vw, 300px"
            alt="Pinky from The Ideas Shed"
          />
        </header>
        <ol className="ai-steps">
          <li>
            <h3>AI Readiness Assessment</h3>
            <p>Understand where your organisation stands today.</p>
            <p className="ai-status">
              {error ? (
                <CustomerError message="AI readiness is temporarily unavailable." />
              ) : !data ? (
                "Checking…"
              ) : data.draft ? (
                "In progress · " + answered + "/21"
              ) : latest ? (
                "Completed"
              ) : (
                "Not started"
              )}
            </p>
            {data?.draft && (
              <progress
                value={answered}
                max={21}
                aria-label="AI Readiness questions answered"
              />
            )}
            {latest && data && (
              <>
                <p>
                  Latest AI readiness score · {score(latest.ratings).overall}%
                </p>
                {change !== undefined && (
                  <p>
                    {change === 0
                      ? "Same score as your previous assessment"
                      : `${Math.abs(change)} percentage points ${change > 0 ? "higher" : "lower"} than your previous assessment`}
                  </p>
                )}
                <details>
                  <summary>Score history</summary>
                  <table>
                    <caption className="sr-only">
                      AI readiness results by date
                    </caption>
                    <thead>
                      <tr>
                        <th scope="col">Assessment</th>
                        <th scope="col">Score</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.results.map((result) => (
                        <tr key={result.date}>
                          <td>
                            <Link
                              href={
                                aiReadinessAssessmentPath +
                                "?result=" +
                                encodeURIComponent(result.date)
                              }
                            >
                              {new Date(result.date).toLocaleString("en-GB", {
                                dateStyle: "medium",
                                timeStyle: "short",
                              })}
                            </Link>
                          </td>
                          <td>{score(result.ratings).overall}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </details>
              </>
            )}
            <Link className="progress-button" href={aiReadinessAssessmentPath}>
              {data?.draft
                ? "Resume assessment"
                : latest
                  ? "Review results or repeat"
                  : "Start free assessment"}{" "}
              →
            </Link>
          </li>
          <li>
            <h3>Your project</h3>
            {conversation === "retry" && (
              <CustomerError
                unexpected
                message="We couldn’t check your draft. Open Pinky to try again."
              />
            )}
            <Link
              className="progress-button"
              href={bespokeSolutionsPath + "#conversation"}
            >
              {!conversation || conversation === "retry"
                ? "Open Pinky"
                : conversation}{" "}
              →
            </Link>
            {conversation.includes("brief") && (
              <Link href={bespokeSolutionsPath + "?from=new#conversation"}>
                Start a new project →
              </Link>
            )}
            <p>Chat drafts last up to 24 hours in this browser.</p>
            <ProjectHistory scope={scope} legacy={recent.map((r) => r.id)} />
            <Link href={bespokeSolutionsPath + "#kickoff"}>
              Book a £50 kickoff →
            </Link>
          </li>
          <li>
            <h3>Ideas for you</h3>
            <label>
              Organisation
              <select value={org} onChange={(e) => selectOrg(e.target.value)}>
                <option value="">My organisation</option>
                <option>Charity or NGO</option>
                <option>Social enterprise or B Corp</option>
                <option>Startup</option>
                <option>Creative entrepreneur</option>
              </select>
            </label>
            <label>
              Interested in
              <select
                value={interest}
                onChange={(e) => selectInterest(e.target.value)}
              >
                <option value="">Show me an example</option>
                <option value="relationships">Relationships</option>
                <option value="people">Wellbeing</option>
                <option value="audiences">Creative audiences</option>
                <option value="finance">Bookkeeping</option>
              </select>
            </label>
            <span aria-live="polite">
              <Link href={bespokeSolutionsPath + "#" + target}>
                Explore {label} →
              </Link>
            </span>
            <Link href={bespokeSolutionsPath + "#bigup"}>
              Join the BigUp beta →
            </Link>
            <Link href={aiConsultancyPath}>Explore AI consultancy →</Link>
          </li>
        </ol>
      </div>
    </section>
  );
}
