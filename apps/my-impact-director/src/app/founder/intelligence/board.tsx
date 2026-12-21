"use client";
import { Byoi } from "./byoi";
import { reportTypes, readyReport } from "@/lib/bi/reports";
import { PublicationRecords } from "./reports";
import { Campaign } from "./challenge";
import {
  regions as campaigns,
  regionOf,
  type Region,
} from "@/lib/challenge-regions";
import { invitation, africaInvitation } from "@/lib/challenge";
import { useEffect, useState, useMemo } from "react";
import {
  Brief,
  EnrichmentProgress,
  ActivityBoard,
  Network,
  PeopleTable,
  RecordLog,
} from "./activity";
import type { Activity } from "@/lib/bi/network";
import { privateEvidence, channel, linkedin } from "@/lib/bi/model";
import { Target, Pipeline, Work } from "./mission";
import { lead, missionNote, type Mission } from "@/lib/bi/mission";
import { changes, type Change } from "@/lib/bi/capital";
import { Morning, Discovery, Deck, Health } from "./morning";
import { Overview } from "./overview";
import { Daily } from "./daily";
import Atlas from "./atlas";
import "./explorer.css";
import Papa from "papaparse";
import {
  analyse,
  defaults,
  fields,
  introduction,
  label,
  options,
  links,
  numbers,
  dates,
  usable,
  type Data,
  type Item,
  type Opportunity as O,
} from "@/lib/bi/model";
import { metrics, filters, matches, analytics } from "@/lib/bi/views";
const api = "/api/founder/intelligence";
const tabs = [
  "Mission 50",
  "Today’s Opportunities",
  "Organisations",
  "People",
  "Warm Relationships",
  "UK–Africa Connections",
  "Impact Reports",
  "News & Outreach Triggers",
  "Outreach & Follow-ups",
  "Research Progress",
  "Settings",
  "Intelligence Map",
  "Former B Corps",
  "New B Corps",
  "Saved & dismissed",
  "Intelligence Activity",
  "My LinkedIn Network",
  "Impact Challenges",
  "Overview",
];
type State = {
  activity: Activity;
  mission: Mission;
  history: Change[];
  choices: { org: string; choice: string }[];
  run?: { started: string; status: string; summary: Record<string, number> };
  items: Item[];
  tokens: { label: string; id: string; expires: string }[];
  config: typeof defaults;
  gmail: boolean;
  gmailAddresses: string[];
  gmailReadOnly: boolean;
  send: boolean;
  sender: string;
  companies: boolean;
  sheet?: string;
  sync?: boolean;
};
type Editor = {
  kind: string;
  item?: Item;
  org?: string;
  person?: string;
  data: Data;
};
type History = {
  source: string;
  at: string;
  action: string;
  actor: string;
  fields: string[];
  confidence: number;
};
async function request(path = "", body?: unknown) {
  const res = await fetch(
    api + path,
    body
      ? {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(body),
        }
      : { cache: "no-store" },
  );
  const result = await res.json();
  if (!res.ok) throw Error(result.error || "Could not save");
  return result;
}
const today = () => new Date().toISOString().slice(0, 10);
const show = (v: string) =>
  /^https:\/\//i.test(v) ? (
    <a href={v} target="_blank" rel="noreferrer">
      {URL.canParse(v) ? new URL(v).hostname : "Invalid URL"} →
    </a>
  ) : (
    v
  );
