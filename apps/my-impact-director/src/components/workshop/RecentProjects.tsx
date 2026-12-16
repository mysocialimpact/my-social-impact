"use client";
import { useState, useEffect } from "react";
import { useReadiness } from "./readiness-state";
import { score } from "./readiness";
import Image from "next/image";
import Link from "next/link";
import { bespokeSolutionsPath } from "@/lib/service-journeys";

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
  const { data, failed } = useReadiness(scope);
  const latest = data?.results[0];
  return (
    <section className="progress-wrap progress-services" id="ai-journey">
      <Image
        src="/brand/the-ideas-shed.png"
        width={98}
        height={82}
        alt="The Ideas Shed"
      />
      <h2>Your AI journey.</h2>
      <p>AI readiness, briefs and bookings on this browser.</p>
      <ul>
        <li>
          <strong>AI Readiness Assessment</strong>
          {failed
            ? "Storage unavailable"
            : !data
              ? "Checking…"
              : data.draft
                ? "In progress · " +
                  data.draft.ratings.filter(Boolean).length +
                  "/21"
                : latest
                  ? "Completed"
                  : "Not started"}
          {latest && (
            <p>Latest AI readiness score · {score(latest.ratings).overall}%</p>
          )}
          <Link href="/bespoke-solutions/ai-ready">
            {data?.draft
              ? "Resume assessment"
              : latest
                ? "Review results or repeat"
                : "Start free assessment"}{" "}
            →
          </Link>
        </li>
        <li>
          <strong>My project briefs</strong>Continue with Pinky or revisit a
          brief for up to 24 hours.
          <Link href={bespokeSolutionsPath + "#conversation"}>
            Open Pinky →
          </Link>
        </li>
        <li>
          <strong>My builds</strong>
          {recent.map(({ id }) => (
            <Link
              key={id}
              href={
                bespokeSolutionsPath + "?project_session=" + id + "#kickoff"
              }
            >
              View booking {id.slice(0, 8)} →
            </Link>
          ))}
          <Link href={bespokeSolutionsPath + "#kickoff"}>
            Plan a £50 kickoff →
          </Link>
        </li>
      </ul>
    </section>
  );
}
