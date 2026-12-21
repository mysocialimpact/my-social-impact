"use client";
import { CustomerError } from "@/components/customer-error";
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

  return (
    <section className="progress-path" id="my-excellence">
      <div className="progress-wrap">
        <h2>
          Social Impact Excellence<span>.</span>
        </h2>
        <p>
          Our flagship methodology, developed by My Social Impact, helps you
          embed social impact as a management discipline. Define, make, measure
          and communicate impact with a clear route from your first assessment
          to continuous improvement.
        </p>
        {!state ? (
          <p role="status">Loading your pathway…</p>
        ) : state === "error" ? (
          <p>
            <CustomerError message="We couldn’t load your pathway." />
            <button onClick={() => refresh(retry + 1)}>Try again</button>
          </p>
        ) : state.kind === "disabled" ? (
          <CustomerError message="Your assessment workspace is currently unavailable."/>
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
            {state.kind === "account" && <Pathway d={state} key={state.org} />}
          </>
        )}
      </div>
    </section>
  );
}

function Pathway({ d }: { d: Extract<Progress, { kind: "account" }> }) {
  const started = d.answered !== null;
  useEffect(() => {
    if (
      [
        "#diagnostic",
        "#saved-reports",
        "#ai-journey",
        "#my-excellence",
      ].includes(location.hash)
    )
      document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }, []);
  const lite = d.lite;
  const pillarsComplete =
    lite?.work.filter((pillar) => pillar.answered === 25).length ?? 0;
  const liteStarted = Boolean(lite?.work.some((pillar) => pillar.answered > 0));
  const interviewComplete = Boolean(
    lite?.history.some((interview) => interview.completed_at),
  );
  const liteComplete = pillarsComplete === PILLARS.length && interviewComplete;
  const snapshotComplete = Boolean(d.personal);
  const currentStage = liteComplete
    ? 2
    : snapshotComplete || liteStarted
      ? 1
      : 0;
  const [selectedStage, selectStage] = useState<number>();
  const stageIndex = selectedStage ?? currentStage;
  const snapshotPath = d.personal
    ? "/excellence/reports/" + d.personal
    : d.open
      ? "/excellence/snapshot"
      : "/excellence/reports";
  const snapshotAction = d.personal
    ? "View your Snapshot"
    : !d.open
      ? "View assessment history"
      : started
        ? "Resume assessment"
        : "Start assessment";
  const resume = lite?.history.find((interview) => !interview.completed_at);
  const ready = PILLARS.find((pillar) =>
    lite?.work.some(
      (work) => work.pillar === pillar.key && work.answered === 25,
    ),
  );
  const working = PILLARS.find((pillar) =>
    lite?.work.some(
      (work) =>
        work.pillar === pillar.key && work.answered > 0 && work.answered < 25,
    ),
  );
  const interviewPath = resume
    ? "/excellence/lite/" + resume.pillar + "?id=" + resume.id
    : ready && lite?.configured && (lite.free || lite.paid)
      ? "/excellence/lite/" + ready.key + "?view=talk"
      : null;
  const litePath = !lite?.available
    ? "#diagnostic"
    : (interviewPath ??
      (working
        ? "/excellence/lite/" + working.key
        : liteStarted
          ? "#diagnostic"
          : "/excellence/lite/purpose"));
  const stages = [
    {
      title: "Social Impact Maturity Assessment",
      status: snapshotComplete
        ? "Complete"
        : started
          ? (d.answered ?? 0) + " of 25 answered"
          : d.open
            ? "Ready to start"
            : "Assessment history",
      text: "Take a Snapshot of how your organisation sees its current practice across the five pillars. Use it as a starting point for deeper reflection.",
      href: snapshotPath,
      action: snapshotAction,
      done: snapshotComplete,
    },
    {
      title: "Diagnostic Lite",
      status: liteComplete
        ? "Complete"
        : liteStarted
          ? pillarsComplete + " of 5 pillars complete"
          : "Free questionnaires",
      text:
        (snapshotComplete ? "Your Snapshot is complete. " : "") +
        "Explore how your organisation works in practice. Start with Purpose or choose another pillar, then talk through your answers with Pinky.",
      href: litePath,
      action: resume
        ? "Resume interview"
        : interviewPath
          ? "Interview with Pinky"
          : working
            ? "Resume " + working.label
            : liteStarted || !lite?.available
              ? "Choose a pillar"
              : "Start with Purpose",
      done: liteComplete,
    },
    ...[
      [
        "Diagnostic Deep Dive",
        "Work with our team to explore evidence, different perspectives and what sits behind your organisation’s current practice.",
      ],
      [
        "Blueprint",
        "Work with us to agree what to improve and why, with recommendations tailored to your organisation.",
      ],
      [
        "Roadmap",
        "Turn your Blueprint into practical steps with owners, priorities, resources and milestones.",
      ],
      [
        "Continuous Improvement",
        "Review what changed, learn with the people affected and adapt your approach with ongoing support.",
      ],
    ].map(([title, text]) => ({
      title,
      text,
      status: "Human-led",
      href:
        "mailto:marcus@mysocialimpact.org?subject=" + encodeURIComponent(title),
      action: "Discuss with Marcus",
      done: false,
    })),
  ];
  const stage = stages[stageIndex];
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
      <ol
        className="excellence-route"
        aria-label="Stages of Social Impact Excellence"
      >
        {stages.map((item, index) => (
          <li
            key={item.title}
            data-done={item.done}
            data-current={index === currentStage}
          >
            <button
              type="button"
              aria-controls="progress-stage"
              aria-pressed={index === stageIndex}
              onClick={() => selectStage(index)}
            >
              <span className="route-marker" aria-hidden="true">
                {item.done ? "✓" : index + 1}
              </span>
              <strong>{item.title}</strong>
              <small>
                {index === currentStage && index < 2 ? "Current · " : ""}
                {item.status}
              </small>
            </button>
          </li>
        ))}
      </ol>
      <div className="progress-stage" id="progress-stage">
        <div>
          <small>
            {stage.done
              ? "Completed"
              : stageIndex > 1
                ? "Work with our team"
                : stageIndex === currentStage
                  ? "Your next step"
                  : stage.status}
          </small>
          <h3 aria-live="polite">{stage.title}</h3>
          <p>{stage.text}</p>
          {stageIndex === 0 && !d.individual && d.expected > 0 && (
            <p>
              {d.received} of {d.expected} team responses received.
            </p>
          )}
        </div>
        <a
          className="progress-button"
          href={stage.href}
          onClick={stageIndex > 1 ? contact : undefined}
        >
          {stage.action} →
        </a>
      </div>
      {d.score !== null && (
        <div
          className="progress-baseline"
          aria-label="Organisational Snapshot scores out of five"
        >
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
          Start with Purpose or choose any pillar. Each questionnaire includes
          20 ratings and five written reflections. Complete a pillar to unlock
          your account’s free interview with Pinky.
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
                const completed = history.filter(
                  (interview) => interview.completed_at,
                );
                const open = history.find((x) => !x.completed_at);
                const path = "/excellence/lite/" + p.key;
                return (
                  <article key={p.key}>
                    <div>
                      <PillarIcon pillar={p.key} />
                      <div>
                        <b>{p.label}</b>
                        <small>
                          {p.key === "purpose" && n === 0
                            ? "Suggested starting point"
                            : p.strapline}
                        </small>
                      </div>
                    </div>
                    <div>
                      <progress
                        max={25}
                        value={n}
                        aria-label={p.label + " answers"}
                      />
                      <small>{n} of 25</small>
                    </div>
                    <a
                      href={path}
                      className="pillar-action"
                      aria-label={
                        (n === 25
                          ? "View result for "
                          : n
                            ? "Continue "
                            : "Start ") + p.label
                      }
                    >
                      {n === 25 ? "View result" : n ? "Continue" : "Start"} →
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
                      {completed.length > 0 && (
                        <small>
                          {completed.length === 1
                            ? "Interview complete"
                            : completed.length + " interviews complete"}
                        </small>
                      )}
                      {completed.map((x) => (
                        <a key={x.id} href={path + "?id=" + x.id}>
                          Notes ·{" "}
                          {new Date(x.started_at).toLocaleDateString("en-GB")} →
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
      <div className="progress-human" id="professional-support">
        <div>
          <h3>Work with us at any stage.</h3>
          <p>
            Start with a conversation, ask Marcus to review your Diagnostic Lite
            findings, or commission a Deep Dive. We can develop your Blueprint
            and Roadmap with you and help put them into practice.
          </p>
        </div>
        <a
          className="progress-button secondary"
          onClick={contact}
          href="mailto:marcus@mysocialimpact.org"
        >
          Talk to Marcus →
        </a>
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
        {error && <CustomerError message={error} />}
      </form>
    </details>
  );
}
