import { useState, useMemo, Fragment, type ReactNode } from "react";
import {
  channel,
  linkedin,
  type Opportunity as O,
  type Item,
} from "@/lib/bi/model";
import {
  lead,
  totals,
  type Place,
  type Mission,
  type Evidence,
} from "@/lib/bi/mission";
import { commercialActivity } from "@/lib/bi/daily";
import "./mission.css";
type Actions = {
  open: (id: string) => void;
  act: (action: string, x?: Item, value?: unknown) => void;
  editor: (kind: string, org?: string, x?: Item, person?: string) => void;
  draft: (o: O, p?: Item) => void;
  load: (org: string) => Promise<Evidence[]>;
  render: (x: Item) => ReactNode;
};
function Receipt({
  place: p,
  rows,
  actions,
}: {
  place: Place;
  rows: O[];
  actions: Actions;
}) {
  const [org, set] = useState(p.org || "");
  const row = rows.find((r) => r.org.id === org);
  return (
    <form
      className="receipt"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        actions.act("mission", undefined, {
          place: p.place,
          revision: p.revision,
          org: org || null,
          person: data.get("person") || null,
          report: data.get("report") || null,
          held: data.get("held") || null,
        });
      }}
    >
      <h3>
        #{p.place} · {p.organisation}
      </h3>
      <p>
        £{p.pence / 100} paid {p.paid.slice(0, 10)} ·{" "}
        {p.held
          ? "Meeting held"
          : p.booked
            ? "Calendar confirmed · " + (p.slot || "check calendar")
            : p.ready
              ? "Booking available"
              : "Preparing assessments"}
      </p>
      <div className="bi-form">
        <label>
          Confirm organisation
          <select value={org} onChange={(e) => set(e.target.value)}>
            <option value="">Unlinked</option>
            {[...rows]
              .sort((a, b) => a.org.data.name.localeCompare(b.org.data.name))
              .map((o) => (
                <option key={o.org.id} value={o.org.id}>
                  {o.org.data.name} · {o.org.data.country}
                </option>
              ))}
          </select>
        </label>
        <label>
          Contact
          <select
            name="person"
            key={"person" + org}
            defaultValue={p.person || ""}
          >
            <option value="">Unassigned</option>
            {row?.people.map((x) => (
              <option value={x.id} key={x.id}>
                {x.data.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Related public report
          <select name="report" key={org} defaultValue={p.report || ""}>
            <option value="">Unassigned</option>
            {row?.reports.map((x) => (
              <option value={x.id} key={x.id}>
                {x.data.name}
              </option>
            ))}
          </select>
        </label>
        {p.booked && (
          <label>
            Actual meeting date
            <input
              type="date"
              name="held"
              max={new Date().toISOString().slice(0, 10)}
              min={p.paid.slice(0, 10)}
              defaultValue={p.held || ""}
            />
          </label>
        )}
      </div>
      <button className="bi-primary">Save verified details</button>
    </form>
  );
}
export function Target({
  mission,
  rows,
  actions,
}: {
  mission: Mission;
  rows: O[];
  actions: Actions;
}) {
  const { places } = mission;
  const [selected, select] = useState(0);
  const current = places.find((p) => p.place === selected);
  const t = totals(places);
  const activity = commercialActivity(
    rows,
    places,
    new Date().toISOString().slice(0, 10),
  );
  return (
    <>
      <section className="m50">
        <div className="target">
          <div className="eyebrow">
            Mission 50 <span> / FOUNDING REVIEWS</span>
          </div>
          <div className="counter">
            {t.paid}
            <span> / 50</span>
          </div>
          <div>£29 per report · 30 minutes with Marcus</div>
        </div>
        <div className="seats">
          <div className="seat-grid">
            {Array.from({ length: 50 }, (_, i) => {
              const place = places.find((p) => p.place === i + 1);
              return (
                <button
                  key={i}
                  disabled={!place}
                  aria-label={
                    "Place " +
                    (i + 1) +
                    (place
                      ? " · " + place.organisation
                      : " · no qualifying payment")
                  }
                  data-step={
                    place?.held
                      ? "met"
                      : place?.booked
                        ? "booked"
                        : place
                          ? "paid"
                          : "empty"
                  }
                  onClick={() => select(i + 1)}
                >
                  {place?.held ? "✓" : String(i + 1).padStart(2, "0")}
                </button>
              );
            })}
          </div>
          <div className="key">
            <span>Paid</span>
            <span>Booked</span>
            <span>Meeting held</span>
          </div>
        </div>
        <div className="outcomes">
          <div>
            <b>£{t.revenue.toLocaleString("en-GB")}</b>of £1,450
          </div>
          <div>
            <b>{t.booked}</b>Booked
          </div>
          <div>
            <b>{t.held}</b>Held
          </div>
        </div>
      </section>
      <details className="receipts">
        <summary>Outreach conversion · last 30 days</summary>
        <p>
          {activity.contacted} organisations with recorded outreach ·{" "}
          {activity.replied} with replies · {activity.converted} with linked
          paid reviews · {activity.warmConverted} warm relationships converted
        </p>
        <p>
          {activity.contacted
            ? ((100 * activity.converted) / activity.contacted).toFixed(1) +
              "% of contacted organisations have a qualifying linked purchase."
            : "Conversion is available after the first recorded outreach."}{" "}
          Purchases count here only after recorded outreach to the matched
          organisation.
        </p>
      </details>
      <details className="receipts" open={!!current}>
        <summary>
          Payments & meetings · {places.filter((p) => !p.org).length} to match
        </summary>
        <p>
          Only live qualifying £29 purchases count. The booking calendar
          confirms appointments. Record attendance after each conversation.
        </p>
        {!places.length
          ? "No qualifying purchases yet."
          : places.map((p) => (
              <button key={p.place} onClick={() => select(p.place)}>
                #{p.place} · {p.organisation} · {p.org ? "Linked" : "Match"} →
              </button>
            ))}
        {current && (
          <Receipt
            key={current.place + "-" + current.revision}
            place={current}
            rows={rows}
            actions={actions}
          />
        )}
      </details>
    </>
  );
}
function Research({
  o,
  actions,
  count,
}: {
  o: O;
  actions: Actions;
  count: number;
}) {
  const [facts, set] = useState<Evidence[]>([]);
  const [error, fail] = useState(false);
  return count ? (
    <details
      className="proof"
      onToggle={(e) => {
        if (e.currentTarget.open)
          actions
            .load(o.org.id)
            .then(set)
            .catch(() => fail(true));
      }}
    >
      <summary>{count} sourced observations</summary>
      {error
        ? "Could not load sources. Close and retry."
        : facts.map((x) => (
            <div key={x.observation}>
              <a href={x.source} target="_blank" rel="noreferrer">
                {x.category} ↗
              </a>{" "}
              · {x.observed.slice(0, 10)} · {x.confidence}% confidence
              {Object.entries(x.facts).map(([k, v]) => (
                <div key={k}>
                  <strong>{k.replaceAll("_", " ")}</strong> · {String(v)}
                </div>
              ))}
              <button
                onClick={() => {
                  if (
                    confirm(
                      "Delete this observation? Linked CRM fields remain separate.",
                    )
                  )
                    actions.act("removeObservation", o.org, x.observation);
                }}
              >
                Remove observation
              </button>
            </div>
          ))}
    </details>
  ) : null;
}
function Discover({ o, actions }: { o: O; actions: Actions }) {
  const [results, set] = useState<{ title: string; url: string }[]>([]);
  const [status, message] = useState("");
  async function search() {
    if (
      !confirm(
        "Use one of your daily AI report searches for " +
          o.org.data.name +
          "? This may use model credits.",
      )
    )
      return;
    message("Searching…");
    try {
      const response = await fetch("/api/discovery", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "search",
          organisation: o.org.data.name,
        }),
      });
      const body = await response.json();
      if (!response.ok) throw Error(body.error || "Search unavailable");
      set(body.candidates);
      message(
        body.candidates.length
          ? "Check the organisation, reporting period and source before adding."
          : "No verified PDFs found.",
      );
    } catch (e) {
      message((e as Error).message);
    }
  }
  return (
    <>
      <button disabled={status === "Searching…"} onClick={search}>
        Search for PDFs
      </button>
      <p role="status">{status}</p>
      {results.map((r) => (
        <p key={r.url}>
          <a href={r.url} target="_blank" rel="noreferrer">
            {r.title} ↗
          </a>{" "}
          {o.reports.some((x) => x.data.url === r.url) ? (
            "Already listed"
          ) : (
            <button
              onClick={() =>
                actions.act("save", undefined, {
                  org: o.org.id,
                  kind: "report",
                  request: crypto.randomUUID(),
                  source: r.url,
                  confidence: 85,
                  data: { name: r.title, url: r.url },
                })
              }
            >
              Add checked report
            </button>
          )}
        </p>
      ))}
    </>
  );
}
export function Work({
  o,
  mission: m,
  actions: a,
}: {
  o: O;
  mission: Mission;
  actions: Actions;
}) {
  const { person, paused, place, action } = lead(
    o,
    m.places.find((p) => p.org === o.org.id),
  );
  const thread =
    o.rel.find((x) => x.data.thread && !x.data.networkId) ||
    o.rel.find((x) => x.data.thread);
  const count = m.observations.find((x) => x.org === o.org.id)?.n || 0;
  const [contact, set] = useState(person?.id || "");
  const recipient = o.people.find((p) => p.id === contact) || person;
  const draft = o.children.find(
    (x) => x.kind === "draft" && x.person === recipient?.id && !x.data.sent,
  );
  const query =
    (o.org.data.website
      ? "site:" + new URL(o.org.data.website).hostname.replace(/^www\./, "")
      : o.org.data.name) +
    ' ("impact report" OR "sustainability report" OR "annual report")';
  return (
    <section className="work">
      <div className="workhead">
        <b>{o.org.data.name}</b>
        <span>{action}</span>
        <button onClick={() => a.open(o.org.id)}>Full profile →</button>
      </div>
      <div className="workgrid">
        <div>
          <h4>01 / Relationship</h4>
          {o.people.length > 0 && (
            <select
              aria-label="Choose contact"
              value={recipient?.id}
              onChange={(e) => set(e.target.value)}
            >
              {o.people.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.data.name}
                </option>
              ))}
            </select>
          )}
          {recipient && (
            <>
              <button onClick={() => a.open(recipient.id)}>
                {recipient.data.title || "Open contact"} →
              </button>
              <p>
                {channel(o, recipient).email || "No email"} ·{" "}
                {channel(o, recipient).label} · LinkedIn{" "}
                {linkedin(o.rel, recipient.id)}
              </p>
              {recipient.data.linkedin && (
                <a
                  href={recipient.data.linkedin}
                  target="_blank"
                  rel="noreferrer"
                >
                  LinkedIn ↗
                </a>
              )}
            </>
          )}
          <div className="bi-row">
            <button onClick={() => a.editor("person", o.org.id)}>
              + Person
            </button>
            <button
              onClick={() =>
                a.editor("relationship", o.org.id, undefined, recipient?.id)
              }
            >
              + Log interaction
            </button>
          </div>
          {o.rel
            .filter((x) => !x.person || x.person === recipient?.id)
            .map((x) => (
              <p key={x.id}>
                {x.data.firstContact && x.data.firstContact + " → "}
                {x.data.lastContact} · {x.data.name}{" "}
                {x.data.thread && (
                  <a target="_blank" rel="noreferrer" href={x.data.thread}>
                    Thread ↗
                  </a>
                )}
              </p>
            ))}
          {!o.rel.length && !thread && <p>No confirmed history</p>}
        </div>
        <div>
          <h4>02 / Report discovery</h4>
          <div className="bi-row">
            <a
              href={
                "https://www.google.com/search?q=" + encodeURIComponent(query)
              }
              target="_blank"
              rel="noreferrer"
            >
              Find reports ↗
            </a>
            <button onClick={() => a.editor("report", o.org.id)}>
              + Add report
            </button>
          </div>
          <Discover o={o} actions={a} />
          {o.reports.map((r) => (
            <div className="workreport" key={r.id}>
              <a target="_blank" rel="noreferrer" href={r.data.url}>
                {r.data.name} {r.data.period && " · " + r.data.period} ↗
              </a>
              <p>{r.data.methodology}</p>
              <strong>{r.data.reviewStatus || "Check source"} · Private</strong>
              {["claims", "excellence", "report"].map(
                (k) =>
                  r.data[k] && (
                    <div key={k}>
                      {k} · {r.data[k]}
                    </div>
                  ),
              )}
              <div className="bi-row">
                {!r.data.reviewStatus && (
                  <button onClick={() => a.act("review", r, {})}>
                    Queue free review
                  </button>
                )}
                {r.data.reviewStatus === "Queued" && !r.data.reportId && (
                  <button
                    className="bi-primary"
                    onClick={() => {
                      if (
                        confirm(
                          "I have checked this public report and have permission to submit it for AI processing. Start a private free snapshot? This uses the review engine. No purchase or outreach will be made.",
                        )
                      )
                        a.act("snapshot", r, true);
                    }}
                  >
                    Run private snapshot
                  </button>
                )}
                {!r.data.reportId && (
                  <a target="_blank" rel="noreferrer" href="/review">
                    Review workspace ↗
                  </a>
                )}
                <button onClick={() => a.editor("review", o.org.id, r)}>
                  Link review & notes
                </button>
                {r.data.reviewId && (
                  <a href={"/founder/assessments/" + r.data.reviewId}>
                    Open review →
                  </a>
                )}
              </div>
            </div>
          ))}
          <Research count={count} actions={a} o={o} key={count} />
        </div>
        <div>
          <h4>03 / Outreach</h4>
          {place ? (
            <p>
              Place {place.place} · £29 paid ·{" "}
              {place.held
                ? "Held " + place.held
                : place.booked
                  ? place.slot || "Booked"
                  : "Awaiting booking"}
            </p>
          ) : paused ? (
            <p>
              On hold ·{" "}
              {o.rel.find((x) => x.data.hold)?.data.hold ||
                o.latest.nextAction ||
                o.stage}
            </p>
          ) : (
            <>
              <p>{o.latest.nextAction || o.next}</p>
              <p>
                {o.ready
                  ? "Permission reviewed"
                  : "Review permission and recipient before approval."}
              </p>
              {recipient && (
                <button
                  className="bi-primary"
                  onClick={() => a.draft(o, recipient)}
                >
                  {draft ? "Edit draft" : "Prepare introduction"}
                </button>
              )}
              <button
                onClick={() =>
                  a.editor(
                    "policy",
                    o.org.id,
                    o.children.find((x) => x.kind === "policy"),
                  )
                }
              >
                Permission & proposition →
              </button>
            </>
          )}
          {o.children
            .filter((x) => x.kind === "draft" && x.person === recipient?.id)
            .map(a.render)}
        </div>
      </div>
    </section>
  );
}
export function Pipeline({
  rows,
  mission: m,
  actions: a,
  limit,
  more,
}: {
  rows: O[];
  mission: Mission;
  actions: Actions;
  limit: number;
  more: () => void;
}) {
  const [stage, set] = useState("All"),
    [sort, order] = useState("Priority"),
    [active, pick] = useState("");
  const entries = useMemo(
    () =>
      rows.map((o) => ({
        o,
        ...lead(
          o,
          m.places.find((p) => p.org === o.org.id),
        ),
      })),
    [rows, m],
  );
  const match = (e: (typeof entries)[number], s: string) =>
    s === "All" ||
    (s === "Warm"
      ? e.o.warm
      : s === "With reports"
        ? !!e.report
        : s === "Reviewed"
          ? e.reviewed
          : s === "Replied"
            ? e.o.replied
            : s === "Drafts"
              ? !!e.pending
              : s === "Paid"
                ? !!e.place
                : s === "Due"
                  ? e.o.due
                  : e.stage === s);
  const selected = entries
    .filter((x) => match(x, stage))
    .sort((a, b) =>
      sort === "Name"
        ? a.o.org.data.name.localeCompare(b.o.org.data.name)
        : sort === "Capital"
          ? (b.o.capitalScore ?? -1) - (a.o.capitalScore ?? -1)
          : sort === "Last contact"
            ? (b.o.latest.lastContact || "").localeCompare(
                a.o.latest.lastContact || "",
              )
            : sort === "Opportunity"
              ? b.o.score - a.o.score
              : b.rank - a.rank,
    );
  return (
    <div className="pipe">
      <div className="stages">
        {[
          "All",
          "Warm",
          "Discover",
          "With reports",
          "Reviewed",
          "Drafts",
          "Sent",
          "Replied",
          "Due",
          "Paid",
          "On hold",
        ].map((s) => (
          <button
            key={s}
            aria-pressed={s === stage}
            onClick={() => {
              set(s);
              pick("");
            }}
          >
            {s} <b>{entries.filter((x) => match(x, s)).length}</b>
          </button>
        ))}
      </div>
      <div className="sortline">
        <span>
          {selected.length.toLocaleString("en-GB")} organisations ·{" "}
          {sort === "Priority"
            ? "Warm relationships first"
            : "Sorted by " + sort.toLowerCase()}
        </span>
        <select
          aria-label="Order pipeline"
          value={sort}
          onChange={(e) => order(e.target.value)}
        >
          {["Priority", "Capital", "Last contact", "Opportunity", "Name"].map(
            (s) => (
              <option key={s}>{s}</option>
            ),
          )}
        </select>
      </div>
      <div className="tablewrap">
        <table>
          <thead>
            <tr>
              {[
                "Organisation",
                "Person / LinkedIn",
                "History",
                "Capital",
                "Report",
                "Stage",
                "Next action",
              ].map((k) => (
                <th key={k}>{k}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {selected
              .slice(0, limit)
              .map(({ o, person: p, report: r, stage: s, action, paused }) => {
                const id = o.org.id,
                  thread =
                    o.rel.find((x) => x.data.thread && x.person === p?.id) ||
                    o.rel.find((x) => x.data.thread),
                  expanded = id === active;
                const toggle = () => pick(expanded ? "" : id);
                return (
                  <Fragment key={id}>
                    <tr data-active={expanded}>
                      <td>
                        <button aria-expanded={expanded} onClick={toggle}>
                          {expanded ? "−" : "+"} {o.org.data.name}
                        </button>
                        <small>
                          {[o.org.data.town, o.org.data.country]
                            .filter(Boolean)
                            .join(" · ")}
                        </small>
                      </td>
                      <td>
                        {p ? (
                          <button onClick={() => a.open(p.id)}>
                            {p.data.name}
                          </button>
                        ) : (
                          "Unassigned"
                        )}
                        <small>
                          {p ? "in · " + linkedin(o.rel, p.id) : "Find contact"}
                        </small>
                      </td>
                      <td>
                        {thread ? (
                          <a
                            href={thread.data.thread}
                            target="_blank"
                            rel="noreferrer"
                          >
                            {thread.data.type === "Existing" &&
                            /LinkedIn/i.test(thread.data.name)
                              ? "Notice"
                              : "Gmail"}{" "}
                            ↗
                          </a>
                        ) : o.warm ? (
                          "Known"
                        ) : (
                          "—"
                        )}
                        <small>{o.latest.lastContact || "No date"}</small>
                      </td>
                      <td>
                        <strong className="capscore">
                          {o.capitalScore ?? "—"}
                        </strong>
                        <small>Opp. {o.score}</small>
                      </td>
                      <td>
                        {r ? (
                          <a href={r.data.url} target="_blank" rel="noreferrer">
                            {o.reports.length} found ↗
                          </a>
                        ) : (
                          "—"
                        )}
                        <small>
                          {r?.data.reviewStatus ||
                            (r ? "Check source" : "To find")}
                        </small>
                      </td>
                      <td>
                        <span
                          className={
                            "chip " + (paused ? "held" : o.warm ? "warm" : "")
                          }
                        >
                          {s}
                        </span>
                        <small>{channel(o, p).label}</small>
                      </td>
                      <td>
                        <button onClick={toggle}>
                          {action} {expanded ? "↑" : "→"}
                        </button>
                      </td>
                    </tr>
                    {expanded && (
                      <tr>
                        <td colSpan={7} className="expanded">
                          <Work o={o} mission={m} actions={a} />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
          </tbody>
        </table>
      </div>
      {!selected.length && <p>No organisations match these filters.</p>}
      {selected.length > limit && (
        <button onClick={more}>Show 30 more ↓</button>
      )}
    </div>
  );
}
