import { useState } from "react";
import { changes, type Change } from "@/lib/bi/capital";
import {
  certificationPrompt,
  africa,
  label,
  type Opportunity as O,
  type Item,
} from "@/lib/bi/model";
const fmt = (n: number) => n.toLocaleString("en-GB");
const signed = (n: number) => (n > 0 ? "+" : "") + n;
const day = 86400000;
export function Health({ o, id }: { o: O; id?: string }) {
  const people = o.individual.filter((x) => !id || x.p.id === id);
  return (
    <section className="bi-panel health">
      <div className="kicker">
        Relationship Capital · {id ? "Individual" : "Organisation"}
      </div>
      <h2>
        {id ? (people[0]?.score ?? "Unknown") : (o.capitalScore ?? "Unknown")}{" "}
        <small>/ 100</small>
      </h2>
      <p>
        {!id
          ? "The strongest evidenced current relationship represents this organisation. "
          : ""}
        This measures the relationship we’ve built. It says nothing about
        someone’s worth.
      </p>
      {people.map((p) => (
        <details key={p.p.id} open={!!id}>
          <summary>
            {p.p.data.name} · {p.score ?? "Unknown"}{" "}
            {p.attention && " · Needs attention"}
          </summary>
          {p.score === null ? (
            <p>No confirmed relationship evidence yet.</p>
          ) : (
            <>
              <p>
                {p.reason} ·{" "}
                {p.age === null
                  ? "Last interaction unknown"
                  : p.age + " days since interaction"}
              </p>
              {Object.entries(p.dimensions).map(([k, v]) => (
                <div className="health-row" key={k}>
                  <span>{label(k)}</span>
                  <progress
                    value={Math.abs(v)}
                    max={k === "strength" ? 40 : 20}
                  />
                  <b>{signed(v)}</b>
                </div>
              ))}
            </>
          )}
        </details>
      ))}
      <details>
        <summary>How this works</summary>
        <p>
          Strength counts distinct evidence such as meetings, confirmed replies
          and confirmed connections, capped at 40. Momentum starts at 20 for
          recent contact and steps down after 15, 45 and 90 days. Shared history
          adds up to 20 for context. Reliability adds 10 for each distinct day
          with a kept commitment, up to 20. A missed commitment costs 10 and an
          overdue follow-up costs 5. Drift deducts 6, 12 or 20 after 90, 180 or
          365 days, capped at half of strength. Two-way correspondence adds 28
          for strength and 12 for context. A confirmed reply alone adds 22 and
          12. These do not stack.
        </p>
        <p>
          Correct the underlying relationship event below. Research, drafts and
          outbound email alone add nothing.
        </p>
      </details>
    </section>
  );
}
export function Morning({
  rows,
  history,
  open,
  go,
}: {
  rows: O[];
  history: Change[];
  open: (id: string) => void;
  go: (n: number) => void;
}) {
  const [period, setPeriod] = useState(1);
  const people = rows.flatMap((x) => x.individual);
  const health = people.filter((x) => x.score !== null);
  const total = health.reduce((a, x) => a + x.score!, 0);
  const timeline = changes(history);
  const start = new Date();
  start.setUTCHours(0, 0, 0, 0);
  const from = (n: number) =>
    n === 1
      ? +start
      : n === 7
        ? +start - ((start.getUTCDay() + 6) % 7) * day
        : Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), 1);
  const observed = timeline.filter((x) => x.reason !== "Opening evidence");
  const within = (n: number) =>
    observed.filter((x) => Date.parse(x.at) >= from(n));
  const delta = (n: number) => within(n).reduce((s, e) => s + e.delta, 0);
  const movements = within(period);
  const strengthened = new Set(
    movements
      .filter((x) => x.delta > 0 && x.reason.startsWith("Added"))
      .map((x) => x.person),
  ).size;
  const reactivated = new Set(
    movements.filter((x) => x.reactivated).map((x) => x.person),
  ).size;
  const historyPoints = timeline.filter(
    (x, i) =>
      x.reason !== "Opening evidence" ||
      timeline[i + 1]?.reason !== "Opening evidence",
  );
  const max = Math.max(...historyPoints.map((x) => x.total), 1);
  const attention = people.filter((p) => p.attention);
  const recent = rows.filter(
    (x) => Date.parse(x.org.created) > Date.now() - day,
  );
  const newPeople = health.filter((x) =>
    observed.some(
      (v) =>
        v.person === x.p.id && !v.prior && Date.parse(v.at) > Date.now() - day,
    ),
  );
  const replies = rows.filter((o) => o.stage === "Replied");
  const tasks = rows.filter((o) => o.due);
  const drafts = rows.flatMap((o) =>
    o.children.filter(
      (x) => x.kind === "draft" && x.data.stage === "Draft prepared",
    ),
  );
  const reports = rows
    .flatMap((o) => o.reports)
    .sort((a, b) => b.created.localeCompare(a.created));
  const news = rows
    .flatMap((o) => o.active)
    .sort((a, b) => b.data.published.localeCompare(a.data.published));
  return (
    <>
      <section className="capital">
        <div className="capital-title">
          <div className="kicker">Your Relationship Capital</div>
          <div className="total">
            {health.length ? fmt(total) : "—"}
            <span className="cursor">_</span>
          </div>
          <p>
            {health.length} assessed · {people.length - health.length} unknown
          </p>
        </div>
        <div className="trend">
          <div className="delta">
            {[
              [1, "Today"],
              [7, "This week"],
              [30, "This month"],
            ].map(([n, v]) => (
              <button
                key={n}
                aria-pressed={period === n}
                onClick={() => setPeriod(+n)}
              >
                {v}
                <strong>{signed(delta(+n))}</strong>
              </button>
            ))}
          </div>
          {historyPoints.length > 1 ? (
            <svg
              viewBox="0 0 240 40"
              role="img"
              aria-label="Total capital at each recorded change"
            >
              <polyline
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                points={historyPoints
                  .map(
                    (p, i) =>
                      (i * 236) / (historyPoints.length - 1) +
                      "," +
                      (38 - (35 * p.total) / max),
                  )
                  .join(" ")}
              />
            </svg>
          ) : (
            <p className="baseline">
              Opening balance · history grows with new evidence
            </p>
          )}
          <details>
            <summary>Explore changes →</summary>
            <p>
              Current total across assessed employment profiles. Periods start
              at midnight UTC, Monday or the first of the month. Opening
              evidence is excluded from gains.
            </p>
            {[
              ...movements,
              ...timeline.filter((x) => x.reason === "Opening evidence"),
            ]
              .reverse()
              .map((x) => (
                <details key={x.id}>
                  <summary>
                    {x.at.slice(0, 10)} ·{" "}
                    {people.find((p) => p.p.id === x.person)?.p.data.name} ·{" "}
                    {x.reason === "Opening evidence"
                      ? "Baseline"
                      : signed(x.delta)}
                  </summary>
                  <p>
                    {x.reason} · {x.prior?.score ?? "Unknown"} →{" "}
                    {x.score ?? "Unknown"}
                  </p>
                  {Object.entries(x.dimensions).map(([k, v]) => (
                    <p key={k}>
                      {label(k)} · {x.prior?.dimensions[k] ?? "—"} → {v}
                    </p>
                  ))}
                  <button onClick={() => open(x.person)}>
                    Review evidence →
                  </button>
                </details>
              ))}
          </details>
        </div>
        <div className="wins">
          <span>
            <b>{strengthened}</b> Strengthened
          </span>
          <span>
            <b>{reactivated}</b> Reactivated
          </span>
          <details>
            <summary>
              <b>{attention.length}</b> Need attention
            </summary>
            {attention.map((x) => (
              <button key={x.p.id} onClick={() => open(x.p.id)}>
                {x.p.data.name} →
              </button>
            ))}
          </details>
        </div>
      </section>
      <div className="briefing">
        <details>
          <summary>
            <strong>{fmt(recent.length)}</strong> Added · 24h
          </summary>
          <p>{newPeople.length} new relationships identified</p>
          <button onClick={() => go(2)}>Browse organisations →</button>
        </details>
        <details>
          <summary>
            <strong>{replies.length}</strong> Replies
          </summary>
          {replies.map((o) => (
            <button key={o.org.id} onClick={() => open(o.org.id)}>
              {o.org.data.name} →
            </button>
          ))}
        </details>
        <details>
          <summary>
            <strong>{tasks.length}</strong> Follow-ups due
          </summary>
          {tasks.map((o) => (
            <button key={o.org.id} onClick={() => open(o.org.id)}>
              {o.org.data.name} →
            </button>
          ))}
        </details>
        <details>
          <summary>
            <strong>{drafts.length}</strong> Awaiting approval
          </summary>
          {drafts.map((x) => (
            <button key={x.id} onClick={() => open(x.org!)}>
              {x.data.subject} →
            </button>
          ))}
        </details>
        <details>
          <summary>
            <strong>{reports.length + news.length}</strong> Reports & news
          </summary>
          {[...news, ...reports].slice(0, 6).map((x) => (
            <button key={x.id} onClick={() => open(x.org!)}>
              {x.data.name} →
            </button>
          ))}
        </details>
      </div>
    </>
  );
}
export function Discovery({
  rows,
  zoom,
}: {
  rows: O[];
  zoom: (area: string) => void;
}) {
  const places: [string, (o: O) => boolean][] = [
    ["Africa", (o) => africa.includes(o.org.data.country)],
    ["East Africa", (o) => o.ea],
    ["UK", (o) => o.org.data.country === "United Kingdom"],
    ["South West", (o) => o.sw],
  ];
  return (
    <section className="discovery">
      <div className="kicker">
        Geographic discovery · confirmed in our catalogue
      </div>
      <div>
        {places.map(([k, test]) => {
          const located = rows.filter(test),
            certified = located.filter(
              (x) => x.org.data.certification === "Certified",
            );
          return (
            <button key={k} onClick={() => zoom(k)}>
              <b>{fmt(certified.length)}</b>
              {k}
              <small>{fmt(located.length)} profiles tracked</small>
            </button>
          );
        })}
      </div>
      <p>
        Counts reflect recorded headquarters and regional tags. Community totals
        can include other locations.
      </p>
    </section>
  );
}
export function Deck({
  rows,
  choose,
  open,
  draft,
  choices,
}: {
  rows: O[];
  choose: (id: string, v: string) => void;
  open: (id: string) => void;
  draft: (r: O) => void;
  choices: Map<string, string>;
}) {
  const [cursor, move] = useState(0);
  const i = cursor % Math.max(1, rows.length),
    r = rows[i];
  if (!r) return <p className="bi-panel">No opportunities match this view.</p>;
  const d = r.org.data,
    p = r.person;
  const pending = r.children.find((x) => x.kind === "draft" && !x.data.sent);
  const metrics = [
    ["Capital", r.capitalScore],
    ["Commercial", r.commercial],
    ["Timeliness", r.timing],
    ["Research", r.completeness],
  ] as const;
  return (
    <article className="opportunity" key={r.org.id}>
      <div className="deck-head">
        <span className="kicker">
          Opportunity {String(i + 1).padStart(2, "0")} / {rows.length}
        </span>
        <div className="deck-actions">
          <button
            aria-label="Previous opportunity"
            onClick={() => move((i + rows.length - 1) % rows.length)}
          >
            ←
          </button>
          <button aria-label="Next opportunity" onClick={() => move(i + 1)}>
            →
          </button>
        </div>
      </div>
      <div className="lead">
        <div>
          <small>
            {[
              d.town,
              d.country,
              d.certification,
              r.warm ? "Warm relationship" : "",
            ]
              .filter(Boolean)
              .join(" · ")}
          </small>
          <h2>
            <button onClick={() => open(r.org.id)}>{d.name} →</button>
          </h2>
        </div>
        <div
          className="ring"
          style={{
            background: "conic-gradient(#158959 " + r.score + "%,#e2e6df 0)",
          }}
        >
          <b>{r.score}</b>
        </div>
      </div>
      {p && (
        <p>
          <button onClick={() => open(p.id)}>
            {p.data.name} · {p.data.title}
          </button>{" "}
          {p.data.email && (
            <span>
              {p.data.email} · {p.data.emailStatus}
            </span>
          )}
        </p>
      )}
      <p className="reason">
        {r.latest.name ||
          r.trigger?.data.relevance ||
          (r.recentlyCertified
            ? "First B Corp certification · " + d.certifiedSince
            : d.certification === "Former"
              ? "Previously certified. No reason for the change is assumed."
              : d.connection || d.industry)}
      </p>
      {r.trigger && (
        <a href={r.trigger.data.url} target="_blank" rel="noreferrer">
          {r.trigger.data.name} →
        </a>
      )}{" "}
      {r.latest.thread && (
        <a href={r.latest.thread} target="_blank" rel="noreferrer">
          Previous conversation →
        </a>
      )}
      <div className="measures">
        {metrics.map(([k, v]) => (
          <div key={k}>
            <span>{k}</span>
            <strong>{v ?? "Unknown"}</strong>
            <progress max="100" value={v || 0} />
          </div>
        ))}
      </div>
      {certificationPrompt(r) && (
        <details>
          <summary>Conversation idea · verify before using</summary>
          <p>{certificationPrompt(r)}</p>
          <a href={d.labSource || d.directory} target="_blank" rel="noreferrer">
            Check B Lab →
          </a>
        </details>
      )}
      <p>
        <b>Next</b> · {r.next}
      </p>
      <div className="deck-actions">
        <button
          className="bi-primary"
          onClick={() => (pending || !p ? open(r.org.id) : draft(r))}
        >
          {pending
            ? "Review draft"
            : !p
              ? "Explore profile"
              : "Prepare introduction"}
        </button>
        <button onClick={() => open(r.org.id)}>Evidence</button>
        <button
          onClick={() =>
            choose(r.org.id, choices.has(r.org.id) ? "Open" : "Saved")
          }
        >
          {choices.has(r.org.id) ? "Restore" : "Save for later"}
        </button>
        {choices.get(r.org.id) !== "Dismissed" && (
          <button onClick={() => choose(r.org.id, "Dismissed")}>Dismiss</button>
        )}
      </div>
    </article>
  );
}