const names: Data = {
  name: "Name or headline",
  type: "Type",
  checked: "B Lab checked",
  score: "B Impact score",
  businessEmail: "General inbox",
  read: "Source read in full",
  permission: "Local law & opt-out checks",
  consent: "Individual consent evidence",
  basis: "Lawful basis & evidence",
  ended: "Employment ended",
  url: "Source URL",
  connection: "Nature of UK–Africa link",
  verified: "Last verified",
  rateToGBP: "GBP per original unit",
  stage: "Relationship stage",
  categories: "Organisation types",
  status: "Research status",
  accounts: "Accounts notes",
  discussion: "Private discussion notes",
  opener: "Verified conversation opener for draft",
  registration: "Registration number",
  period: "Reporting period",
  value: "Commercial potential",
};
function control(
  k: string,
  v: string,
  set: (v: string) => void,
  choices?: string[],
  large = false,
) {
  const props = {
    value: v || "",
    onChange: (e: { target: { value: string } }) => set(e.target.value),
  };
  return (
    <label key={k} className={large ? "wide" : ""}>
      {names[k] || label(k)}
      {choices?.length ? (
        <select {...props}>
          <option value="">—</option>
          {choices.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      ) : large ? (
        <textarea {...props} rows={k === "body" ? 10 : 3} />
      ) : (
        <input
          {...props}
          type={
            dates.includes(k)
              ? "date"
              : numbers.includes(k) ||
                  ["inactiveDays", "minimumScore"].includes(k)
                ? "number"
                : links.includes(k)
                  ? "url"
                  : "text"
          }
          step="any"
        />
      )}
    </label>
  );
}
function download(name: string, rows: object[]) {
  if (!rows.length) throw Error("No matching records to export");
  const columns = [...new Set(rows.flatMap((r) => Object.keys(r)))];
  const blob = new Blob(
    ["\ufeff" + Papa.unparse(rows, { columns, escapeFormulae: true })],
    { type: "text/csv;charset=utf-8" },
  );
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name + "-" + today() + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export default function Board() {
  const [state, set] = useState<State>(),
    [tab, T] = useState(18),
    [profile, P] = useState(""),
    [q, Q] = useState<Data>({}),
    [views, V] = useState<Record<string, Data>>({}),
    [error, E] = useState(""),
    [busy, B] = useState(false),
    [edit, A] = useState<Editor>(),
    [source, S] = useState(""),
    [confidence, C] = useState(100),
    [message, M] = useState(""),
    [history, H] = useState<History[]>([]),
    [dimension, D] = useState("geography"),
    [conf, W] = useState(defaults),
    [limit, L] = useState(30);
  const [sources, sourceSet] = useState<{
    id: string;
    evidence: Item["evidence"];
  }>();
  const [review, reviewDraft] = useState<Item>();
  const [checks, setChecks] = useState<{ email: string; ok: boolean }[]>([]);
  const [region, setRegion] = useState<Region>("uk");
  const [mapArea, setArea] = useState("World");
  async function run(fn: () => Promise<void>) {
    B(true);
    E("");
    M("");
    try {
      await fn();
    } catch (e) {
      E((e as Error).message);
      window.scrollTo(0, 0);
    } finally {
      B(false);
    }
  }
  async function refresh() {
    const s = await request();
    while (s.cursor) {
      const page = await request("?after=" + s.cursor);
      s.items.push(...page.items);
      s.cursor = page.cursor;
    }
    set(s);
    W(s.config);
    return s.history as Change[];
  }
  useEffect(() => {
    void run(async () => {
      await refresh();
      V(JSON.parse(localStorage.getItem("mid-bi-views") || "{}"));
      const tab = new URLSearchParams(location.search).get("view");
      if (tab === "challenge") {
        setRegion(regionOf(new URLSearchParams(location.search).get("region")));
        T(17);
      }
      if (tab === "today") T(1);
      if (tab === "settings") T(10);
      if (tab === "mission") T(0);
      if (tab === "activity") T(15);
      if (tab === "network") T(16);
      P(location.hash.slice(1));
    });
  }, []);
  useEffect(() => {
    if (profile && state)
      request("?sources=" + profile)
        .then((x) => sourceSet({ id: profile, evidence: x?.evidence || {} }))
        .catch((e) => E(e.message));
  }, [profile, state]);
  useEffect(() => {
    H([]);
    if (profile && state)
      request("?history=" + profile)
        .then(H)
        .catch((e) => E(e.message));
  }, [profile, state]);
  const rows = useMemo(() => {
    const groups = new Map<string, Item[]>();
    for (const x of state?.items || [])
      if (x.org) {
        if (!groups.has(x.org)) groups.set(x.org, []);
        groups.get(x.org)!.push(x);
      }
    return (state?.items || [])
      .filter((x) => x.kind === "organisation")
      .map((org) => analyse(org, groups.get(org.id) || [], state?.config))
      .sort((a, b) => Number(b.warm) - Number(a.warm) || b.score - a.score);
  }, [state]);
  const all = state?.items || [],
    find = (id?: string) => all.find((x) => x.id === id);
  const pilot = all.filter(
    (x) => x.kind === "draft" && x.data.campaign === "gbic",
  );
  const cleared =
    pilot.length === 10 &&
    pilot.every((x) => x.data.approved && x.data.stage !== "Draft prepared");
  const selected = find(profile),
    o = rows.find((r) => r.org.id === (selected?.org || profile));
  function open(id = "", next = tab) {
    reviewDraft(undefined);
    P(id);
    T(next);
    A(undefined);
    M("");
    E("");
    L(30);
    window.history.replaceState(
      null,
      "",
      location.pathname +
        (next === 17
          ? "?view=challenge&region=" + region
          : next === 15
            ? "?view=activity"
            : next === 16
              ? "?view=network"
              : next === 0
                ? "?view=mission"
                : next === 1
                  ? "?view=today"
                  : "") +
        (id ? "#" + id : ""),
    );
    window.scrollTo(0, 0);
  }
  function editor(
    kind: string,
    org?: string,
    item?: Item,
    person?: string,
    data: Data = {},
  ) {
    reviewDraft(undefined);
    A({
      kind,
      org,
      item,
      person: item?.person || person,
      data: { ...item?.data, ...data },
    });
    S(
      ["policy", "draft", "relationship", "progress", "review"].includes(kind)
        ? "Founder"
        : "",
    );
    C(100);
    E("");
    window.scrollTo(0, 0);
  }
  function showReview(x: Item) {
    reviewDraft(x);
    M("");
    E("");
    window.scrollTo(0, 0);
  }
  function act(action: string, x?: Item, value?: unknown, after?: string) {
    void run(async () => {
      const res =
        action === "snapshot"
          ? await request("/snapshot", {
              id: x?.id,
              revision: x?.revision,
              consent: value,
            })
          : await request("", {
              action,
              id: x?.id,
              revision: x?.revision,
              value,
            });
      reviewDraft(undefined);
      const latest = await refresh().catch((err) => {
        if (action === "send")
          throw Error(
            "Gmail accepted the message. Refresh the page to see it. Do not resend.",
          );
        throw err;
      });
      const gained = changes(latest)
        .filter(
          (x) =>
            !state?.history.some((y) => y.id === x.id) &&
            x.delta > 0 &&
            x.reason.startsWith("Added"),
        )
        .reduce((s, x) => s + x.delta, 0);
      if (action === "approve") res.message = "Draft approved. Nothing sent.";
      if (gained && action !== "send")
        res.message = "+" + gained + " Relationship Capital";
      A(undefined);
      if (after !== undefined) open(after || res.id || "");
      M(
        res.token
          ? "Copy once and store securely · " + res.token
          : res.message || "Saved",
      );
    });
  }
  const choices = new Map((state?.choices || []).map((x) => [x.org, x.choice]));
  const choose = (id: string, choice: string) =>
    run(async () => {
      await request("", { action: "choose", id, value: choice });
      set((v) =>
        v
          ? {
              ...v,
              choices: [
                ...v.choices.filter((x) => x.org !== id),
                ...(choice === "Open" ? [] : [{ org: id, choice }]),
              ],
            }
          : v,
      );
      M(
        choice === "Open"
          ? "Restored to opportunities"
          : choice + " · View under Saved & dismissed",
      );
    });
  const filtered = useMemo(() => rows.filter((r) => matches(r, q)), [rows, q]),
    stats = metrics(filtered);
  const visible = filtered.filter((r) =>
    [0, 1].includes(tab)
      ? !choices.has(r.org.id) &&
        !r.org.blocked &&
        !lead(r).paused &&
        (!["Former", "Uncertain"].includes(r.org.data.certification) ||
          r.warm ||
          r.due)
      : tab === 12
        ? r.org.data.certification === "Former"
        : tab === 13
          ? r.recentlyCertified
          : tab === 14
            ? choices.has(r.org.id)
            : tab === 4
              ? r.warm
              : tab === 5
                ? r.africa
                : tab === 6
                  ? r.reports.length
                  : tab === 7
                    ? r.children.some((x) => x.kind === "trigger")
                    : tab === 8
                      ? r.due ||
                        r.rel.length ||
                        r.children.some((x) => x.kind === "draft")
                      : true,
  );
  if (tab === 9)
    visible.sort(
      (a, b) =>
        conf.priorities.indexOf(a.priority!) -
        conf.priorities.indexOf(b.priority!),
    );
  function missionIntro(r: O, p: Item) {
    const deal = lead(r);
    return deal.report && deal.reviewed && !deal.paused && !deal.place
      ? missionNote(r, p, deal.report)
      : introduction(r, p);
  }
  function saveDaily(
    kind: string,
    org: string,
    data: Data,
    item?: Item,
    person?: string,
    message?: string,
  ) {
    void run(async () => {
      await request("", {
        action: "save",
        value: {
          kind,
          org,
          data,
          person,
          id: item?.id,
          revision: item?.revision,
          source: "Founder",
          confidence: 100,
          request: crypto.randomUUID(),
        },
      });
      await refresh();
      M(message || "Saved");
    });
  }
  function draft(r: O, p = r.person, initial?: Data) {
    if (p) {
      if (lead(r).paused || p.blocked) {
        E("Outreach is on hold for this contact.");
        return;
      }
      const existing = r.children.find(
        (x) => x.kind === "draft" && x.person === p.id && !x.data.sent,
      );
      if (
        existing &&
        !["Draft prepared", "Approved"].includes(existing.data.stage)
      ) {
        E("Check Gmail before preparing a new message.");
        return;
      }
      if (existing && initial) {
        E(
          "An unsent draft already exists for this contact. Open it before starting a new request.",
        );
        return;
      }
      editor(
        "draft",
        r.org.id,
        existing,
        p.id,
        existing ? {} : initial || missionIntro(r, p),
      );
    }
  }
  function item(x: Item) {
    const d = x.data,
      parent = find(x.org),
      person = find(x.person);
    return (
      <article className="bi-item" key={x.id}>
        <div className="bi-row">
          <small>
            {label(x.kind)} · {x.created.slice(0, 10)}{" "}
            {x.blocked && " · Suppressed"}
          </small>
          {parent && (
            <button onClick={() => open(parent.id)}>
              {parent.data.name} →
            </button>
          )}
        </div>
        <h3>
          {x.kind === "person" ? (
            <button onClick={() => open(x.id)}>{d.name} →</button>
          ) : (
            d.name || d.subject || label(x.kind)
          )}
        </h3>
        {person && (
          <button onClick={() => open(person.id)}>{person.data.name}</button>
        )}
        {x.kind === "person" && (
          <p>
            Relationship capital ·{" "}
            {rows
              .find((r) => r.org.id === x.org)
              ?.individual.find((p) => p.p.id === x.id)?.score ?? "Unknown"}
          </p>
        )}
        {x.kind === "person" && (
          <p>
            LinkedIn ·{" "}
            {linkedin(
              all.filter((y) => y.kind === "relationship"),
              x.id,
            )}
          </p>
        )}
        <dl>
          {Object.entries(d)
            .filter(
              ([k, v]) =>
                v &&
                ![
                  "name",
                  "subject",
                  "identity",
                  "domain",
                  "stagedFields",
                ].includes(k),
            )
            .map(([k, v]) => (
              <div key={k}>
                <dt>{names[k] || label(k)}</dt>
                <dd
                  style={k === "body" ? { whiteSpace: "pre-wrap" } : undefined}
                >
                  {show(v)}
                </dd>
              </div>
            ))}
        </dl>
        <div className="bi-row">
          {(x.kind !== "draft" ||
            ["Draft prepared", "Approved"].includes(d.stage)) && (
            <button onClick={() => editor(x.kind, x.org, x)}>Edit</button>
          )}
          {x.kind === "person" && (
            <>
              <button
                onClick={() =>
                  draft(
                    rows.find((r) => r.org.id === x.org)!,
                    x,
                  )
                }
              >
                Write draft
              </button>
              <button
                onClick={() => editor("relationship", x.org, undefined, x.id)}
              >
                Log relationship
              </button>
              {d.email && state?.gmail && (
                <button onClick={() => act("gmail", x)}>Check Gmail</button>
              )}
            </>
          )}
          {x.kind === "report" && (
            <>
              {readyReport(d) && d.type !== reportTypes[2] && (
                <button onClick={() => act("review", x, {})}>
                  Queue private review
                </button>
              )}
              <a href="/review" target="_blank" rel="noreferrer">
                Review workspace →
              </a>
              <button onClick={() => editor("review", x.org, x)}>
                Link review & notes
              </button>
              {d.reviewId && (
                <a href={"/founder/assessments/" + d.reviewId}>
                  View assessment
                </a>
              )}
            </>
          )}
          {x.kind === "draft" && (
            <>
              {d.stage === "Draft prepared" && (
                <button onClick={() => showReview(x)}>
                  Review for approval
                </button>
              )}
              {d.stage === "Approved" &&
                state?.send &&
                (d.campaign !== "gbic" || cleared) &&
                (d.sender === state.sender ? (
                  <button className="bi-primary" onClick={() => showReview(x)}>
                    Review before sending
                  </button>
                ) : (
                  <small>
                    Edit and save to approve this draft with the current sender.
                  </small>
                ))}
              {d.sent && state?.gmail && (
                <button onClick={() => act("gmail", x)}>Check for reply</button>
              )}
            </>
          )}
          {["person", "organisation"].includes(x.kind) && !x.blocked && (
            <button
              onClick={() =>
                confirm(
                  "Permanently suppress outreach to this " + x.kind + "?",
                ) && act("suppress", x)
              }
            >
              Do not contact
            </button>
          )}
          <button
            className="danger"
            onClick={() =>
              confirm(
                "Delete this record and all dependent entries? Existing suppression hashes remain.",
              ) && act("delete", x, null, x.org || "")
            }
          >
            Delete
          </button>
        </div>
        <details>
          <summary>Sources & confidence</summary>
          <p>
            {x.id} · v{x.revision}
          </p>
          {Object.entries(
            sources?.id === x.id ? sources.evidence : x.evidence,
          ).map(([k, v]) => (
            <p key={k}>
              {label(k)} · {v.confidence}% · {show(v.source)} ·{" "}
              {v.at.slice(0, 10)}
            </p>
          ))}
        </details>
      </article>
    );
  }
  function card(r: O) {
    const { org, person, trigger, latest } = r,
      d = org.data;
    return (
      <article key={"card-" + org.id} className="bi-card">
        <div className="bi-row">
          <small>
            {[
              d.country,
              d.region,
              d.certification === "Certified" ? "B Corp" : "",
              r.warm ? "Warm" : "",
              r.africa ? "UK–Africa" : "",
            ]
              .filter(Boolean)
              .join("  ·  ")}
          </small>
          <b className="bi-score">
            {r.score}
            <span> / 100</span>
          </b>
        </div>
        {choices.has(org.id) && (
          <button onClick={() => choose(org.id, "Open")}>
            {choices.get(org.id)} · Restore →
          </button>
        )}
        <h2>
          <button onClick={() => open(org.id)}>{d.name} →</button>
        </h2>
        {r.reports.length > 0 && (
          <PublicationRecords
            organisation={r}
            act={act}
            editor={editor}
            draft={draft}
          />
        )}
        {person ? (
          <p>
            <button onClick={() => open(person.id)}>{person.data.name}</button>{" "}
            · {person.data.title}
            {person.data.linkedin && (
              <>
                {" "}
                ·{" "}
                <a href={person.data.linkedin} target="_blank" rel="noreferrer">
                  LinkedIn ↗
                </a>
              </>
            )}
            <br />
            {channel(r, person).email} {channel(r, person).label} · LinkedIn{" "}
            {linkedin(r.rel, person.id)}
          </p>
        ) : (
          <p>
            {d.businessEmail
              ? d.businessEmail + " · General inbox"
              : "No verified contact yet"}
          </p>
        )}
        {trigger && (
          <p className="bi-hook">
            <a href={trigger.data.url} target="_blank" rel="noreferrer">
              {trigger.data.name} →
            </a>
            <br />
            {trigger.data.relevance}
          </p>
        )}
        {trigger?.data.opener && (
          <details>
            <summary>Conversation opener</summary>
            <p>{trigger.data.opener}</p>
          </details>
        )}{" "}
        {latest.name && (
          <p>
            {latest.name}{" "}
            {latest.thread && (
              <a href={latest.thread} rel="noreferrer" target="_blank">
                Thread →
              </a>
            )}
          </p>
        )}
        {r.africa && (
          <p>
            {d.africaCountries} · {d.connection}
          </p>
        )}
        <p>
          <strong>
            {r.due ? "Due · " : ""}
            {r.next}
          </strong>
        </p>
        <details>
          <summary>Why this score?</summary>
          {Object.entries(r.factors).map(([k, v]) => (
            <p key={k}>
              <b>
                {label(k)} · {r[k as "relationship" | "commercial" | "timing"]}
                /100 ×{" "}
                {state!.config[k as "relationship" | "commercial" | "timing"]}
              </b>
              <br />
              {Object.entries(v)
                .filter(([, n]) => n)
                .map(([f, n]) => f + " +" + n)
                .join(" · ") || "No evidenced factors"}
            </p>
          ))}
          <p>
            Weighted mean of the three capped scores. Timing declines to expiry.
          </p>
        </details>
        <div className="bi-bars">
          {(["relationship", "commercial", "timing"] as const).map((k) => (
            <div key={k}>
              {label(k)} {r[k]}
              <progress value={r[k]} max={100} />
            </div>
          ))}
        </div>
        <p>
          {r.completeness}% profile fields covered ·{" "}
          {r.ready ? "Permission reviewed" : r.stage}
        </p>
        {tab === 9 && (
          <p>
            {r.priority} · {r.gaps.join(", ") || "Core fields complete"}
          </p>
        )}
        <div className="bi-row">
          <button className="bi-primary" onClick={() => open(org.id)}>
            View profile
          </button>
          {person && !org.blocked && (
            <button onClick={() => draft(r)}>Prepare draft</button>
          )}
        </div>
      </article>
    );
  }
  function form(e: Editor) {
    const { kind, data, item: x } = e,
      review = kind === "review";
    const keys = (
      review
        ? "reportId strengths improvements discussion opener"
        : fields[kind]
    ).split(" ");
    const changes = () =>
      Object.fromEntries(
        keys
          .filter((k) => (data[k] || "") !== (review ? "" : x?.data[k] || ""))
          .map((k) => [k, data[k] || ""]),
      );
    return (
      <form
        className="bi-panel"
        onSubmit={(ev) => {
          ev.preventDefault();
          if (review) {
            act("review", x, changes());
            return;
          }
          if (!Object.keys(changes()).length) {
            E("Make a change first");
            return;
          }
          act(
            "save",
            x,
            {
              kind,
              id: x?.id,
              revision: x?.revision,
              org: e.org,
              person: e.person || undefined,
              data: changes(),
              source,
              confidence,
              request: crypto.randomUUID(),
            },
            tab === 17 && kind === "draft" ? undefined : e.org || x?.id || "",
          );
        }}
      >
        <h2>
          {x ? "Edit" : "New"} {kind} · {find(e.org)?.data.name}
        </h2>
        {kind === "draft" && (
          <p>
            To {find(e.person)?.data.name} ·{" "}
            {x?.data.recipient || find(e.person)?.data.email || "Email needed"}.
            Verify the opening against your sources. Saving removes any previous
            approval. {state?.send ? "" : "Sending is off."}
          </p>
        )}
        {kind === "policy" && (
          <p>
            Record the applicable lawful basis and local marketing checks.
            Individual subscribers require documented consent. Leave permission
            blank until reviewed.
          </p>
        )}
        {kind === "organisation" && state?.companies && data.registration && (
          <button
            type="button"
            onClick={() =>
              run(async () => {
                const r = await request("", {
                  action: "company",
                  value: data.registration,
                });
                A({ ...e, data: { ...data, ...r } });
                S(
                  "https://find-and-update.company-information.service.gov.uk/company/" +
                    data.registration,
                );
              })
            }
          >
            Look up Companies House
          </button>
        )}
        <div className="bi-form">
          {!x && ["trigger", "relationship"].includes(kind) && (
            <label>
              Person
              <select
                value={e.person || ""}
                onChange={(ev) => A({ ...e, person: ev.target.value })}
              >
                <option value="">Organisation</option>
                {all
                  .filter((y) => y.org === e.org && y.kind === "person")
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.data.name}
                    </option>
                  ))}
              </select>
            </label>
          )}
          {review && (
            <label>
              Private founder report
              <select
                value={data.reportId || ""}
                onChange={(ev) =>
                  A({ ...e, data: { ...data, reportId: ev.target.value } })
                }
              >
                <option value="">Select matching report</option>
                {state?.mission.library.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.organisation} · {r.title} · {r.reporting_period}
                  </option>
                ))}
              </select>
            </label>
          )}
          {keys
            .filter((k) => k !== "reportId")
            .map((k) =>
              control(
                k,
                data[k],
                (v) => A({ ...e, data: { ...data, [k]: v } }),
                kind === "report" && k === "type"
                  ? [...reportTypes]
                  : kind === "trigger" && k === "relevance"
                    ? []
                    : kind === "relationship" && k === "type"
                      ? [
                          "Mutual correspondence",
                          "Commitment kept",
                          "Commitment missed",
                          "Collaboration",
                          "Goodwill",
                          "Existing",
                          "Email",
                          "Introduction",
                          "Meeting",
                          "Interest",
                          "Proposal",
                          "Other",
                        ]
                      : options[k]?.split("|").filter(Boolean),
                [
                  "body",
                  "description",
                  "opener",
                  "connection",
                  "discussion",
                  "basis",
                  "improvements",
                  "strengths",
                  "proposition",
                  "subject",
                ].includes(k),
              ),
            )}
          {!review && (
            <>
              <label>
                Evidence source
                <input
                  value={source}
                  onChange={(ev) => S(ev.target.value)}
                  required
                />
              </label>
              <label>
                Confidence %
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={confidence}
                  onChange={(ev) => C(+ev.target.value)}
                />
              </label>
            </>
          )}
        </div>
        <div className="bi-row">
          <button className="bi-primary">Save {kind}</button>
          <button type="button" onClick={() => A(undefined)}>
            Cancel
          </button>
        </div>
      </form>
    );
  }
  function files() {
    const synced = new Date().toISOString();
    return (
      <details className="bi-panel">
        <summary>Private exports & imports</summary>
        {state?.sheet && (
          <div className="bi-row">
            <a
              href={
                "https://docs.google.com/spreadsheets/d/" +
                state.sheet +
                "/edit"
              }
            >
              Private working view →
            </a>
            {state.sync ? (
              <button
                onClick={() =>
                  confirm(
                    "Replace the eight managed tabs from the database?",
                  ) && act("sync")
                }
              >
                Refresh Google Sheets
              </button>
            ) : (
              <small>Snapshot · OAuth required for refresh</small>
            )}
          </div>
        )}
        <p>
          Filtered snapshots for Google Sheets. Replace each tab on refresh.
          Keep files restricted. Private correspondence, drafts and permissions
          are excluded.
        </p>
        <div className="bi-row">
          {[
            "overview",
            "organisation",
            "person",
            "relationship",
            "report",
            "trigger",
            "pipeline",
            "progress",
          ].map((kind) => (
            <button
              key={kind}
              onClick={() =>
                run(async () => {
                  const rows = filtered.flatMap((r) =>
                    [r.org, ...r.children]
                      .filter(
                        (x) =>
                          x.kind === kind &&
                          !privateEvidence(x) &&
                          !(x.person && find(x.person)?.data.privateContact),
                      )
                      .map((x) => ({
                        id: x.id,
                        organisation: r.org.data.name,
                        org: x.org,
                        person: x.person,
                        revision: x.revision,
                        synced,
                        ...(kind === "relationship"
                          ? {
                              stage: x.data.stage,
                              linkedinStatus: x.data.linkedinStatus,
                            }
                          : Object.fromEntries(
                              Object.entries(x.data).filter(([k]) =>
                                fields[kind].split(" ").includes(k),
                              ),
                            )),
                      })),
                  );
                  download(
                    kind,
                    kind === "overview"
                      ? [{ synced, ...stats }]
                      : kind === "pipeline"
                        ? filtered.map((r) => ({
                            synced,
                            id: r.org.id,
                            organisation: r.org.data.name,
                            stage: r.stage,
                            score: r.score,
                            ready: r.ready,
                          }))
                        : rows,
                  );
                })
              }
            >
              {label(kind)} CSV ↓
            </button>
          ))}
        </div>
        <button onClick={() => open("", 16)}>
          Import LinkedIn Connections.csv →
        </button>
        <label>
          Import sourced research JSON array
          <input
            type="file"
            accept=".json"
            onChange={(ev) => {
              const file = ev.target.files?.[0];
              if (file)
                void run(async () => {
                  const batch = JSON.parse(await file.text());
                  if (
                    !Array.isArray(batch) ||
                    !batch.every((v) =>
                      [
                        "organisation",
                        "person",
                        "report",
                        "progress",
                        "trigger",
                      ].includes(v.kind),
                    )
                  )
                    throw Error("Check research format");
                  if (
                    !confirm(
                      "Apply " +
                        batch.length +
                        " research records in sequence?",
                    )
                  )
                    return;
                  let count = 0;
                  try {
                    for (const value of batch) {
                      await request("", { action: "save", value });
                      count++;
                    }
                  } catch (e) {
                    throw Error(
                      "Stopped after " +
                        count +
                        " records. " +
                        (e as Error).message,
                    );
                  } finally {
                    await refresh();
                  }
                  M(count + " records processed");
                });
            }}
          />
        </label>
      </details>
    );
  }
  function settings() {
    const expired = rows.flatMap((r) =>
      r.children.filter(
        (x) =>
          ["person", "relationship", "draft"].includes(x.kind) &&
          (r.policy.retainUntil
            ? r.policy.retainUntil <= today()
            : Date.parse(x.updated) < Date.now() - conf.retention * 86400000),
      ),
    );
    return (
      <>
        <section className="bi-panel">
          <h2>Scoring & research</h2>
          <div className="bi-form">
            {(
              ["relationship", "commercial", "timing", "retention"] as const
            ).map((k) => (
              <label key={k}>
                {k === "retention"
                  ? "Retention review after days"
                  : label(k) + " weight"}
                <input
                  type="number"
                  value={conf[k]}
                  onChange={(ev) => W({ ...conf, [k]: +ev.target.value })}
                />
              </label>
            ))}
          </div>
          {conf.priorities.map((v, i) => (
            <p key={v}>
              {i + 1}. {v}{" "}
              {i > 0 && (
                <button
                  onClick={() => {
                    const a = [...conf.priorities];
                    a.splice(i, 1);
                    a.splice(i - 1, 0, v);
                    W({ ...conf, priorities: a });
                  }}
                >
                  ↑ Move up
                </button>
              )}
            </p>
          ))}
          <button
            className="bi-primary"
            onClick={() => act("settings", undefined, conf)}
          >
            Save settings
          </button>
          <details>
            <summary>Retention review · {expired.length}</summary>
            {expired.map(item)}
          </details>
        </section>
        <section className="bi-panel">
          <h2>Research access</h2>
          <p>
            Keys expire in 90 days. Give each workstream its own key. Agents can
            read public research and add evidence via /api/research.
          </p>
          <button
            onClick={() => {
              const v = prompt("Workstream name");
              if (v) act("key", undefined, v);
            }}
          >
            Issue key
          </button>
          <button
            onClick={() => {
              const v = prompt("Catalogue workstream name (bulk access)");
              if (v) act("catalogueKey", undefined, "Catalogue · " + v);
            }}
          >
            Issue catalogue key
          </button>
          {state?.tokens.map((t) => (
            <p key={t.id}>
              {t.label} · expires {t.expires.slice(0, 10)}{" "}
              <button
                onClick={() =>
                  confirm("Revoke access?") &&
                  act("revoke", { id: t.id } as Item)
                }
              >
                Revoke
              </button>
            </p>
          ))}
        </section>
        <section className="bi-panel">
          <h2>Connections</h2>
          <p>
            Gmail · {state?.gmail ? "Configured" : "Not configured"} · Sending{" "}
            {state?.send ? "enabled with approval" : "off"}
          </p>
          <p>
            Daily discovery checks recent replies from saved contacts in your
            connected My Social Impact and Ideas Shed inboxes.
          </p>
          {state?.send && (
            <>
              <p>
                Manual sending only from {state.sender}. Every message needs
                your approval and a separate Send now click.
              </p>
              <button
                onClick={() =>
                  run(async () => {
                    const result = await request("", {
                      action: "senderHealth",
                    });
                    M(result.message);
                  })
                }
              >
                Check sending permission without sending an email
              </button>
            </>
          )}
          {state?.gmailReadOnly && state.gmail && (
            <>
              <p>
                Read-only searches · {state.gmailAddresses.length} inboxes.
                Contact checks use thread headers and dates.
              </p>
              {state.gmailAddresses.map((email) => (
                <p key={email}>
                  {email} ·{" "}
                  {checks.find((c) => c.email === email)?.ok === true
                    ? "Verified read-only"
                    : checks.find((c) => c.email === email)
                      ? "Check access with Google"
                      : "Awaiting access check"}
                </p>
              ))}
              <button
                className="bi-primary"
                onClick={() =>
                  run(async () => {
                    setChecks([]);
                    const result = await request("", { action: "gmailHealth" });
                    setChecks(result.accounts);
                  })
                }
              >
                Check inbox access without reading messages
              </button>
            </>
          )}
          <p>
            Companies House ·{" "}
            {state?.companies ? "Lookup configured" : "Manual registry links"}
          </p>
          <a href="/founder/people?segment=funders">
            Existing funder directory →
          </a>
        </section>
        {files()}
      </>
    );
  }
  const actions = {
    open,
    act,
    editor,
    draft,
    load: (org: string) => request("?observations=" + org),
    render: item,
  };
  function details(r: O, x: Item) {
    const person = x.kind === "person";
    return (
      <>
        <div className="bi-row">
          <button onClick={() => open(person ? r.org.id : "")}>
            ← {person ? r.org.data.name : tabs[tab]}
          </button>
          {!person && !r.org.blocked && (
            <button onClick={() => act("enrich", r.org)}>
              Research website and decision-makers
            </button>
          )}
          {!person &&
            [
              "person",
              "relationship",
              "trigger",
              "report",
              "progress",
              "policy",
            ].map((k) => (
              <button
                key={k}
                onClick={() =>
                  editor(
                    k,
                    x.id,
                    k === "policy"
                      ? r.children.find((y) => y.kind === k)
                      : undefined,
                  )
                }
              >
                {k === "policy" ? "Proposition & permission" : "+ " + label(k)}
              </button>
            ))}
        </div>
        <p className={r.linked ? "linked" : ""}>
          {person
            ? "LinkedIn · " + linkedin(r.rel, x.id)
            : r.linked
              ? "LinkedIn connection confirmed"
              : "No confirmed LinkedIn connection"}
        </p>
        <RecordLog
          key={
            r.org.id +
            ":" +
            (state?.activity.enrichment?.[r.org.id]?.checked || "")
          }
          id={r.org.id}
          request={request}
        />
        <Health o={r} id={person ? x.id : undefined} />
        {!person && state && (
          <Work o={r} mission={state.mission} actions={actions} />
        )}
        {!person && (
          <details>
            <summary>Opportunity score & reasons</summary>
            {card(r)}
          </details>
        )}
        {item(x)}
        {person &&
          x.data.linkedin &&
          all
            .filter(
              (y) =>
                y.kind === "person" &&
                y.id !== x.id &&
                y.data.linkedin === x.data.linkedin,
            )
            .map((y) => (
              <button key={y.id} onClick={() => open(y.id)}>
                Other role · {find(y.org)?.data.name}
              </button>
            ))}
        {!person && (
          <div className="bi-panel">
            <h3>Suggested proposition</h3>
            <p>{r.proposition}</p>
            <p>
              Employees · {r.size.employees} &nbsp; Turnover · {r.size.turnover}
            </p>
            <p>Research gaps · {r.gaps.join(", ") || "Core fields complete"}</p>
          </div>
        )}
        {[
          "person",
          "relationship",
          "trigger",
          "draft",
          "progress",
          "policy",
        ].map((k) => (
          <div key={k}>
            {r.children
              .filter((y) => y.kind === k && (!person || y.person === x.id))
              .map(item)}
          </div>
        ))}
        <details className="bi-panel">
          <summary>Research history · latest 100</summary>
          {history.map((h, i) => (
            <p key={i}>
              {h.at.slice(0, 10)} · {h.actor} · {h.action} {h.fields.join(", ")}{" "}
              {h.source && show(h.source)} {h.confidence && h.confidence + "%"}
            </p>
          ))}
        </details>
      </>
    );
  }
  function overview() {
    const recent = all.filter(
      (x) => Date.parse(x.created) > Date.now() - 86400000,
    );
    const attention = rows.filter(
      (r) =>
        r.due ||
        r.stage === "Replied" ||
        r.children.some((x) => x.data.blocker),
    );
    return (
      <>
        <div className="bi-metrics">
          {Object.entries(stats)
            .slice(0, 4)
            .map(([k, v]) => (
              <div key={k}>
                <strong>{v}</strong>
                {k}
              </div>
            ))}
        </div>
        <details className="bi-panel">
          <summary>Coverage & commercial outcomes</summary>
          <p>Identified records only. No verified population denominator.</p>
          <div className="bi-metrics">
            {Object.entries(stats)
              .slice(4)
              .map(([k, v]) => (
                <div key={k}>
                  <strong>{v}</strong>
                  {k}
                </div>
              ))}
          </div>
          <h3>Sent cohorts</h3>
          {control("groupBy", dimension, D, [
            "geography",
            "size",
            "seniority",
            "trigger",
            "temperature",
            "proposition",
          ])}
          {analytics(filtered, dimension).map((g) => (
            <p key={g.name}>
              {g.name} · {g.contacted} contacted · {g.response} replied ·{" "}
              {g.meetings} meetings · {g.conversion} customers
            </p>
          ))}
          {!filtered.some((r) => r.children.some((x) => x.data.sent)) && (
            <p>No tracked deliveries yet.</p>
          )}
          {["researchCostGBP", "outreachCostGBP", "revenueGBP"].map((k) => {
            const values = filtered
              .flatMap((r) => r.children.map((x) => x.data[k]))
              .filter(Boolean);
            return (
              <p key={k}>
                {label(k)} ·{" "}
                {values.length
                  ? "£" + values.reduce((s, v) => s + Number(v), 0).toFixed(2)
                  : "Unrecorded"}
              </p>
            );
          })}
        </details>
        <section className="bi-brief">
          <b>Past 24 hours</b> ·{" "}
          {["organisation", "person", "report"]
            .map(
              (k) =>
                recent.filter((x) => x.kind === k).length +
                " new " +
                (k === "person" ? "contacts" : k + "s"),
            )
            .join(" · ")}
          {attention.map((r) => (
            <p key={r.org.id}>
              <button onClick={() => open(r.org.id)}>{r.org.data.name}</button>{" "}
              ·{" "}
              {r.due
                ? "Follow-up due"
                : r.stage === "Replied"
                  ? "Reply to review"
                  : r.children.find((x) => x.data.blocker)?.data.blocker}
            </p>
          ))}
        </section>
      </>
    );
  }
  const listing =
    tab === 3
      ? "person"
      : tab === 6
        ? "report"
        : tab === 7
          ? "trigger"
          : tab === 8
            ? "draft"
            : "";
  const listed = visible.flatMap((r) =>
    listing === "report"
      ? r.reports
      : r.children.filter((y) => y.kind === listing),
  );
  return (
    <main className={tab === 18 && !selected ? "bi bi-home" : "bi"}>
      <header className="terminal">
        <a href="/founder">← Founder Dashboard</a>
        <h1>
          Business Intelligence<span className="cursor">_</span>
        </h1>
        <p>
          {new Date().toLocaleDateString("en-GB", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric",
          })}{" "}
          &nbsp; / &nbsp; Private workspace
        </p>
        <Byoi />
      </header>
      <div className="bi-shell">
        <nav>
          {[
            18, 1, 0, 17, 15, 16, 4, 6, 8, 2, 3, 11, 5, 13, 12, 7, 14, 9, 10,
          ].map((i, position) => (
            <button
              key={i}
              aria-current={tab === i ? "page" : undefined}
              onClick={() => open("", i)}
            >
              <span>{String(position + 1).padStart(2, "0")}</span>
              {tabs[i]}
            </button>
          ))}
          <button
            onClick={() =>
              run(async () => {
                await refresh();
              })
            }
          >
            ↻ Refresh
          </button>
        </nav>
        <section className="bi-main">
          {(error || message || busy) && (
            <p role="status" className="bi-status">
              {error || message || "Updating…"}
            </p>
          )}
          <fieldset disabled={busy}>
            {review && state ? (
              <section className="bi-panel" aria-label="Email review">
                <h2>
                  {review.data.stage === "Approved"
                    ? "Final email review"
                    : "Review your draft"}
                </h2>
                <p>
                  From <strong>{state.sender}</strong>
                </p>
                <p>
                  To{" "}
                  <strong>
                    {review.data.recipient || "No verified recipient"}
                  </strong>
                </p>
                <h3>{review.data.subject}</h3>
                <p style={{ whiteSpace: "pre-wrap" }}>{review.data.body}</p>
                <p>
                  {review.data.stage === "Approved"
                    ? "Sending will deliver this single email immediately."
                    : "Approval saves this version. It does not send anything."}
                </p>
                <div className="bi-row">
                  <button onClick={() => reviewDraft(undefined)}>
                    Close without sending
                  </button>
                  <button onClick={() => editor("draft", review.org, review)}>
                    Edit draft
                  </button>
                  {review.data.stage === "Draft prepared" ? (
                    <button
                      className="bi-primary"
                      onClick={() => act("approve", review)}
                    >
                      Approve without sending
                    </button>
                  ) : (
                    state.send &&
                    review.data.sender === state.sender && (
                      <button
                        className="bi-primary"
                        disabled={busy}
                        onClick={() => {
                          reviewDraft(undefined);
                          act("send", review, {
                            confirm: "Send this email now",
                            sender: review.data.sender,
                            recipient: review.data.recipient,
                            subject: review.data.subject,
                            body: review.data.body,
                          });
                        }}
                      >
                        Send now to {review.data.recipient}
                      </button>
                    )
                  )}
                </div>
              </section>
            ) : edit ? (
              form(edit)
            ) : !state ? (
              <p>Loading private workspace…</p>
            ) : o && selected ? (
              details(o, selected)
            ) : tab === 18 ? (
              <Overview
                rows={rows}
                history={state.history}
                activity={state.activity}
                places={state.mission.places}
                choices={choices}
                today={today()}
                open={open}
              />
            ) : tab === 17 ? (
              <Campaign
                key={region}
                region={region}
                rows={rows}
                request={request}
                render={item}
                update={(value) => act("challenge", undefined, value)}
                prepare={(org, p, intro) =>
                  editor("draft", org.id, undefined, p.id, {
                    subject: campaigns[region].name,
                    body:
                      intro +
                      "\n\n" +
                      (region === "uk" ? invitation : africaInvitation),
                  })
                }
              />
            ) : tab === 15 ? (
              <ActivityBoard
                rows={rows}
                a={state.activity}
                open={open}
                mission={state.mission}
                actions={actions}
                limit={limit}
                more={() => L(limit + 30)}
              />
            ) : tab === 16 ? (
              <Network
                rows={rows}
                open={open}
                refresh={refresh}
                request={request}
              />
            ) : tab === 10 ? (
              settings()
            ) : (
              <>
                {tab === 0 && (
                  <>
                    <Target
                      mission={state.mission}
                      rows={rows}
                      actions={actions}
                    />
                    <Brief rows={rows} open={open} a={state.activity} />
                    <details className="receipts">
                      <summary>
                        Relationship capital ·{" "}
                        {rows
                          .flatMap((o) => o.individual)
                          .reduce((sum, p) => sum + (p.score || 0), 0)}{" "}
                        points · Open daily briefing
                      </summary>
                      <Morning
                        rows={rows}
                        history={state.history}
                        open={open}
                        go={(t) => open("", t)}
                      />
                    </details>
                  </>
                )}
                {tab === 1 && (
                  <Daily
                    rows={rows}
                    places={state.mission.places}
                    choices={choices}
                    today={today()}
                    matchesView={(o) => matches(o, q)}
                    open={open}
                    draft={draft}
                    save={saveDaily}
                    approve={(item) => act("approve", item)}
                    reviewSend={
                      state.send
                        ? (draft) => {
                            if (draft.data.sender !== state.sender)
                              return editor("draft", draft.org, draft);
                            showReview(draft);
                          }
                        : undefined
                    }
                  />
                )}
                <div className="bi-row mission">
                  <h2>
                    {tab === 0
                      ? "Commercial pipeline"
                      : tab === 1
                        ? "Filter the daily queue"
                        : tabs[tab]}
                  </h2>
                  <button
                    className="bi-primary"
                    onClick={() => editor("organisation")}
                  >
                    + Organisation
                  </button>
                </div>
                <div className="bi-search">
                  <input
                    aria-label="Search intelligence"
                    placeholder="Search organisations, people and research"
                    value={q.search || ""}
                    onChange={(ev) => Q({ ...q, search: ev.target.value })}
                  />
                  <select
                    aria-label="Saved views"
                    value=""
                    onChange={(ev) => Q(views[ev.target.value] || {})}
                  >
                    <option value="">Saved views</option>
                    {Object.keys(views).map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                  <button onClick={() => Q({})}>Clear</button>
                </div>
                <details className="bi-panel">
                  <summary>
                    Filters · {Object.values(q).filter(Boolean).length} active
                  </summary>
                  <div className="bi-form">
                    {Object.entries(filters).map(([k, v]) =>
                      control(k, q[k], (s) => Q({ ...q, [k]: s }), v),
                    )}
                  </div>
                  <button
                    onClick={() => {
                      const v = prompt("Save on this device as");
                      if (v) {
                        const next = { ...views, [v]: q };
                        V(next);
                        localStorage.setItem(
                          "mid-bi-views",
                          JSON.stringify(next),
                        );
                      }
                    }}
                  >
                    Save view
                  </button>
                </details>
                {tab === 11 && (
                  <>
                    <Atlas
                      full={tab === 11}
                      initial={tab === 11 ? mapArea : "World"}
                      rows={filtered}
                      open={open}
                    />
                    <Discovery
                      rows={rows}
                      zoom={(k) => {
                        setArea(k);
                        open("", 11);
                      }}
                    />
                  </>
                )}
                {tab === 12 && (
                  <p>
                    Formerly certified in B Lab’s data. Check the latest
                    evidence before asking what changed. A listing alone does
                    not explain the decision.
                  </p>
                )}
                {tab === 13 && (
                  <p>
                    First certified within the past 30 days. Verify the B Lab
                    profile and personalise each congratulations note.
                  </p>
                )}
                {tab === 6 && (
                  <div className="bi-metrics">
                    {[
                      "Verified dedicated reports · organisations",
                      "Unique impact reports",
                      "Digital impact reports",
                      "Other impact-related publications",
                      "Ready for review",
                      "Reviewed",
                      "Sources to verify",
                      "Qualified report opportunities",
                    ].map((name) => (
                      <div key={name}>
                        <strong>{stats[name]}</strong>
                        {name}
                      </div>
                    ))}
                  </div>
                )}
                {tab === 9 && (
                  <EnrichmentProgress rows={rows} a={state.activity} />
                )}
                {tab === 9 && (
                  <div className="bi-panel">
                    Monday · 05:30 UTC · B Lab public data
                    <p>
                      {state.run
                        ? state.run.started.slice(0, 10) +
                          " · " +
                          state.run.status +
                          " · " +
                          Object.entries(state.run.summary)
                            .map(([k, v]) => label(k) + " " + v)
                            .join(" · ")
                        : "First scheduled check pending"}
                    </p>
                  </div>
                )}
                {[12, 13, 14].includes(tab) && (
                  <>
                    <h3>
                      {tabs[tab]} · {visible.length}
                    </h3>
                    <Deck
                      key={tab}
                      rows={visible}
                      choices={choices}
                      choose={choose}
                      open={open}
                      draft={draft}
                    />
                  </>
                )}
                {[0, 2, 4, 5, 6, 8, 9, 12, 13, 14].includes(tab) && (
                  <Pipeline
                    key={tab}
                    rows={
                      tab === 0
                        ? filtered.filter(
                            (x) => choices.get(x.org.id) !== "Dismissed",
                          )
                        : visible
                    }
                    mission={state.mission}
                    actions={actions}
                    limit={limit}
                    more={() => L(limit + 30)}
                  />
                )}
                {tab === 0 && (
                  <details className="bi-panel">
                    <summary>Detailed metrics & activity</summary>
                    {overview()}
                  </details>
                )}
                {tab === 9 && (
                  <>
                    {files()}
                    <p>
                      Ordered by research priority. Add progress notes and
                      blockers from each organisation.
                    </p>
                    {visible
                      .flatMap((r) =>
                        r.children.filter((x) => x.kind === "progress"),
                      )
                      .map(item)}
                  </>
                )}
                {tab === 8 && (
                  <>
                    <p>
                      Sending{" "}
                      {state.send
                        ? "requires explicit approval"
                        : "is disabled"}
                      . Follow-ups are reminders only.
                    </p>
                  </>
                )}
                {tab === 3 && <PeopleTable rows={visible} open={open} />}
                {listing && tab !== 3 && tab !== 6 && (
                  <>
                    <div className="bi-grid">
                      {listing
                        ? listed.slice(0, limit).map(item)
                        : visible.slice(0, tab < 2 ? 10 : limit).map(card)}
                    </div>
                    {!(listing ? listed.length : visible.length) && (
                      <p className="bi-panel">
                        No matching {listing || "organisation"} records. Open an
                        organisation to add people, reports and research.
                      </p>
                    )}
                    {tab >= 2 &&
                      (listing ? listed.length : visible.length) > limit && (
                        <button onClick={() => L(limit + 30)}>Show more</button>
                      )}
                  </>
                )}
              </>
            )}
          </fieldset>
        </section>
      </div>
    </main>
  );
}
