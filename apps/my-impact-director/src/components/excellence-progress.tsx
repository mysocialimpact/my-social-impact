"use client";
import Link from "next/link";
import { useState, useEffect } from "react";
import type { Progress } from "@/app/api/progress/route";
import { PILLARS, QUESTIONS } from "@/sie/lib/questions";
import { PillarIcon } from "@/sie/components/PillarIcon";
import { AccountContextSwitcher } from "@/sie/components/AccountContextSwitcher";
import { api } from "./session";

export function ExcellenceProgress() {
  const [state, set] = useState<Progress | "error">();
  const [retry, refresh] = useState(0);
  useEffect(() => {
    let c: AbortController;
    function load() {
      c?.abort();
      const request = (c = new AbortController());
      api("/api/progress", { signal: c.signal })
        .then((value) => {
          if (!request.signal.aborted) set(value);
        })
        .catch(() => {
          if (!request.signal.aborted) set("error");
        });
    }
    load();
    window.addEventListener("focus", load);
    return () => {
      c.abort();
      window.removeEventListener("focus", load);
    };
  }, [retry]);
  if (state && state !== "error" && state.kind === "disabled") return null;
  return (
    <section className="progress-path" id="my-excellence">
      <div className="progress-wrap">
        <h2>
          My Impact Maturity<span>.</span>
        </h2>
        <p>
          Track your organisation’s progress through Social Impact Excellence.
        </p>
        {!state ? (
          <p role="status">Loading your pathway…</p>
        ) : state === "error" ? (
          <p role="alert">
            We couldn’t load your pathway.{" "}
            <button onClick={() => refresh(retry + 1)}>Try again</button>
          </p>
        ) : state.kind === "login" ? (
          <Link href="/excellence/snapshot">
            Access your Impact Maturity Assessment →
          </Link>
        ) : (
          <>
            <div className="progress-context">
              <strong>
                {state.kind === "account"
                  ? state.name
                  : "Choose an organisation"}
              </strong>
              <AccountContextSwitcher
                contexts={state.contexts}
                currentId={state.kind === "account" ? state.org : "founder"}
                stayOnProgress
              />
            </div>
            {state.kind === "account" && <Pathway d={state} />}
          </>
        )}
      </div>
    </section>
  );
}

function Pathway({ d }: { d: Extract<Progress, { kind: "account" }> }) {
  const started = d.answered !== null;
  return (
    <>
      <div className="progress-stages">
        <article>
          <b>01</b>
          <h3>Impact Maturity Assessment</h3>
          <p>See where you stand today across the five pillars.</p>
          <strong>
            {!d.open
              ? "No assessment round is open"
              : d.personal
                ? "Your assessment complete"
                : started
                  ? "In progress · " +
                    d.answered +
                    " of " +
                    QUESTIONS.length +
                    " answered"
                  : "Your assessment not started"}
          </strong>
          {!d.individual && d.expected > 0 && (
            <p>
              {d.received} of {d.expected} team responses received
            </p>
          )}
          {!d.open ? (
            <Link href="/excellence/reports">View assessment history →</Link>
          ) : (
            <Link
              href={
                d.personal
                  ? "/excellence/reports/" + d.personal
                  : "/excellence/snapshot"
              }
            >
              {d.personal
                ? "View results"
                : started
                  ? "Continue assessment"
                  : "Start assessment"}{" "}
              →
            </Link>
          )}
        </article>
        <article className={d.diagnostics.length ? "" : "inactive"}>
          <b>02</b>
          <h3>Impact Diagnostic</h3>
          <p>
            Use evidence to identify strengths, gaps and priorities for
            improvement.
          </p>
          {d.diagnostics.length ? (
            d.diagnostics.map((x) => (
              <Link key={x.label} href={x.href}>
                {x.status === "complete"
                  ? "Review"
                  : x.status === "not_started"
                    ? "Start"
                    : "Continue"}{" "}
                {x.label} · {x.progress}% →
                <progress value={x.progress} max="100" />
              </Link>
            ))
          ) : d.personal ? (
            <Link href="/about#contact">Discuss activating a diagnostic →</Link>
          ) : (
            <strong>Complete your assessment to explore active pillars.</strong>
          )}
        </article>
        <article className="inactive">
          <b>03</b>
          <h3>Impact Blueprint</h3>
          <p>
            Turn your diagnostic findings into a tailored plan for improvement.
          </p>
          <strong>
            Work with a consultant after your diagnostic to agree priorities and
            shape your roadmap.
          </strong>
        </article>
      </div>
      {d.score !== null && (
        <div className="progress-baseline">
          <div>
            <small>
              {d.individual
                ? "Your maturity"
                : (d.received < d.expected
                    ? "Provisional team average"
                    : "Team average") +
                  " · " +
                  d.count +
                  " assessed"}
            </small>
            <div>
              <strong>{d.score.toFixed(1)}</strong> / 5
            </div>
            {d.maturity}
          </div>
          {PILLARS.map((p) => {
            const value = d.pillarScores.find((x) => x.pillar === p.key)?.score;
            return value === undefined ? null : (
              <div key={p.key}>
                <PillarIcon pillar={p.key} />
                <small>{p.label}</small>
                <b>{value.toFixed(1)}</b>
                <progress aria-label={p.label} value={value} max="5" />
              </div>
            );
          })}
        </div>
      )}
      <Link href="/excellence/account">
        Manage your organisation and team →
      </Link>
      {d.open && d.dataOpen && (
        <Link href="/excellence/dashboard">
          Open your Excellence dashboard →
        </Link>
      )}
    </>
  );
}
