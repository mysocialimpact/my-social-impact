"use client";
import { useEffect, useState } from "react";
import { api } from "./session";
import { fields, type Interview, type Question } from "@/sie/lite/model";
import type { Metrics } from "@/app/api/founder/lite/route";
const endpoint = "/api/founder/lite";
export function LiteOperations({ refresh }: { refresh: number }) {
  const [m, set] = useState<Metrics>(),
    [error, fail] = useState(""),
    [name, search] = useState(""),
    [accounts, list] = useState<
      { id: string; slug: string; name: string; active: string | null }[]
    >([]),
    [record, open] = useState<(Interview & { questions: Question[] }) | null>(
      null,
    );
  useEffect(() => {
    open(null);
    api(endpoint)
      .then(set)
      .catch((e) => fail(e.message));
  }, [refresh]);
  async function act(payload: Record<string, string>) {
    fail("");
    open(null);
    const post = (body: Record<string, string>) =>
      api(endpoint, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
    try {
      if (payload.action === "read") open(await post(payload));
      else {
        if (payload.action !== "search") await post(payload);
        list(await post({ action: "search", name }));
      }
    } catch (e) {
      fail((e as Error).message);
    }
  }
  return (
    <section className="lite-ops">
      {error && <p role="alert">{error}</p>}
      {m && (
        <>
          <p>
            Snapshot · 25 subjective ratings. Lite · {m.version} · 20 ratings +
            5 reflections. Interview · {m.consent} · {m.model}{" "}
            {m.configured ? "configured" : "unavailable"} · browser speech. No
            interview scoring.
          </p>
          <div>
            {Object.entries(m.totals).map(([k, v]) => (
              <div key={k}>
                <b>{v ?? "—"}</b>
                {k}
              </div>
            ))}
          </div>
          <h3>Questionnaires · complete / started</h3>
          <div>
            {m.pillars.map((p) => (
              <div key={p.pillar}>
                <b>
                  {p.finished} / {p.started}
                </b>
                {p.pillar}
              </div>
            ))}
          </div>
          <h3>Events and estimated AI costs</h3>
          <p>
            {m.events
              .map((e) => e.event.replaceAll("_", " ") + " " + e.n)
              .join(" · ") || "No events yet"}
          </p>
          {m.usage.map((u) => (
            <p key={u.model}>
              {u.model} · {u.calls} saved calls · mean {u.ms} ms · ${u.cost} USD
              estimated
            </p>
          ))}
          <p>
            Support and plans count clicks. Agreement use measures uptake, not
            payments. Idle sessions may be interrupted. Active time caps gaps at
            three minutes. Costs exclude failed or discarded calls.
          </p>
          <h3>Shared for review</h3>
          {m.shared.map((x) => (
            <button
              key={x.id}
              onClick={() => act({ action: "read", id: x.id })}
            >
              {x.name} · {x.pillar} →
            </button>
          ))}
          {!m.shared.length && <p>No interviews shared.</p>}
          {record && (
            <article>
              <button onClick={() => open(null)}>Close record</button>
              <h3>{record.pillar} · Participant account</h3>
              {record.summary?.map((v, i) => (
                <p key={i}>
                  <strong>{fields[i]}</strong> {v || "—"}
                </p>
              ))}
              <details>
                <summary>Transcript and original answers</summary>
                {record.turns.map((t) => (
                  <p key={t.intent}>
                    <b>{t.question}</b> {t.answer}
                  </p>
                ))}
                {record.basis.map((a, i) => (
                  <p key={i}>
                    {record.questions[i].question} {a.score} {a.text}
                  </p>
                ))}
              </details>
            </article>
          )}
          <h3>Interview access</h3>
          <p>
            Confirm only an existing monthly agreement that explicitly covers
            interviews. Revoke when it ends early. This does not charge the
            customer.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              act({ action: "search" });
            }}
          >
            <input
              placeholder="Exact account name or slug"
              aria-label="Account"
              required
              minLength={3}
              value={name}
              onChange={(e) => {
                list([]);
                search(e.target.value);
              }}
            />
            <button>Find account</button>
          </form>
          {accounts.map((a) => (
            <form
              key={a.id}
              onSubmit={(e) => {
                e.preventDefault();
                const data = new FormData(e.currentTarget);
                act({
                  org: a.id,
                  action: a.active ? "revoke" : "confirm",
                  plan: String(data.get("plan")),
                  ref: String(data.get("ref")),
                  expires: String(data.get("expires")),
                });
              }}
            >
              <strong>
                {a.name} · {a.slug} · {a.active}
              </strong>
              {!a.active && (
                <>
                  <select name="plan" aria-label="Plan">
                    <option>Supported</option>
                    <option>Director</option>
                    <option>Bespoke</option>
                  </select>
                  <input
                    name="ref"
                    placeholder="Agreement reference"
                    required
                    minLength={3}
                  />
                  <label>
                    End (00:00 UTC){" "}
                    <input type="date" name="expires" required />
                  </label>
                </>
              )}
              <label>
                <input type="checkbox" required /> Verified agreement change
              </label>
              <button>{a.active ? "Revoke access" : "Confirm access"}</button>
            </form>
          ))}
        </>
      )}
    </section>
  );
}
