import { readyReport, verifiedReport } from "@/lib/bi/reports";
import { PublicationRecords } from "./reports";
import { useState, useEffect, useMemo, type ComponentProps } from "react";
import {
  africa,
  channel,
  linkedin,
  type Opportunity as O,
} from "@/lib/bi/model";
import { lead } from "@/lib/bi/mission";
import {
  health,
  states,
  streams,
  readConnections,
  historicalConnection,
  normal,
  decision,
  type Connection,
  type Worklog,
  type Activity,
  type Stream,
} from "@/lib/bi/network";
import { Pipeline } from "./mission";
import "./activity.css";
type Props = { rows: O[]; open: (id: string, tab?: number) => void };
type Request = (path?: string, body?: unknown) => Promise<any>;
const date = (s?: string) =>
  s
    ? new Date(s).toLocaleString("en-GB", {
        day: "numeric",
        month: "short",
        year: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "No completed check";
const names = {
  Found: "Enriched",
  Empty: "No result",
  Waiting: "Waiting",
  Blocked: "Blocked",
  Partial: "Partial",
};
const link = (s?: string, label?: string) =>
  s && /^https:\/\//i.test(s) ? (
    <a key={s} target="_blank" rel="noreferrer" href={s}>
      {label || s} ↗{" "}
    </a>
  ) : null;
function known(rows: O[]) {
  return rows.flatMap((o) =>
    o.individual
      .filter((i) => i.score !== null && o.people.includes(i.p))
      .map((i) => ({ o, ...i, ...channel(o, i.p) })),
  );
}
export function Brief({ rows, open, a }: Props & { a: Activity }) {
  const people = known(rows).filter((x) => x.o.reports.length);
  const drafts = rows.flatMap((o) =>
    o.children.filter(
      (x) =>
        x.kind === "draft" &&
        x.data.stage === "Draft prepared" &&
        !lead(o).paused,
    ),
  );
  return (
    <section className="dispatch">
      <div>
        <div className="eyeline">01 / Relationship briefing</div>
        <h3>
          {people.length} people you know work at organisations with reports.{" "}
          {people.filter((x) => x.direct).length} have a direct email on record.
        </h3>
        <div className="bi-row">
          <button onClick={() => open("", 8)}>
            {drafts.length} drafts for review →
          </button>
          <button onClick={() => open("", 15)}>Intelligence Activity →</button>
          <button onClick={() => open("", 16)}>
            LinkedIn · {a.connections || "Import network"} →
          </button>
        </div>
      </div>
      <div className="shortlist">
        {rows
          .filter((o) => o.warm && o.reports.length && !lead(o).paused)
          .sort((x, y) => lead(y).rank - lead(x).rank)
          .slice(0, 3)
          .map((o) => (
            <div key={o.org.id}>
              <button onClick={() => open(o.org.id)}>
                {o.org.data.name}
                <small>{lead(o).action} ↗</small>
              </button>
              <PublicationRecords organisation={o} />
            </div>
          ))}
      </div>
    </section>
  );
}
export function RecordLog({ id, request }: { id: string; request: Request }) {
  const [items, set] = useState<Worklog[]>(),
    [error, E] = useState(false);
  return (
    <details
      className="receipts"
      onToggle={(e) => {
        if (e.currentTarget.open && !items)
          request("?work=" + id)
            .then(set)
            .catch(() => E(true));
      }}
    >
      <summary>Research checks · pages, blockers &amp; Gmail threads</summary>
      {!items && (error ? "Unable to load checks" : "Loading…")}
      {items?.map(({ stream, status, checked, detail: d }) => (
        <div key={stream} className="checklog">
          <strong>
            {stream} ·{" "}
            {stream === "Contacts"
              ? d.enrichmentStatus === "Completed with gaps" &&
                d.peopleFound === 0
                ? "Partially researched"
                : d.enrichmentStatus || "Legacy check"
              : names[status]}
          </strong>{" "}
          {checked && date(checked)}
          <div>
            {d.error || d.note}{" "}
            {d.nameSearch &&
              "Two mailboxes · " +
                d.nameSearch +
                (d.domains ? " · Domain checked" : " · No domain")}{" "}
            {link(d.source, "Source")} {link(d.news, "News page")}
          </div>
          {d.steps?.length ? (
            <p>Website pages checked · {d.steps.join(", ")}</p>
          ) : null}
          {d.fields?.length ? (
            <p>Organisation fields found · {d.fields.join(", ")}</p>
          ) : null}
          {d.profileSearch && <p>LinkedIn · {d.profileSearch}</p>}
          {d.relationshipCheck && <p>{d.relationshipCheck}</p>}
          {d.reportResearch && (
            <p>
              Impact report research ·{" "}
              {names[d.reportResearch as keyof typeof names] ||
                d.reportResearch}
            </p>
          )}
          {d.failures?.map((failure) => (
            <div key={failure.url}>
              {link(failure.url, "Source unavailable")} {failure.reason}
            </div>
          ))}
          {d.pages?.map((s) => (
            <div key={s}>{link(s)}</div>
          ))}
          {d.candidates?.map((s) => (
            <div key={s}>
              {link(s, "Report lead")} {s}
            </div>
          ))}
          {d.references?.map((r) => (
            <details key={r.name}>
              <summary>
                {r.name} · {r.links.length} thread references
              </summary>
              {r.links.map((s, i) => link(s, "Thread " + (i + 1)))}
            </details>
          ))}
        </div>
      ))}
    </details>
  );
}
export function ActivityBoard({
  a,
  rows,
  open,
  ...props
}: Props & { a: Activity } & Omit<ComponentProps<typeof Pipeline>, "rows">) {
  const [selection, S] = useState(""),
    [query, Q] = useState("");
  const people = known(rows),
    reports = rows.flatMap((o) => o.reports),
    direct = rows.filter((o) => o.people.some((p) => channel(o, p).direct));
  const detail: Record<Stream, string> = {
    Gmail:
      a.threads +
      " linked threads · " +
      rows.flatMap((o) =>
        o.people.filter((p) =>
          o.rel.some(
            (r) => r.person === p.id && r.data.type === "Mutual correspondence",
          ),
        ),
      ).length +
      " contacts with exchanges",
    LinkedIn:
      a.connections +
      " imported · " +
      people.filter((x) => linkedin(x.o.rel, x.p.id) === "Connected").length +
      " confirmed now · " +
      people.filter((x) => linkedin(x.o.rel, x.p.id) === "Historical").length +
      " historical matches",
    Contacts:
      direct.length +
      " organisations with direct email · " +
      rows.filter((o) => o.org.data.businessEmail).length +
      " with a general inbox · " +
      (rows.length - direct.length) +
      " direct email gaps",
    Reports:
      reports.length +
      " unique sources · " +
      reports.filter((r) => readyReport(r.data)).length +
      " ready for review · " +
      reports.filter((r) => !verifiedReport(r.data)).length +
      " to verify · " +
      reports.filter((r) => r.data.reviewStatus === "Reviewed").length +
      " reviewed",
    Company:
      rows.filter((o) => o.org.data.directory).length +
      " directory profiles · " +
      props.mission.observations.reduce((n, x) => n + Number(x.n), 0) +
      " imported observations",
    News:
      rows.flatMap((o) =>
        o.children.filter((x) => x.kind === "trigger" && x.data.read === "Yes"),
      ).length +
      " read developments · " +
      rows.filter((o) => o.active.length).length +
      " with active triggers",
  };
  const groups: Record<string, O[]> = {};
  const button = (k: string, label: string, records: O[], style = "") => {
    groups[k] = records;
    return (
      <button
        key={k}
        className={style}
        aria-pressed={selection === k}
        onClick={() => {
          S(k);
          Q("");
          requestAnimationFrame(() =>
            document
              .getElementById("inspect-work")
              ?.scrollIntoView({ block: "start" }),
          );
        }}
      >
        <b>{records.length.toLocaleString("en-GB")}</b> {label}
      </button>
    );
  };
  const levels = [
    "Relationship confirmed",
    "LinkedIn confirmed",
    "Not yet assessed",
    "No relationship found",
    "Research blocked",
  ];
  const item = (stream: Stream, o: O) => {
    if (stream === "Contacts") {
      const progress = a.enrichment?.[o.org.id];
      if (!progress?.status) return "Waiting";
      if (progress.status === "Completed with findings") return "Found";
      if (progress.status === "Completed with gaps") return "Empty";
      if (
        progress.status === "Temporarily blocked" ||
        progress.status.startsWith("Failed")
      )
        return "Blocked";
      return "Partial";
    }
    return a.checks[o.org.id]?.[stream] || "Waiting";
  };
  return (
    <section className="activity">
      <div className="eyeline">
        Research / {rows.length.toLocaleString("en-GB")} organisations
      </div>
      <h2>Intelligence Activity</h2>
      <EnrichmentProgress rows={rows} a={a} />
      <div className="levelbar">
        {levels.map((s, i) =>
          button(
            s,
            s,
            rows.filter(
              (o) => health(o.warm, o.linked, a.checks[o.org.id]) === s,
            ),
            "level" + i,
          ),
        )}
      </div>
      <p>
        Each organisation appears once above. LinkedIn takes precedence. A
        partial search cannot rule out an existing relationship.
      </p>
      <div className="streamgrid">
        {streams.map((s) => {
          const bucket = (k: string) => rows.filter((o) => item(s, o) === k);
          const done = bucket("Found").length + bucket("Empty").length,
            percent = rows.length
              ? Math.round((done * 1000) / rows.length) / 10
              : 0;
          return (
            <article key={s}>
              <div className="line">
                <strong>
                  {
                    {
                      Contacts: "Contact discovery",
                      Reports: "Impact reports",
                      News: "News monitoring",
                      Company: "Company research",
                      Gmail: "Gmail",
                      LinkedIn: "LinkedIn",
                    }[s]
                  }
                </strong>
                <b>{percent}%</b>
              </div>
              <div className="strip">
                {states.map((k) => (
                  <span
                    key={k}
                    className={k}
                    style={{ flex: bucket(k).length }}
                  />
                ))}
              </div>
              <div className="line">
                <span>
                  {bucket("Partial").length + done} checked of {rows.length}
                </span>
                <small>{date(a.last.find((x) => x.stream === s)?.at)}</small>
              </div>
              <div className="breakdown">
                {states.map((k) =>
                  button(s + " · " + names[k], names[k], bucket(k), k),
                )}
              </div>
              <p>{detail[s]}</p>
              {s === "LinkedIn" && (
                <button onClick={() => open("", 16)}>
                  My LinkedIn Network →
                </button>
              )}
              {s === "Contacts" &&
                button(
                  "Direct email missing",
                  "need direct email",
                  rows.filter((o) => !direct.includes(o)),
                )}
            </article>
          );
        })}
      </div>
      <p>
        Completion includes enriched records and completed checks with no result
        in the pages searched. Checked includes partial results. Dates show the
        last completed check. Blocked includes access failures and missing
        websites.
      </p>
      <div id="inspect-work">
        {selection && (
          <>
            <div className="bi-row">
              <h3>
                {selection} · {groups[selection]?.length}
              </h3>
              <input
                placeholder="Filter organisations"
                value={query}
                onChange={(e) => Q(e.target.value)}
              />
              <button onClick={() => S("")}>Close ×</button>
            </div>
            <Pipeline
              key={selection}
              {...props}
              rows={(groups[selection] || []).filter((o) =>
                o.org.data.name.toLowerCase().includes(query.toLowerCase()),
              )}
            />
          </>
        )}
      </div>
      <details open className="receipts">
        <summary>Research log · latest {a.feed.length} events</summary>
        {a.feed.map((f, i) => (
          <div key={i} className="feedline">
            <time>{date(f.at)}</time>
            <button onClick={() => open(f.org)}>{f.name}</button>
            <span>{f.action}</span>
            {link(f.source, "Source")}
          </div>
        ))}
      </details>
    </section>
  );
}
export function PeopleTable({ rows, open }: Props) {
  const [sort, S] = useState("Capital"),
    [reverse, R] = useState(true),
    [filter, F] = useState(""),
    [limit, L] = useState(60);
  const keys = [
    "Person",
    "Organisation",
    "LinkedIn",
    "Email",
    "Capital",
    "Reports",
    "Last contact",
    "Stage",
  ];
  const data = rows
    .flatMap((o) =>
      o.individual.map(({ p, score }) => {
        const event = o.rel.find((r) => r.person === p.id && r.data.thread),
          direct = channel(o, p);
        return {
          p,
          o,
          event,
          direct,
          cells: [
            p.data.name,
            o.org.data.name,
            linkedin(o.rel, p.id),
            direct.label,
            score ?? "—",
            o.reports.length,
            o.rel.find((r) => r.person === p.id && r.data.lastContact)?.data
              .lastContact || "",
            lead(o).stage,
          ],
        };
      }),
    )
    .filter((x) =>
      [...x.cells, x.direct.email, x.p.data.title]
        .join(" ")
        .toLowerCase()
        .includes(filter.toLowerCase()),
    )
    .sort((x, y) => {
      const i = keys.indexOf(sort),
        v = (s: string | number) => (s === "—" ? "" : String(s));
      return (
        (reverse ? -1 : 1) *
        v(x.cells[i]).localeCompare(v(y.cells[i]), "en", { numeric: true })
      );
    });
  return (
    <div className="activity">
      <div className="bi-row">
        <input
          value={filter}
          onChange={(e) => F(e.target.value)}
          placeholder="Find by name, route, stage…"
        />
        {data.length} contacts
      </div>
      <div className="rolodex">
        <table>
          <thead>
            <tr>
              {keys.map((k) => (
                <th key={k}>
                  <button
                    onClick={() => {
                      S(k);
                      R(k === sort ? !reverse : false);
                    }}
                  >
                    {k} {sort === k ? (reverse ? "↓" : "↑") : ""}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.slice(0, limit).map(({ p, o, cells, event, direct }) => (
              <tr key={p.id}>
                {cells.map((v, i) => (
                  <td key={i}>
                    {i === 0 ? (
                      <>
                        <button onClick={() => open(p.id)}>{v}</button>
                        <small>
                          {p.data.title} {p.data.ended && "Former role"}
                        </small>
                      </>
                    ) : i === 1 ? (
                      <button onClick={() => open(o.org.id)}>{v}</button>
                    ) : i === 2 ? (
                      <>
                        <span className={v === "Connected" ? "linked" : ""}>
                          {v}
                        </span>
                        <small>
                          {link(
                            p.data.linkedin ||
                              o.rel.find(
                                (r) => r.person === p.id && r.data.profile,
                              )?.data.profile,
                            "Profile",
                          )}
                        </small>
                      </>
                    ) : i === 3 ? (
                      <>
                        {v}
                        <small>{direct.email}</small>
                      </>
                    ) : i === 6 ? (
                      <>
                        {v || "Unknown"}
                        <small>{link(event?.data.thread, "Thread")}</small>
                      </>
                    ) : (
                      v
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {data.length > limit && (
        <button onClick={() => L(limit + 60)}>More people</button>
      )}
    </div>
  );
}
function Match({
  x,
  rows,
  act,
}: {
  x: Connection;
  rows: O[];
  act: (v: unknown) => void;
}) {
  const [find, F] = useState(
      x.data.company.replace(/\b(limited|ltd|llp|plc)\b/gi, "").trim(),
    ),
    [org, S] = useState(""),
    [person, P] = useState("");
  const d = normal(find);
  const options = rows
    .filter((o) =>
      [o.org.data.name, o.org.data.legalName, o.org.data.tradingName].some(
        (s) =>
          s &&
          d &&
          (normal(s).includes(d) ||
            (normal(s).length > 4 && d.includes(normal(s)))),
      ),
    )
    .slice(0, 25);
  return (
    <details>
      <summary>Review match</summary>
      <input
        value={find}
        placeholder="Search companies"
        onChange={(e) => {
          F(e.target.value);
          S("");
          P("");
        }}
      />
      <select
        value={org}
        onChange={(e) => {
          S(e.target.value);
          P("");
        }}
      >
        <option value="">Select organisation</option>
        {options.map((o) => (
          <option key={o.org.id} value={o.org.id}>
            {o.org.data.name} · {o.org.data.country}
          </option>
        ))}
      </select>
      {org && (
        <>
          <select value={person} onChange={(e) => P(e.target.value)}>
            <option value="">Match by identity or add contact</option>
            {options
              .find((x) => x.org.id === org)
              ?.people.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.data.name}
                </option>
              ))}
          </select>
          <button
            onClick={() => act({ id: x.id, org, person: person || undefined })}
          >
            Confirm match
          </button>
        </>
      )}
    </details>
  );
}
export function Network({
  rows,
  open,
  request,
  refresh,
}: Props & { request: Request; refresh: () => Promise<unknown> }) {
  const [items, I] = useState<Connection[]>([]),
    [notice, N] = useState(""),
    [busy, B] = useState(false),
    [archiveDate, setArchiveDate] = useState(""),
    [filter, F] = useState("All"),
    [find, Q] = useState(""),
    [limit, L] = useState(40);
  async function fetchNetwork() {
    let cursor = "",
      data: Connection[] = [];
    do {
      const r = await request("?network=1&after=" + cursor);
      cursor = r.cursor;
      data = data.concat(r.rows);
    } while (cursor);
    I(data);
  }
  useEffect(() => {
    fetchNetwork().catch((e) => N(e.message));
  }, []);
  async function run(action: () => Promise<void>) {
    B(true);
    N("");
    try {
      await action();
      await Promise.all([fetchNetwork(), refresh()]);
    } catch (e) {
      N(e instanceof Error ? e.message : "Import failed. Retry the same file.");
    } finally {
      B(false);
    }
  }
  const orgs = useMemo(() => new Map(rows.map((o) => [o.org.id, o])), [rows]);
  const data = items.map((x) => {
    const o = x.org ? orgs.get(x.org) : undefined,
      p = o?.people.find((p) => p.id === x.person);
    const labels = [
      "All",
      x.person && x.method !== "Check employer" ? "Matched" : "Needs review",
      x.method === "Check employer" && "Employer conflict",
      !x.person && "Unmatched",
      historicalConnection(x.data) ? "Historical" : "Export",
      o?.org.data.certification === "Certified" && "B Corps",
      o?.ea && "East Africa",
      o?.sw && "South West",
      o?.africa && "UK–Africa",
      decision(x.data.title) && "Leadership roles",
      (x.data.email || (p && channel(o!, p).direct)) && "Email",
      o?.reports.length && "Reports",
      o &&
        p &&
        !lead(o).paused &&
        x.method !== "Check employer" &&
        linkedin(o.rel, p.id) === "Connected" &&
        (decision(x.data.title) || o.reports.length) &&
        "Reconnect",
    ];
    return { x, o, p, labels };
  });
  const visible = data
    .filter(
      (r) =>
        r.labels.includes(filter) &&
        Object.values(r.x.data)
          .join(" ")
          .toLowerCase()
          .includes(find.toLowerCase()),
    )
    .sort((a, b) => (b.o ? lead(b.o).rank : -1) - (a.o ? lead(a.o).rank : -1));
  return (
    <section className="activity">
      <div className="eyeline">Private / Connection evidence</div>
      <h2>My LinkedIn Network</h2>
      <div className="dispatch">
        <div>
          <h3>
            {items.length
              ? items.length.toLocaleString() + " imported connections"
              : "Bring your network into view"}
          </h3>
          <p>
            {items.filter((x) => historicalConnection(x.data)).length}{" "}
            historical records come from dated archives or acceptance emails.
            Confirm current connections with a fresh export. Request your
            connections from{" "}
            <a
              href="https://www.linkedin.com/mypreferences/d/download-my-data"
              target="_blank"
              rel="noreferrer"
            >
              LinkedIn’s data export ↗
            </a>
            . Unzip it and select Connections.csv. Reimport to add new
            connections. Absence from a later file does not remove evidence.
          </p>
        </div>
        <div>
          <label>
            Historical archive date (leave blank for a fresh export)
            <input
              type="date"
              value={archiveDate}
              disabled={busy}
              onChange={(e) => setArchiveDate(e.target.value)}
            />
          </label>
          <label>
            Import {archiveDate ? "historical" : "fresh"} Connections.csv
            <input
              type="file"
              accept=".csv"
              disabled={busy}
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file)
                  void run(async () => {
                    const contacts = readConnections(await file.text());
                    if (!contacts.length) throw Error("No connections found.");
                    let added = 0,
                      matched = 0;
                    for (let i = 0; i < contacts.length; i += 40) {
                      N(
                        "Matching " +
                          (i + 1) +
                          "–" +
                          Math.min(contacts.length, i + 40) +
                          " of " +
                          contacts.length,
                      );
                      const result = await request("", {
                        action: "network",
                        value: {
                          contacts: contacts.slice(i, i + 40),
                          last: i + 40 >= contacts.length,
                          archiveDate: archiveDate || undefined,
                        },
                      });
                      added += result.added;
                      matched += result.matched;
                    }
                    N(added + " added · " + matched + " newly matched");
                  });
              }}
            />
          </label>
        </div>
      </div>
      <p role="status">{notice}</p>
      <div className="levelbar">
        {[
          "All",
          "Matched",
          "Historical",
          "Export",
          "B Corps",
          "East Africa",
          "South West",
          "UK–Africa",
          "Leadership roles",
          "Email",
          "Reports",
          "Reconnect",
          "Needs review",
          "Employer conflict",
          "Unmatched",
        ].map((k) => (
          <button
            key={k}
            aria-pressed={k === filter}
            onClick={() => {
              F(k);
              L(40);
            }}
          >
            <b>{data.filter((v) => v.labels.includes(k)).length}</b>
            {k}
          </button>
        ))}
      </div>
      <p>
        Geography and reports come from matched employers. Leadership roles use
        title keywords. Reconnect ranks current, confirmed contacts by employer
        opportunity. Export emails require verification.
      </p>
      <input
        placeholder="Search name, role, company…"
        value={find}
        onChange={(e) => Q(e.target.value)}
      />
      {items.length > 0 && (
        <div className="rolodex">
          <table>
            <thead>
              <tr>
                {[
                  "Connection",
                  "Employer & role",
                  "Email",
                  "Match",
                  "Opportunity",
                  "Manage",
                ].map((k) => (
                  <th key={k}>{k}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.slice(0, limit).map(({ x, o, p }) => (
                <tr key={x.id}>
                  <td>
                    {p ? (
                      <button onClick={() => open(p.id)}>{x.data.name}</button>
                    ) : (
                      x.data.name
                    )}
                    <small>
                      {link(x.data.url, "LinkedIn")} {x.data.connected}
                      {x.data.archiveDate && (
                        <> · Archive {x.data.archiveDate}</>
                      )}
                      {x.data.notice && (
                        <>
                          {link(x.data.notice, "Notice")} {x.data.observed} ·{" "}
                          {!historicalConnection(x.data)
                            ? "Export checked"
                            : "Historical"}
                        </>
                      )}
                    </small>
                  </td>
                  <td>
                    {x.data.company} · {x.data.title}
                    <small>
                      {x.data.location || o?.org.data.country}{" "}
                      {x.data.industry || o?.org.data.industry}
                    </small>
                  </td>
                  <td>
                    {x.data.email ||
                      (p && channel(o!, p).direct
                        ? channel(o!, p).email
                        : "") ||
                      "Unknown"}
                  </td>
                  <td>
                    {o && x.person && x.method !== "Check employer" ? (
                      <>
                        <button onClick={() => open(o.org.id)}>
                          {o.org.data.name}
                        </button>
                        <small>{x.method}</small>
                      </>
                    ) : (
                      <Match
                        rows={rows}
                        x={x}
                        act={(value) => {
                          if (!busy)
                            void run(async () =>
                              N(
                                (
                                  await request("", {
                                    action: "resolve",
                                    value,
                                  })
                                ).message,
                              ),
                            );
                        }}
                      />
                    )}
                  </td>
                  <td>
                    {o
                      ? o.commercial + " commercial · " + lead(o).action
                      : "Verify employer"}
                  </td>
                  <td>
                    <button
                      disabled={busy}
                      onClick={() => {
                        if (
                          confirm(
                            "Remove this connection and its matching evidence? Employment profiles are retained.",
                          )
                        )
                          void run(async () =>
                            N(
                              (
                                await request("", {
                                  action: "resolve",
                                  value: { id: x.id, remove: true },
                                })
                              ).message,
                            ),
                          );
                      }}
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {visible.length > limit && (
        <button onClick={() => L(limit + 40)}>Load more</button>
      )}
    </section>
  );
}

export function EnrichmentProgress({ rows, a }: { rows: O[]; a: Activity }) {
  const status = (o: O) => a.enrichment?.[o.org.id];
  const completed = (o: O) =>
    status(o)?.status?.startsWith("Completed") || false;
  const today = Date.now() - 86400000;
  const recent = rows.filter(
    (o) => Date.parse(status(o)?.checked || "") >= today,
  ).length;
  const groups: [string, O[]][] = [
    [
      "Africa",
      rows.filter(
        (o) =>
          africa.includes(o.org.data.country) ||
          /^Côte d['’]Ivoire$/i.test(o.org.data.country),
      ),
    ],
    ["South West England", rows.filter((o) => o.sw)],
    ["Newly certified", rows.filter((o) => o.recentlyCertified)],
    [
      "Wider UK",
      rows.filter((o) => o.org.data.country === "United Kingdom" && !o.sw),
    ],
    ["Existing relationships", rows.filter((o) => o.warm || o.linked)],
  ];
  const heads = rows.flatMap((o) =>
    o.people.filter((p) => p.data.relevance === "Decision-maker"),
  );
  const profiles = new Set(
    heads
      .map((p) =>
        p.data.linkedin
          ?.match(/^https:\/\/(?:[a-z]+\.)?linkedin\.com\/in\/([^/?#]+)/i)?.[1]
          ?.toLowerCase(),
      )
      .filter(Boolean),
  );
  return (
    <details className="bi-panel" open>
      <summary>Organisation and contact research</summary>
      <div className="bi-metrics">
        {[
          [rows.length, "Organisations identified"],
          [rows.filter(completed).length, "Contact research completed"],
          [
            rows.filter((o) => !status(o)?.checked && !status(o)?.running)
              .length,
            "Awaiting a first pass",
          ],
          [rows.filter((o) => status(o)?.running).length, "In progress"],
          [
            rows.filter((o) => status(o)?.status === "Partially researched")
              .length,
            "Partially researched",
          ],
          [
            rows.filter((o) => status(o)?.status === "Temporarily blocked")
              .length,
            "Temporarily blocked",
          ],
          [
            rows.filter((o) => status(o)?.status?.startsWith("Failed")).length,
            "Failed · awaiting retry",
          ],
          [recent, "Checked in past 24 hours"],
          [heads.length, "Known decision-makers"],
          [profiles.size, "Direct LinkedIn profiles"],
          [
            new Set(
              heads
                .filter((p) => p.data.emailStatus === "Verified public")
                .map((p) => p.data.email?.toLowerCase())
                .filter(Boolean),
            ).size,
            "Verified public work emails",
          ],
          [
            rows.filter(
              (o) =>
                o.org.data.businessEmail ||
                o.org.data.businessPhone ||
                o.org.data.businessAddress,
            ).length,
            "Organisations with contact details",
          ],
          [
            rows.filter((o) => o.warm || o.linked).length,
            "Organisations with relationship evidence",
          ],
        ].map(([value, label]) => (
          <div key={label}>
            <strong>{value}</strong>
            {label}
          </div>
        ))}
      </div>
      <table>
        <thead>
          <tr>
            <th>Workstream</th>
            <th>Targets</th>
            <th>Completed</th>
            <th>Backlog</th>
          </tr>
        </thead>
        <tbody>
          {groups.map(([name, group]) => {
            const done = group.filter(completed).length;
            return (
              <tr key={name}>
                <th>{name}</th>
                <td>{group.length}</td>
                <td>
                  {done} (
                  {group.length ? Math.round((100 * done) / group.length) : 0}%)
                </td>
                <td>{group.length - done}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {!recent && (
        <p>
          Throughput and completion estimates will be available after the first
          scheduled runs.
        </p>
      )}
    </details>
  );
}
