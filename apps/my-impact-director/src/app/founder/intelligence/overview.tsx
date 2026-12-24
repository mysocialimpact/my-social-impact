import { useState } from "react";
import { changes, type Change } from "@/lib/bi/capital";
import { dailyQueue, datedAfter } from "@/lib/bi/daily";
import { linkedin, usable, type Item, type Opportunity } from "@/lib/bi/model";
import { totals, type Place } from "@/lib/bi/mission";
import type { Activity } from "@/lib/bi/network";
import { Trend, Performance, fmt, usePerformance } from "./performance";
import "./overview.css";

type Entry = { id: string; name: string; detail: string };
type Metric = [string, Entry[]];
type Props = {
  rows: Opportunity[];
  places: Place[];
  history: Change[];
  choices: Map<string, string>;
  today: string;
  activity: Activity;
  open: (id: string, view?: number) => void;
};
function reveal(node: HTMLDivElement | null) {
  node?.scrollIntoView({ block: "nearest" });
}
function Explore({
  metrics,
  open,
}: {
  metrics: Metric[];
  open: Props["open"];
}) {
  const [selected, pick] = useState(-1),
    [q, search] = useState(""),
    [limit, more] = useState(15);
  const current = metrics[selected];
  const list = current?.[1].filter((e) =>
    (e.name + " " + e.detail).toLowerCase().includes(q.toLowerCase()),
  );
  return (
    <>
      <div className="ov-grid">
        {metrics.map(([label, a], i) => (
          <button
            key={label}
            aria-expanded={selected === i}
            onClick={() => {
              pick(selected === i ? -1 : i);
              search("");
              more(15);
            }}
          >
            <span>{label} ↗</span>
            <b>{fmt(a.length)}</b>
          </button>
        ))}
      </div>
      {current && (
        <div className="ov-list" key={selected} ref={reveal}>
          <div className="ov-line">
            <h3>{current[0]}</h3>
            <button onClick={() => pick(-1)}>Close ×</button>
          </div>
          <input
            aria-label="Filter evidence"
            placeholder="Filter names or evidence"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
          {!list?.length && (
            <p>
              {q
                ? "No matches. Try a shorter name."
                : "No records in this group yet."}
            </p>
          )}
          {list?.slice(0, limit).map((x) => (
            <button className="ov-row" key={x.id} onClick={() => open(x.id)}>
              <strong>{x.name} →</strong>
              <span>{x.detail}</span>
            </button>
          ))}
          {list && list.length > limit && (
            <button onClick={() => more(limit + 30)}>Show more records</button>
          )}
        </div>
      )}
    </>
  );
}
export function Overview({
  rows,
  places,
  history,
  choices,
  today,
  activity,
  open,
}: Props) {
  const people = rows
    .flatMap((o) => o.individual.map((x) => ({ ...x, o })))
    .sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
  const known = people.filter((x) => x.score !== null);
  const total = known.reduce((s, x) => s + x.score!, 0);
  const events = changes(history);
  const records = new Map(
    rows.flatMap((o) => o.children.map((x) => [x.id, x] as const)),
  );
  const since = datedAfter(today, -29);
  const strengthened = new Set(
    events
      .filter((x) => {
        const item = records.get(x.record || "");
        const date = (item?.data.replied || item?.data.lastContact || "").slice(
          0,
          10,
        );
        return (
          x.prior?.score != null &&
          x.delta > 0 &&
          x.reason.startsWith("Added") &&
          x.at.slice(0, 10) >= since &&
          date >= since &&
          date <= today
        );
      })
      .map((x) => x.person),
  );
  const daily = new Map(events.map((x) => [x.at.slice(0, 10), x.total]));
  const report = usePerformance();
  for (const point of report.data || [])
    if (point.metric === "bi_capital" && !daily.has(point.day))
      daily.set(point.day, point.n);
  const first = Array.from(daily.keys()).sort()[0];
  const points: [string, number][] = [];
  let value = 0;
  for (let d = first; d && d <= today; d = datedAfter(d, 1)) {
    value = daily.get(d) ?? value;
    points.push([d, d === today ? total : value]);
  }
  function delta(from: string) {
    const before = points.find((p) => p[0] === datedAfter(from, -1));
    if (!before) return "—";
    const n = total - before[1];
    return (n > 0 ? "+" : "") + fmt(n);
  }
  function person(x: (typeof people)[number]) {
    return {
      id: x.p.id,
      name: x.p.data.name + " · " + x.o.org.data.name,
      detail:
        x.score === null
          ? "Unscored"
          : x.score +
            "/100 · " +
            x.reason +
            " · " +
            Object.entries(x.dimensions)
              .map(([k, v]) => k + " " + v)
              .join(" · "),
    };
  }
  const org = (o: Opportunity) => ({
    id: o.org.id,
    name: o.org.data.name,
    detail: o.gaps.join(" · ") || "Open record",
  });
  const email = known.filter((x) =>
    x.o.children.some(
      (y) =>
        y.person === x.p.id &&
        ((y.kind === "relationship" &&
          (y.data.type === "Mutual correspondence" ||
            y.data.stage === "Replied")) ||
          (y.kind === "draft" &&
            !!y.data.sent &&
            y.data.replied > y.data.sent &&
            y.data.replied.slice(0, 10) <= today)),
    ),
  );
  const intro = known.filter((x) => x.reason.includes("Introduction"));
  const active = email.filter((x) =>
    x.o.children.some(
      (y) =>
        y.person === x.p.id &&
        ((y.kind === "draft" && y.data.replied > y.data.sent) ||
          (y.kind === "relationship" &&
            (y.data.stage === "Replied" ||
              y.data.type === "Mutual correspondence"))) &&
        (y.data.replied || y.data.lastContact || "").slice(0, 10) >= since &&
        (y.data.replied || y.data.lastContact).slice(0, 10) <= today,
    ),
  );
  const improved = known.filter((x) => strengthened.has(x.p.id));
  const action = dailyQueue(rows, places, choices, today).actions.slice(0, 3);
  const stats = totals(places);
  const scan = report.data?.findLast((p) => p.metric === "bi_mail_checked");
  const metric = (key: string) =>
    report.data?.find(
      (p) => p.day === scan?.day && p.metric === "bi_mail_" + key,
    )?.n ?? "—";
  const checked = (stream: "Gmail" | "LinkedIn") =>
    rows
      .filter((o) =>
        ["Found", "Empty"].includes(activity.checks[o.org.id]?.[stream]),
      )
      .map((o) => ({
        ...org(o),
        detail: stream + " · " + activity.checks[o.org.id][stream],
      }));
  const item = (x: Item) => ({
    id: x.id,
    name: x.data.name || x.data.title || x.kind,
    detail: x.data.type || x.data.url || "Open evidence",
  });
  const findings = Array.from(records.values()).filter(
    (x) =>
      x.created.slice(0, 10) === today &&
      ["person", "report", "trigger", "relationship"].includes(x.kind),
  );
  const wins = [
    improved.length && fmt(improved.length) + " relationships grew stronger",
    active.filter((x) => x.reason.includes("Interest")).length &&
      "An active conversation with recorded interest",
    intro.some((x) =>
      x.o.rel.some(
        (y) =>
          y.person === x.p.id &&
          (y.data.type === "Introduction" ||
            y.data.introduction === "Confirmed") &&
          y.data.lastContact >= since &&
          y.data.lastContact <= today,
      ),
    ) && "A new introduction",
  ].filter(Boolean);
  return (
    <div className="ov">
      <section className="ov-hero">
        <div className="ov-line">
          <span className="ov-tag">Overview / Relationship capital</span>
          <small>Powered by Rellio</small>
        </div>
        <div className="ov-split">
          <div>
            <h2>Relationship Capital Score</h2>
            <strong className="ov-score">{fmt(total)}</strong>
            <p>
              {fmt(known.length)} evidenced relationships ·{" "}
              {known.length ? (total / known.length).toFixed(1) : "—"}/100
              average
            </p>
            <div className="ov-line">
              {[
                today,
                datedAfter(today, -((new Date(today).getUTCDay() + 6) % 7)),
                today.slice(0, 8) + "01",
              ].map((d, i) => (
                <div key={i}>
                  <small>{["Today", "This week", "This month"][i]}</small>
                  <b>{delta(d)}</b>
                </div>
              ))}
            </div>
          </div>
          {points.length ? (
            <Trend points={points} unit="points" />
          ) : (
            <p>History starts with the first evidenced relationship.</p>
          )}
        </div>
        <small>
          One score per person. Changes include evidence added, corrected and
          aged. A dash means no earlier baseline. Commercial potential is
          separate.
        </small>
        {wins.length > 0 && (
          <p className="ov-win">Last 30 days · {wins.join(" · ")}</p>
        )}
        <Explore
          open={open}
          metrics={[
            ["Existing relationships", known.map(person)],
            [
              "Confirmed LinkedIn",
              known
                .filter((x) => linkedin(x.o.rel, x.p.id) === "Connected")
                .map(person),
            ],
            ["Established email", email.map(person)],
            ["Active conversations · 30d", active.map(person)],
            ["Warm introductions", intro.map(person)],
            [
              "Dormant · 90d+",
              known
                .filter(
                  (x) =>
                    (x.age ?? 0) >= 90 &&
                    !x.o.held &&
                    !x.o.org.blocked &&
                    !x.p.blocked &&
                    !x.p.data.ended,
                )
                .map(person),
            ],
            ["Strengthened · 30d", improved.map(person)],
            ["Unassessed", people.filter((x) => x.score === null).map(person)],
          ]}
        />
      </section>
      <Performance today={today} report={report} />
      <section>
        <div className="ov-line">
          <h2>Mission 50</h2>
          <button onClick={() => open("", 0)}>Manage places →</button>
        </div>
        <div className="ov-line">
          <strong>
            {stats.paid * 2}% · £{fmt(stats.revenue)} of £1,450
          </strong>
          <span>
            £{fmt(1450 - stats.revenue)} remaining · {50 - stats.held}{" "}
            conversations to go
          </span>
        </div>
        <div className="ov-places">
          {Array.from({ length: 50 }, (_, i) => {
            const p = places.find((x) => x.place === i + 1);
            const stage = p?.held
              ? 4
              : p?.booked
                ? 3
                : p?.ready
                  ? 2
                  : p
                    ? 1
                    : 0;
            return (
              <span
                key={i}
                data-stage={stage}
                title={
                  "Place " +
                  (i + 1) +
                  " · " +
                  [
                    "Available",
                    "Purchased",
                    "Review completed",
                    "Meeting booked",
                    "Meeting completed",
                  ][stage]
                }
              >
                {i + 1}
              </span>
            );
          })}
        </div>
        <div className="ov-line">
          {[
            "Purchased",
            "Review completed",
            "Meeting booked",
            "Meeting completed",
          ].map((s, i) => (
            <span key={s}>
              <i data-stage={i + 1} />
              {s} ·{" "}
              {
                [
                  stats.paid,
                  places.filter((x) => x.ready).length,
                  stats.booked,
                  stats.held,
                ][i]
              }
              /50
            </span>
          ))}
        </div>
        <p>£29 comprehensive reviews · 30 minutes each with Marcus</p>
        {stats.paid > 0 && (
          <strong className="ov-win">
            {stats.paid === 50
              ? "Mission funded"
              : stats.paid >= 10
                ? "£" +
                  fmt(Math.floor(stats.paid / 10) * 290) +
                  " milestone reached"
                : "First paid place secured"}
          </strong>
        )}
      </section>
      <section>
        <h2>Today’s Opportunities</h2>
        {!action.length && (
          <p>
            No eligible warm actions left today. Review the queue for follow-ups
            and holds.
          </p>
        )}
        {action.map((a) => (
          <button
            className="ov-row"
            key={a.person.id}
            onClick={() => open(a.person.id)}
          >
            <strong>
              {a.person.data.name} →<br />
              {a.o.org.data.name}
            </strong>
            <span>
              Strength ·{" "}
              {a.o.individual.find((x) => x.p.id === a.person.id)?.score ??
                "Unassessed"}
              <br />
              {a.reason}
            </span>
            <span>
              {a.method} · {a.next || a.o.next}
              <small>
                Commercial potential · {a.o.org.data.value || "Unrated"}
              </small>
            </span>
          </button>
        ))}
        <button className="bi-primary" onClick={() => open("", 1)}>
          View all today’s opportunities →
        </button>
      </section>
      <section>
        <h2>Intelligence engine</h2>
        {scan && (
          <p>
            Last scheduled Gmail run · {scan.day} ·{" "}
            {scan.n < 0 ? (
              "Check failed"
            ) : (
              <>
                {scan.n} contacts checked across both inboxes ·{" "}
                {metric("matched")} mutual exchanges · {metric("failed")} failed
                searches · {metric("unavailable")} unavailable inboxes
              </>
            )}
          </p>
        )}
        <small>
          Coverage counts organisations with a recorded result, including no
          matches. Scheduled Gmail checks cover selected contacts in two
          business inboxes over the last 30 days. A check alone earns no
          relationship points.
        </small>
        <Explore
          open={open}
          metrics={[
            ["Organisations", rows.map(org)],
            ["Named contacts", people.filter((x) => x.p.data.name).map(person)],
            [
              "Verified public emails",
              people
                .filter((x) => usable(x.p))
                .map((x) => ({ ...person(x), detail: x.p.data.email })),
            ],
            ["Impact reports", rows.flatMap((o) => o.reports.map(item))],
            ["Gmail coverage", checked("Gmail")],
            [
              "Scheduled Gmail checks · organisations",
              rows
                .filter((o) => activity.gmailScans?.[o.org.id])
                .map((o) => ({
                  ...org(o),
                  detail:
                    "Last complete check · " +
                    activity.gmailScans![o.org.id].slice(0, 10),
                })),
            ],
            [
              "Partial Gmail checks",
              rows
                .filter((o) => activity.checks[o.org.id]?.Gmail === "Partial")
                .map(org),
            ],
            ["LinkedIn coverage", checked("LinkedIn")],
            ["New findings today", findings.map(item)],
            [
              "Organisations with gaps",
              rows.filter((o) => o.gaps.length).map(org),
            ],
            [
              "Research activity",
              Array.from(
                new Map(
                  activity.feed
                    .slice()
                    .reverse()
                    .map((x) => [
                      x.org,
                      {
                        id: x.org,
                        name: x.name,
                        detail: x.at.slice(0, 10) + " · " + x.action,
                      },
                    ]),
                ).values(),
              ).reverse(),
            ],
          ]}
        />
        <button onClick={() => open("", 15)}>Explore the research log →</button>
      </section>
    </div>
  );
}
