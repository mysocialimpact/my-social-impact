"use client";
import { CustomerError } from "@/components/customer-error";
import { useState, useEffect } from "react";
import { useReadiness } from "./readiness-state";
import { score } from "./readiness";
import Image from "next/image";
import Link from "next/link";
import {
  aiConsultancyPath,
  aiReadinessAssessmentPath,
  bespokeSolutionsPath,
} from "@/lib/service-journeys";

type Reference = { id: string; expires: number };
export function RecentProjects({ scope }: { scope: string }) {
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
              Your AI Journey<span>.</span>
            </h2>
            <p className="ai-lead">Make more impact with AI.</p>
            <p>
              Find where AI can help you define, make, measure and communicate
              impact. The Ideas Shed helps you explore opportunities and build
              tools that support your work.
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
              {error
                ? <CustomerError message="AI readiness is temporarily unavailable."/>
                : !data
                  ? "Checking…"
                  : data.draft
                    ? "In progress · " + answered + "/21"
                    : latest
                      ? "Completed"
                      : "Not started"}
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
            <h3>AI Strategy and Exploration</h3>
            <p>
              Explore ideas with Pinky and revisit recent briefs for up to 24
              hours.
            </p>
            <Link
              className="progress-button"
              href={bespokeSolutionsPath + "#conversation"}
            >
              Open Pinky →
            </Link>
            <Link href={aiConsultancyPath}>Explore AI consultancy →</Link>
          </li>
          <li>
            <h3>We Build</h3>
            <p>
              Turn an idea into a practical tool or system with The Ideas Shed.
            </p>
            {recent.map(({ id }) => (
              <Link
                key={id}
                href={
                  bespokeSolutionsPath + "?project_session=" + id + "#kickoff"
                }
              >
                Open project booking →
              </Link>
            ))}
            <Link
              className="progress-button"
              href={bespokeSolutionsPath + "#kickoff"}
            >
              Plan a £50 kickoff →
            </Link>
          </li>
        </ol>
      </div>
    </section>
  );
}
