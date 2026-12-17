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
          Social Impact Excellence<span>.</span>
        </h2>
        <p>
          Explore how you manage impact. For feedback on what a report
          communicates, <a href="#saved-reports">open My Reports</a>.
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
  useEffect(() => {
    if (["#diagnostic", "#saved-reports"].includes(location.hash))
      document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }, []);
  const lite = d.lite;
  function contact() {
    api("/api/lite", {
      method: "POST",
      keepalive: true,
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        action: "support",
        user: d.member,
        org: d.org,
        pillar: "purpose",
        revision: 0,
      }),
    }).catch(() => {});
  }
  return (
    <>
      <div className="lite-heading">
        <div>
          <small>01 / Snapshot</small>
          <h3>Impact Maturity Assessment</h3>
          <p>
            25 quick ratings across five pillars. A starting point based on
            perception.
          </p>
        </div>
        <div>
          {!d.individual && d.expected > 0 && (
            <p>
              {d.received} of {d.expected} team responses received
            </p>
          )}
          <a
            className="lite-cta"
            href={
              !d.open
                ? "/excellence/reports"
                : d.personal
                  ? "/excellence/reports/" + d.personal
                  : "/excellence/snapshot"
            }
          >
            {!d.open
              ? "Assessment history"
              : d.personal
                ? "View Snapshot"
                : started
                  ? "Resume · " + d.answered + " of " + QUESTIONS.length
                  : "Start Snapshot"}{" "}
            →
          </a>
        </div>
      </div>
      {d.score !== null && (
        <div className="progress-baseline">
          <div>
            <small>
              {d.individual
                ? "Your Snapshot"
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
      <section id="diagnostic">
        <div className="lite-heading">
          <div>
            <small>02 / Go deeper · Free questionnaires</small>
            <h3>Diagnostic Lite</h3>
          </div>
          <a href="/social-impact-excellence#journey">
            Explore all six stages →
          </a>
        </div>
        <p>
          Start with Purpose or choose any pillar. Give 20 ratings and five
          written reflections to uncover how your organisation works in
          practice. The bars track completion only.
        </p>
        {!lite?.available ? (
          <p>
            Questionnaires are temporarily unavailable. Try reloading this page.
          </p>
        ) : (
          <>
            <div className="lite-list">
              {PILLARS.map((p) => {
                const n =
                  lite.work.find((x) => x.pillar === p.key)?.answered || 0;
                const history = lite.history.filter((x) => x.pillar === p.key);
                const open = history.find((x) => !x.completed_at);
                const path = "/excellence/lite/" + p.key;
                return (
                  <article key={p.key}>
                    <div>
                      <PillarIcon pillar={p.key} />
                      <div>
                        <b>{p.label}</b>
                        <small>{p.strapline}</small>
                      </div>
                    </div>
                    <div>
                      <progress
                        max={25}
                        value={n}
                        aria-label={p.label + " answers"}
                      />
                      <small>{n} / 25</small>
                    </div>
                    <a href={path}>
                      {n === 25 ? "Result & answers" : n ? "Continue" : "Start"}{" "}
                      →
                    </a>
                    <div className="lite-history">
                      {open ? (
                        <a href={path + "?id=" + open.id}>Resume interview →</a>
                      ) : n === 25 && (lite.free || lite.paid) ? (
                        <a href={path + "?view=talk"}>
                          {!lite.configured
                            ? "Interview status"
                            : "Interview with Pinky"}{" "}
                          →
                        </a>
                      ) : n < 25 ? (
                        <small>Interview after {25 - n} more</small>
                      ) : history.length ? null : (
                        <small>Questionnaire complete</small>
                      )}
                      {history
                        .filter((x) => x.completed_at)
                        .map((x) => (
                          <a key={x.id} href={path + "?id=" + x.id}>
                            Notes ·{" "}
                            {new Date(x.started_at).toLocaleDateString("en-GB")}{" "}
                            →
                          </a>
                        ))}
                    </div>
                  </article>
                );
              })}
            </div>
            <div className="lite-support">
              <div>
                <strong>
                  {lite.free
                    ? "One free interview for this account"
                    : lite.paid
                      ? "Further interviews included"
                      : "Free interview allocated"}
                </strong>
                <p>
                  {lite.free
                    ? "Finish one pillar and choose where to use it. "
                    : ""}
                  Pinky asks about your answers and organises your words into
                  editable notes. Your self-ratings stay separate.{" "}
                  {!lite.paid && (
                    <a href="/pricing">
                      Ask about further interviews with ongoing support →
                    </a>
                  )}
                </p>
              </div>
              <div>
                <strong>Want a second perspective?</strong>
                <p>
                  Marcus can review your answers with you. Sharing them in
                  advance can reduce consultancy time and cost.
                </p>
                <ReviewRequest />
              </div>
            </div>
          </>
        )}
      </section>
      {d.diagnostics.length > 0 && (
        <div className="lite-pilot">
          <b>Your existing facilitated assessments</b>
          {d.diagnostics.map((x) => (
            <a key={x.label} href={x.href}>
              {x.label} · {x.progress}% →
            </a>
          ))}
        </div>
      )}
      <div className="lite-later">
        <strong>Work with our team at any stage</strong>
        <p>You can start a conversation today. No assessment is required.</p>
        {[
          "Diagnostic Deep Dive",
          "Blueprint",
          "Roadmap",
          "Continuous Improvement",
        ].map((stage, i) => (
          <details key={stage}>
            <summary>
              0{i + 3}　{stage}
            </summary>
            <p>
              {
                [
                  "Marcus and the team explore different perspectives, culture, constraints and evidence. We challenge assumptions with the people doing the work.",
                  "Agree what to improve and why, with recommendations tailored to your resources and ambitions.",
                  "Set priorities, owners, dependencies, budgets, dates and measures of success.",
                  "Review what changed with the people affected. Use the evidence to adjust delivery, systems and decisions. Ongoing support is human-led.",
                ][i]
              }{" "}
              <a
                onClick={contact}
                href={
                  "mailto:marcus@mysocialimpact.org?subject=" +
                  encodeURIComponent(stage)
                }
              >
                Talk to Marcus →
              </a>
            </p>
          </details>
        ))}
      </div>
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

function ReviewRequest() {
  const [busy, wait] = useState(false),
    [sent, done] = useState(false),
    [error, fail] = useState("");
  if (sent)
    return (
      <p role="status">
        Your request is in our enquiry inbox. We’ll reply to your account email.
      </p>
    );
  return (
    <details className="review-request">
      <summary>Request a light-touch review</summary>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const message = new FormData(e.currentTarget).get("message");
          wait(true);
          fail("");
          try {
            await api("/api/enquiries", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({
                service: "general",
                message:
                  "[Diagnostic Lite] Light-touch review request. " + message,
                reviewId: null,
                shareReview: false,
                contactConsent: true,
              }),
            });
            done(true);
          } catch (e) {
            fail((e as Error).message);
          } finally {
            wait(false);
          }
        }}
      >
        <label>
          What would you like to discuss?
          <textarea name="message" required rows={3} maxLength={2000} />
        </label>
        <label>
          <input type="checkbox" required /> Please respond using my account
          email. No answers or notes are attached.
        </label>
        <button disabled={busy}>Send request →</button>
        {error && <p role="alert">{error}</p>}
      </form>
    </details>
  );
}
