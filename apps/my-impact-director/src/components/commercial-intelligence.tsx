"use client";
import { useEffect, useState } from "react";
import { api } from "./session";
import type { commercialIntelligence } from "@/lib/commercial-intelligence";
import {
  assessmentTierNames,
  plannedDigitalPrices,
  assessmentPrices,
  type AssessmentTier,
} from "@/lib/assessment-pricing";
import { money } from "@/lib/review-offers";
import {
  placementNames,
  commercialPlacements,
} from "@/lib/commercial-placements";
import { frameworkNames, type Framework } from "@/lib/rubric";
type Data = Awaited<ReturnType<typeof commercialIntelligence>>;
type Row = Data["summary"];
const n = (r: Row, k: string) => Number(r[k] ?? 0);
const pct = (a: number, b: number) =>
  b ? ((100 * a) / b).toFixed(1) + "%" : "—";
const cash = (r: Row, k: string) => money(n(r, k));
const hypotheses = [
  [
    "baseline",
    "Offer beside the assessment",
    "Visible prices and source-linked examples will help readers choose a paid review.",
    "Completed free reviews → paid",
  ],
  [
    "headline",
    "Headline",
    "A question about evidence will prompt more readers to explore a review.",
    "Offer → selection",
  ],
  [
    "cta",
    "Purchase language",
    "Showing the additional amount on the button will increase checkout starts.",
    "Selection → checkout",
  ],
  [
    "hierarchy",
    "Digital product hierarchy",
    "Giving Ultimate greater prominence will change the digital purchase mix.",
    "Ultimate share of purchases",
  ],
  [
    "personalisation",
    "Personalised findings",
    "Linking a review to a real finding will help readers assess its relevance.",
    "Insight placement → purchase",
  ],
  [
    "mobile",
    "Mobile reading control",
    "A discreet reading control will make an upgrade easier to find.",
    "Mobile selection → checkout",
  ],
  [
    "human",
    "Professional judgement",
    "Clear preparation and meeting terms will improve booking completion.",
    "Confirmed consultations",
  ],
] as const;
function Roadmap({ records }: { records: Data["roadmap"] }) {
  const [message, setMessage] = useState("");
  return (
    <section>
      <h3>Growth &amp; Conversion Roadmap</h3>
      <p>
        The current design establishes a baseline. Record one change and its
        decision at a time.
      </p>
      {hypotheses.map(([id, title, hypothesis, metric]) => {
        const row = records.find((r) => r.resource_id === id)?.metadata;
        return (
          <details key={id}>
            <summary>
              {title} ·{" "}
              {row?.status || (id === "baseline" ? "Running" : "Planned")}
            </summary>
            <p>{hypothesis}</p>
            <p>Measure · {metric}</p>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const form = new FormData(e.currentTarget);
                try {
                  await api("/api/founder/commercial", {
                    method: "POST",
                    headers: { "content-type": "application/json" },
                    body: JSON.stringify({ id, ...Object.fromEntries(form) }),
                  });
                  setMessage(title + " saved.");
                  window.dispatchEvent(new Event("commercial-roadmap-update"));
                } catch {
                  setMessage("Could not save. Please retry.");
                }
              }}
            >
              <label>
                Status{" "}
                <select
                  name="status"
                  defaultValue={
                    row?.status || (id === "baseline" ? "Running" : "Planned")
                  }
                >
                  {["Planned", "Running", "Completed", "Paused"].map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </label>
              <label>
                Start date{" "}
                <input
                  type="date"
                  name="start"
                  defaultValue={
                    row?.start || (id === "baseline" ? "2026-12-03" : "")
                  }
                />
              </label>
              <label>
                Results{" "}
                <textarea
                  name="result"
                  maxLength={800}
                  defaultValue={row?.result}
                />
              </label>
              <label>
                Decision{" "}
                <textarea
                  name="decision"
                  maxLength={500}
                  defaultValue={row?.decision}
                />
              </label>
              <button className="button secondary">Save experiment</button>
            </form>
          </details>
        );
      })}
      <p role="status">{message}</p>
    </section>
  );
}
function Grid({ rows }: { rows: [string, string][] }) {
  return (
    <dl className="commercial-metrics">
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
function Table({
  heads,
  rows,
}: {
  heads: string[];
  rows: (string | number)[][];
}) {
  return (
    <div className="commercial-table">
      <table>
        <thead>
          <tr>
            {heads.map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((v, j) =>
                j === 0 ? (
                  <th scope="row" key={j}>
                    {v}
                  </th>
                ) : (
                  <td key={j}>{v}</td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
export function CommercialIntelligence({ refresh }: { refresh: number }) {
  const [period, setPeriod] = useState("30"),
    [start, setStart] = useState(""),
    [end, setEnd] = useState(""),
    [data, setData] = useState<Data>(),
    [error, setError] = useState(""),
    [revision, setRevision] = useState(0),
    [fx, setFx] = useState("0.80");
  useEffect(() => {
    const fn = () => setRevision((n) => n + 1);
    window.addEventListener("commercial-roadmap-update", fn);
    return () => window.removeEventListener("commercial-roadmap-update", fn);
  }, []);
  useEffect(() => {
    let active = true;
    setData(undefined);
    setError("");
    if (period === "custom" && (!start || !end)) return;
    api(
      "/api/founder/commercial?" + new URLSearchParams({ period, start, end }),
    )
      .then((r) => {
        if (active) setData(r);
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [period, start, end, refresh, revision]);
  const s = data?.summary;
  const steps = [
    ["completed", "Free assessment complete"],
    ["viewed", "Results viewed"],
    ["offered", "Upgrade shown"],
    ["clicked", "Level selected / CTA clicked"],
    ["initiated", "Checkout initiated"],
    ["paid", "Payment confirmed"],
    ["fulfilled", "Assessment fulfilled"],
  ];
  const rates = data
    ? steps
        .slice(1)
        .map(([key, label], i) => ({
          label,
          drop: n(data.funnel, steps[i][0]) - n(data.funnel, key),
        }))
        .sort((a, b) => b.drop - a.drop)
    : [];
  return (
    <div className="commercial-dashboard">
      <label>
        Reporting period{" "}
        <select value={period} onChange={(e) => setPeriod(e.target.value)}>
          {[
            ["today", "Today"],
            ["week", "Last seven days"],
            ["30", "Last 30 days"],
            ["month", "This month"],
            ["all", "All time"],
            ["custom", "Custom date range"],
          ].map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </label>
      {period === "custom" && (
        <>
          <label>
            From{" "}
            <input
              type="date"
              value={start}
              onChange={(e) => setStart(e.target.value)}
            />
          </label>
          <label>
            Through{" "}
            <input
              type="date"
              value={end}
              min={start}
              onChange={(e) => setEnd(e.target.value)}
            />
          </label>
        </>
      )}
      {error && <p role="alert">{error}</p>}
      {!data && !error && (
        <p role="status">
          {period === "custom" && (!start || !end)
            ? "Choose both dates."
            : "Loading commercial figures…"}
        </p>
      )}
      {data && s && (
        <>
          <section>
            <h3>Revenue from assessments and consultations</h3>
            <p>
              Verified customers · GBP · Kampala dates. Receipts are grouped by
              payment date and reflect confirmed refunds and disputed amounts
              recorded to date.
            </p>
            <Grid
              rows={[
                ["All-time net receipts", cash(s, "total")],
                ["Today", cash(s, "today")],
                ["This week", cash(s, "week")],
                ["This month", cash(s, "month")],
              ]}
            />
            <h4>Selected period</h4>
            <Grid
              rows={[
                ["Gross cash collected", cash(s, "gross")],
                ["Net receipts", cash(s, "retained")],
                ["Confirmed refunds", cash(s, "refunds")],
                ["Disputed funds held", cash(s, "disputed")],
                ["Paying customers", String(s.buyers)],
                ["Completed free assessments", String(s.completed)],
                [
                  "Free-to-paid conversion",
                  pct(n(s, "converted"), n(s, "people")),
                ],
                [
                  "Net receipts / paying customer",
                  n(s, "buyers")
                    ? money(n(s, "retained") / n(s, "buyers"))
                    : "—",
                ],
                [
                  "Net receipts / free assessment",
                  n(s, "completed")
                    ? money(n(s, "retained") / n(s, "completed"))
                    : "—",
                ],
                ["Confirmed consultations", String(s.bookings)],
                ["Scheduled consultation balances", cash(s, "balances")],
              ]}
            />
            <p>
              Conversion counts free-review customers who made a retained
              purchase after completion in this period. Cash includes deposits
              received. MooBooks holds the collection status for scheduled
              balances.
            </p>
          </section>
          <section>
            <h3>From free review to fulfilment</h3>
            <p>
              The first stage counts customer accounts with a newly tracked
              completion or a saved assessment reopened during the period. Each
              later stage follows the same assessment and viewing visit through
              the end date. {data.funnel.cohort_reports} uploads ·{" "}
              {data.funnel.cohort_assessments} framework assessments.{" "}
              {data.first
                ? "First recorded customer view: " +
                  new Date(String(data.first)).toLocaleDateString("en-GB", {
                    timeZone: "Africa/Kampala",
                  }) +
                  "."
                : "Awaiting the first recorded customer view."}{" "}
              Earlier views and clicks are unavailable.
            </p>
            <p>
              Across new and returning reports during the period:{" "}
              {data.funnel.all_viewers} viewers and {data.funnel.all_visits}{" "}
              viewing visits.
            </p>
            <ol className="commercial-stages">
              {steps.map(([key, label], i) => (
                <li key={key}>
                  <span>{label}</span>
                  <b>{n(data.funnel, key)}</b>
                  <small>
                    {i
                      ? pct(
                          n(data.funnel, key),
                          n(data.funnel, steps[i - 1][0]),
                        ) + " of prior stage"
                      : "Starting cohort"}
                  </small>
                </li>
              ))}
            </ol>
            {rates[0]?.drop > 0 && (
              <p>
                Largest measured drop · {rates[0].drop} fewer accounts reached “
                {rates[0].label}”.
              </p>
            )}
          </section>
          <section>
            <h3>Sales by intelligence level</h3>
            <Table
              heads={[
                "Level",
                "Initial purchases",
                "Subsequent upgrades",
                "Credit applied",
                "Net cash",
              ]}
              rows={(["advanced", "ultimate", "human"] as AssessmentTier[]).map(
                (t) => {
                  const r = data.tiers.find((x) => x.tier === t) || {};
                  return [
                    assessmentTierNames[t],
                    n(r, "orders") - n(r, "upgrades"),
                    n(r, "upgrades"),
                    cash(r, "credits"),
                    cash(r, "cash"),
                  ];
                },
              )}
            />
            <p>
              {s.enquiries} professional services enquiries. Confirmed
              professional services revenue is unavailable here.
            </p>
          </section>
          <section>
            <h3>Performance by framework</h3>
            <Table
              heads={[
                "Framework",
                "Free assessments",
                "Viewers",
                "Conversion",
                "Purchases",
                "Net cash",
              ]}
              rows={data.frameworks.map((r) => [
                frameworkNames[r.framework as Framework],
                n(r, "assessments"),
                n(r, "viewers"),
                pct(n(r, "converted"), n(r, "people")),
                n(r, "purchases"),
                cash(r, "cash"),
              ])}
            />
          </section>
          <section>
            <h3>Where customers chose to upgrade</h3>
            <p>
              Each order keeps its first recorded checkout placement. Entry
              source shows how the customer reached the report. Each view of the
              figures describes the same sales.
            </p>
            {(["placements", "entries"] as const).map((k) => (
              <details key={k} open={k === "placements"}>
                <summary>
                  {k === "placements"
                    ? "Purchase control"
                    : "Report entry source"}
                </summary>
                <Table
                  heads={[
                    "Source",
                    "Visits selecting a level",
                    "Orders",
                    "Net cash",
                  ]}
                  rows={commercialPlacements.map((key) => {
                    const r = data[k].find((x) => x.source === key) || {};
                    return [
                      placementNames[key],
                      n(r, "clicks"),
                      n(r, "orders"),
                      cash(r, "cash"),
                    ];
                  })}
                />
              </details>
            ))}
          </section>
          <section>
            <h3>Cost and contribution</h3>
            <label>
              Planning GBP per USD{" "}
              <input
                type="number"
                min="0.001"
                step=".01"
                value={fx}
                onChange={(e) => setFx(e.target.value)}
              />
            </label>
            <Grid
              rows={[
                [
                  "Stripe fees",
                  n(s, "missing_fees") ? "Incomplete" : cash(s, "fees"),
                ],
                [
                  "Recorded AI costs (USD)",
                  s.ai == null ? "Unavailable" : "$" + n(s, "ai").toFixed(2),
                ],
                [
                  "Estimated contribution",
                  n(s, "missing_fees") +
                    n(s, "missing_costs") +
                    n(s, "uncovered") +
                    n(s, "uncovered_paid") ||
                  s.ai == null ||
                  !(Number(fx) > 0)
                    ? "Unavailable"
                    : money(
                        n(s, "retained") -
                          n(s, "fees") -
                          100 * n(s, "ai") * Number(fx),
                      ),
                ],
              ]}
            />
            <p>
              Net receipts less recorded payment fees and AI costs incurred in
              the period. Staff time, overheads and tax are outside this
              estimate.
            </p>
          </section>
          <section>
            <h3>Founding offers</h3>
            {data.offers.map((p) => {
              const now = Date.now();
              const left =
                p.max_redemptions === null
                  ? null
                  : Math.max(0, p.max_redemptions - p.redeemed - p.reserved);
              const active =
                p.active &&
                Date.parse(String(p.starts_at)) <= now &&
                (!p.ends_at ||
                  Date.parse(String(p.ends_at)) > now + 31 * 60000) &&
                left !== 0;
              return (
                <p key={p.code}>
                  <strong>
                    Human Intelligence · {active ? "Open" : "Closed"} ·{" "}
                    {money(assessmentPrices.human - p.discount_pence)}
                  </strong>{" "}
                  · standard {money(assessmentPrices.human)}.{" "}
                  {p.eligibility === "first_human_purchase"
                    ? "First eligible Human Intelligence purchase."
                    : "Eligible code holders."}{" "}
                  {p.redeemed} used · {p.reserved} reserved ·{" "}
                  {left ?? "Unlimited"} remaining.
                </p>
              );
            })}
            {!data.offers.length && (
              <p>No founding consultation offer is configured.</p>
            )}
            <p>
              Planned digital founding rates are{" "}
              {money(plannedDigitalPrices.advanced)} for Advanced and{" "}
              {money(plannedDigitalPrices.ultimate)} for Ultimate. Both are
              unopened. Current Advanced and Ultimate prices are{" "}
              {money(assessmentPrices.advanced)} and{" "}
              {money(assessmentPrices.ultimate)}.
            </p>
          </section>
          <Roadmap records={data.roadmap} />
        </>
      )}
    </div>
  );
}
