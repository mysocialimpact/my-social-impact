"use client";
import { CustomerError } from "@/components/customer-error";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useSession } from "@/components/session";
import {
  readGuestReadinessResults,
  useReadiness,
} from "@/components/workshop/readiness-state";
import {
  mergeReadiness,
  type RecordBook,
} from "@/components/workshop/readiness-record";
import {
  QUESTIONS,
  OPEN_QUESTIONS,
  PILLARS,
  score,
  SCORE_EXPLANATION,
  validateCompletedAnswers,
} from "@/components/workshop/readiness";
import {
  aiConsultancyPath,
  aiReadyPath,
  aiReadinessAssessmentPath,
  ideasShedIntroPath,
} from "@/lib/service-journeys";
import s from "./ready.module.css";
export default function Page() {
  const { user, loading } = useSession();
  const scope = user && !user.anonymous ? user.id : "guest";
  return loading ? (
    <p>Opening assessment…</p>
  ) : (
    <Check key={scope} scope={scope} />
  );
}
const saveGuestPath = aiReadinessAssessmentPath + "?saveGuest=1";

function Check({ scope }: { scope: string }) {
  const [clearing, askClear] = useState(false);
  const [notes, setNotes] = useState<{ date: string; items: string[] }>();
  const { data, save, error, saving, retry } = useReadiness(scope);
  const [view, show] = useState<number | null>(null);
  const [guestResults, setGuestResults] = useState<RecordBook["results"]>();
  useEffect(() => {
    if (
      scope !== "guest" &&
      new URLSearchParams(location.search).get("saveGuest") === "1"
    ) {
      setGuestResults(readGuestReadinessResults());
    }
  }, [scope]);
  if (!data)
    return (
      <div className={s.page}>
        {error ? (
          <>
            <CustomerError message={error} />
            <button onClick={() => location.reload()}>Reload assessment</button>
          </>
        ) : (
          <p role="status">Opening your snapshot…</p>
        )}
      </div>
    );
  const { draft, results } = data;
  const resultsToAdd = guestResults?.filter(
    (guestResult) => !results.some((saved) => saved.date === guestResult.date),
  );
  const linked = results.findIndex(
    (item) => item.date === new URLSearchParams(location.search).get("result"),
  );
  const result = results[view ?? (linked >= 0 ? linked : draft ? -1 : 0)];
  const stats = result && score(result.ratings);
  const i = draft?.step ?? 0,
    q = QUESTIONS[i];
  function top() {
    requestAnimationFrame(() => document.getElementById("snapshot")?.focus());
  }
  function start() {
    save({
      results,
      draft: {
        step: 0,
        ratings: Array(21).fill(0),
        comments: Array(21).fill(""),
        reflections: Array(4).fill(""),
      },
    });
    show(-1);
    top();
  }
  return (
    <article className={s.page}>
      <div>
        <Link href={scope === "guest" ? aiReadyPath : "/reviews#ai-journey"}>
          {scope === "guest" ? "← AI Ready" : "← My Progress"}
        </Link>
        <p>The Ideas Shed × My Impact Director</p>
        <h1 id="snapshot" tabIndex={-1}>
          AI Readiness {stats ? "Snapshot" : "Assessment"}
        </h1>
        <p>
          {scope === "guest"
            ? "Guest progress is saved in this browser."
            : "Your account keeps your progress and results across devices."}{" "}
          Leave out sensitive information.{" "}
          {scope === "guest" && !draft && !stats && (
            <>
              <Link href="/login?next=%2Fbespoke-solutions%2Fai-ready">
                Sign in before starting
              </Link>{" "}
              to sync your assessment.
            </>
          )}
        </p>
        {scope !== "guest" && (
          <p role="status">
            {saving
              ? "Saving to your account…"
              : !error
                ? "Saved to your account"
                : ""}
          </p>
        )}
        {error && (
          <p>
            <CustomerError message={error} />{" "}
            {scope !== "guest" &&
              (error.includes("changed") ? (
                <button onClick={() => location.reload()}>
                  Load saved assessment
                </button>
              ) : (
                <button onClick={retry}>Retry save</button>
              ))}
          </p>
        )}
        {guestResults && (
          <section className={s.guestImport} aria-label="Save guest results">
            {resultsToAdd?.length ? (
              <>
                <p>
                  Add the guest results from this browser to your signed-in
                  account. The existing assessment history and any account draft
                  will be kept.
                </p>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    save(mergeReadiness(data, { results: resultsToAdd }));
                    show(draft ? -1 : 0);
                  }}
                >
                  Add guest results to my account
                </button>
              </>
            ) : guestResults.length && !saving && !error ? (
              <p role="status">These guest results are in your account.</p>
            ) : !guestResults.length ? (
              <p>
                Open this link in the browser where you completed the guest
                assessment to add its results.
              </p>
            ) : null}
          </section>
        )}
        {stats ? (
          <>
            <h2>
              {stats.overall}% ·{" "}
              {new Date(result.date).toLocaleDateString("en-GB")}
            </h2>
            <p>{stats.interpretation}</p>
            {scope === "guest" && (
              <p>
                <Link href={"/login?next=" + encodeURIComponent(saveGuestPath)}>
                  Sign in to save these results to your account →
                </Link>
              </p>
            )}
            {stats.pillars.map((p) => (
              <div key={p.name} className={s.line}>
                {p.name}
                <meter value={p.score} max={100} aria-label={p.name} />
                <b>{p.score}%</b>
              </div>
            ))}
            <h3>Strengths</h3>
            {stats.strengths.map((p) => p.name).join(" · ")}
            <h3>Where to start</h3>
            {stats.opportunities.map((p) => (
              <p key={p.name}>
                <b>{p.name}</b> · {p.next}
              </p>
            ))}
            <details>
              <summary>How scoring works</summary>
              {SCORE_EXPLANATION}
            </details>
            <p>
              <Link href={ideasShedIntroPath}>
                Discuss my results in a free 10-minute call →
              </Link>
              <br />
              <Link href="/bespoke-solutions#conversation">
                Build something for us →
              </Link>
              <br />
              <Link href={aiConsultancyPath}>
                Explore AI strategy and consultancy →
              </Link>
            </p>
            {notes?.date === result.date && notes.items.length > 0 && (
              <>
                <h3>Your notes</h3>
                <p>
                  Print now to keep a copy. These notes disappear when you leave
                  this page.
                </p>
                {notes.items.map((n, j) => (
                  <p key={j}>{n}</p>
                ))}
              </>
            )}
            {draft ? (
              <button
                onClick={() => {
                  show(-1);
                  top();
                }}
              >
                Resume assessment
              </button>
            ) : (
              <button onClick={start}>Repeat assessment</button>
            )}{" "}
            <button onClick={() => window.print()}>Print snapshot</button>
          </>
        ) : draft ? (
          <>
            <progress
              max={21}
              value={draft.ratings.filter(Boolean).length}
              aria-label="Ratings completed"
            />
            {q ? (
              <>
                <p>
                  {PILLARS[q.pillar].name} · Question {i + 1} of 21
                </p>
                <h2>{q.text}</h2>
                {q.levels.map((level, j) => (
                  <button
                    key={j}
                    className={s.level}
                    aria-pressed={draft.ratings[i] === j + 1}
                    onClick={() =>
                      save({
                        results,
                        draft: {
                          ...draft,
                          ratings: draft.ratings.map((r, k) =>
                            k === i ? j + 1 : r,
                          ),
                        },
                      })
                    }
                  >
                    {j + 1} · {level}
                  </button>
                ))}
                <label>
                  Optional comment
                  <textarea
                    maxLength={2000}
                    value={draft.comments[i]}
                    onChange={(e) =>
                      save({
                        results,
                        draft: {
                          ...draft,
                          comments: draft.comments.map((c, k) =>
                            k === i ? e.target.value : c,
                          ),
                        },
                      })
                    }
                  />
                </label>
              </>
            ) : (
              <>
                <h2>Optional reflections</h2>
                {OPEN_QUESTIONS.map((question, j) => (
                  <label key={j}>
                    {question}
                    <textarea
                      maxLength={4000}
                      value={draft.reflections[j]}
                      onChange={(e) =>
                        save({
                          results,
                          draft: {
                            ...draft,
                            reflections: draft.reflections.map((r, k) =>
                              k === j ? e.target.value : r,
                            ),
                          },
                        })
                      }
                    />
                  </label>
                ))}
              </>
            )}
            <p>Only ratings and dates are kept after completion.</p>
            {i > 0 && (
              <button
                onClick={() => {
                  save({ results, draft: { ...draft, step: i - 1 } });
                  top();
                }}
              >
                Back
              </button>
            )}{" "}
            <button
              disabled={!!q && !draft.ratings[i]}
              onClick={() => {
                if (q) save({ results, draft: { ...draft, step: i + 1 } });
                else {
                  show(0);
                  const date = new Date().toISOString();
                  setNotes({
                    date,
                    items: [...draft.comments, ...draft.reflections]
                      .map((v, k) =>
                        v.trim()
                          ? (QUESTIONS[k]?.text ?? OPEN_QUESTIONS[k - 21]) +
                            " " +
                            v
                          : "",
                      )
                      .filter(Boolean),
                  });
                  save({
                    results: [
                      {
                        date,
                        ratings: validateCompletedAnswers(draft).ratings,
                      },
                      ...results,
                    ],
                  });
                }
                top();
              }}
            >
              {q ? "Next →" : "See my snapshot"}
            </button>
          </>
        ) : (
          <>
            <h2>How ready is your organisation to use AI?</h2>
            <p>Free · About 10 minutes · No account required</p>
            <p>
              Rate 21 statements across seven areas. Add optional reflections
              and see your strengths and two practical next steps immediately.
            </p>
            <button onClick={start}>Start assessment →</button>
          </>
        )}
        {results.length > 0 && (
          <>
            <h3>Previous snapshots</h3>
            {results.map((r, j) => (
              <button
                key={r.date}
                onClick={() => {
                  show(j);
                  top();
                }}
              >
                {new Date(r.date).toLocaleString("en-GB")} ·{" "}
                {score(r.ratings).overall}%
              </button>
            ))}
          </>
        )}
        <hr />
        {scope !== "guest" && (
          <Link href="/reviews#ai-journey">My Progress →</Link>
        )}{" "}
        {(draft || results.length > 0) &&
          (clearing ? (
            <div role="group" aria-label="Clear assessment">
              <p>
                Delete your AI readiness draft and all previous snapshots? You
                can’t undo this.
              </p>
              <button
                disabled={saving}
                onClick={() => {
                  setNotes(undefined);
                  save({ results: [] });
                  show(-1);
                  askClear(false);
                  top();
                }}
              >
                Yes, delete assessment data
              </button>{" "}
              <button onClick={() => askClear(false)}>Keep my data</button>
            </div>
          ) : (
            <button onClick={() => askClear(true)}>
              Clear saved assessment data
            </button>
          ))}
      </div>
    </article>
  );
}
