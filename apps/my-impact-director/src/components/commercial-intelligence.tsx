"use client";
import { useEffect, useState } from "react";
import { CommercialPolicyControls } from "./commercial-policy-controls";
import { HumanReviewQueue } from "./human-review-operations";
import { api } from "./session";
import type { commercialIntelligence } from "@/lib/commercial-intelligence";
import {
  assessmentTierNames,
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
  b
    ? a > 0 && (100 * a) / b < 0.1
      ? "<0.1%"
      : ((100 * a) / b).toFixed(1) + "%"
    : "—";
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
  [
    "suggested-prices",
    "Suggested prices",
    "Compare chosen and suggested prices after enough confirmed payments.",
    "Retained revenue per completed snapshot",
  ],
  [
    "contribution-prompt",
    "Voluntary contribution prompt",
    "Test whether explaining what contributions fund changes participation.",
    "Contributors per completing customer",
  ],
  [
    "free-perspective",
    "Choice of free perspective",
    "Compare the two entry perspectives over the same follow-up window.",
    "Conversion and revenue per completed snapshot",
  ],
  [
    "account-creation",
    "Account creation messaging",
    "Evaluate when customers understand the value of saving a snapshot.",
    "Verified registrations and completed snapshots",
  ],
  [
    "cost-evidence",
    "Reconcile delivery costs",
    "Record actual processing fees, staff time and attributable operating costs to replace estimated or missing inputs.",
    "Unpriced receipts and completed reviews without costs",
  ],
  [
    "sponsorship",
    "Sponsored access",
    "Explore access funded by foundations, corporate partners, B Corp networks and sector organisations.",
    "Document interested partners, terms and confirmed sponsored reviews",
  ],
] as const;
function Roadmap({ records }: { records: Data["roadmap"] }) {
  const [message, setMessage] = useState("");
  return (
    <section>
      <h3>Growth &amp; Conversion Roadmap</h3>
      <p>
        The current design establishes a baseline. Record one change and its
        decision at a time. Small differences and incomplete follow-up are
        insufficient evidence of a winning variant.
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
function Sustainability({
  data,
  fx,
  setFx,
}: {
  data: Data;
  fx: string;
  setFx: (v: string) => void;
}) {
  const [acquisitionSpend, setAcquisitionSpend] = useState("");
  const [hostingSpend, setHostingSpend] = useState("");
  const [otherSpend, setOtherSpend] = useState("");
  const {
    products,
    days,
    journey,
    platforms,
    totals: t,
    perspectives,
    acquisition: a,
    generation,
    mix,
    humanEstimate,
  } = data.sustainability;
  const exchange = Number(fx);
  const usd = (amount: Row[string]) =>
    amount == null ? "Unknown" : "$" + Number(amount).toFixed(2);
  const labour = (r: Row) =>
    n(r, "human_unpriced") && humanEstimate === null
      ? null
      : n(r, "human_unpriced") * (humanEstimate ?? 0);
  const possibleLabour = labour(t);
  const missingFees = n(t, "missing_fees");
  const { feeFixed, feeBps } = data.sustainability;
  const feeEstimate =
    missingFees === 0
      ? 0
      : feeFixed !== null && feeBps !== null
        ? feeFixed * missingFees + (n(t, "missing_fee_gross") * feeBps) / 10000
        : null;
  const direct =
    t.ai === null ||
    !(exchange > 0) ||
    possibleLabour === null ||
    feeEstimate === null ||
    n(t, "missing_ai") + n(t, "uncovered_free") + n(t, "uncovered_paid")
      ? null
      : n(t, "ai") * 100 * exchange +
        n(t, "fees") +
        n(t, "human_actual") +
        possibleLabour +
        feeEstimate;
  const margin = direct === null ? null : n(t, "cash") - direct;
  const userCount = n(a, "completers");
  const all = mix.find((r) => r.product === "all") || {};
  const productMix = mix.filter((r) => r.product !== "all");
  const paidMargin = productMix.reduce(
    (sum, r) =>
      sum +
      n(r, "cash") -
      n(r, "fees") -
      n(r, "labour") -
      (labour(r) ?? 0) -
      100 * exchange * n(r, "ai"),
    0,
  );
  const avgPaidMargin = n(all, "buyers") ? paidMargin / n(all, "buyers") : null;
  const freeSpend =
    perspectives.reduce((sum, r) => sum + n(r, "usd"), 0) * 100 * exchange;
  const observedMix =
    userCount > 0 &&
    exchange > 0 &&
    perspectives.every((r) => !n(r, "missing")) &&
    productMix.every((r) => !n(r, "unknown") && labour(r) !== null);
  const breakEven =
    observedMix && avgPaidMargin !== null && avgPaidMargin > 0
      ? freeSpend / userCount / avgPaidMargin
      : null;
  const monetaryInput = (s: string) =>
    s.trim() !== "" && Number.isFinite(Number(s)) && Number(s) >= 0
      ? Number(s) * 100
      : null;
  const acquisition = monetaryInput(acquisitionSpend),
    hosting = monetaryInput(hostingSpend),
    other = monetaryInput(otherSpend);
  const estimate =
    margin === null ||
    acquisition === null ||
    hosting === null ||
    other === null
      ? null
      : margin - acquisition - hosting - other;
  const display = (value: number | null) =>
    value === null ? "Unavailable" : money(value);
  const freeReports = n(data.summary, "reports");
  return (
    <>
      <section>
        <h3>Commercial Sustainability</h3>
        <nav
          className="sustainability-links"
          aria-label="Commercial sustainability sections"
        >
          <a href="#commercial-payments">Revenue</a>
          <a href="#commercial-perspectives">Perspectives</a>
          <a href="#commercial-acquisition">Conversion</a>
          <a href="#commercial-costs">Costs</a>
          <a href="#commercial-controls">Founder controls</a>
          <a href="#commercial-human">Human reviews</a>
        </nav>
        <p>
          {data.range.start} to {data.range.end} · Kampala dates · GBP. Total
          receipts include live MSI review payments and voluntary contributions
          to The Ideas Shed Limited, after recorded refunds and disputed funds.
        </p>
        <Grid
          rows={[
            ["Total revenue received", cash(t, "cash")],
            ["Estimated direct costs", display(direct)],
            ["Contribution after direct costs", display(margin)],
            [
              "Revenue per completed free report",
              display(freeReports ? n(t, "cash") / freeReports : null),
            ],
            [
              "Cost to acquire a new free user",
              display(
                acquisition !== null && n(a, "new_completers")
                  ? acquisition / n(a, "new_completers")
                  : null,
              ),
            ],
            [
              "Break-even paid conversion",
              breakEven === null ? "Unavailable" : pct(breakEven, 1),
            ],
            [
              "Paid reviews cover free snapshot AI costs",
              observedMix && avgPaidMargin !== null
                ? paidMargin >= freeSpend
                  ? "Yes"
                  : "No"
                : "Insufficient data",
            ],
          ]}
        />
        {margin === null && (
          <p>
            Direct-cost coverage · {n(t, "missing_fees")} payments without a
            recorded fee, {n(t, "missing_ai")} incomplete AI records,{" "}
            {n(t, "uncovered_free") + n(t, "uncovered_paid")} uncosted reviews
            and {n(t, "human_unpriced")} human reviews without an actual
            delivery cost.
          </p>
        )}
        <p>
          Revenue per free report divides period receipts by verified customers’
          distinct completed reports. Break-even divides free snapshot AI spend
          per completing customer by the observed contribution per paying
          customer on those same reports. It includes their product mix,
          upgrades, fees and labour. Voluntary contributions and overheads are
          excluded from that scenario. Missing costs or fulfilment prevent a
          projection.
        </p>
      </section>
      <section>
        <h3 id="commercial-payments">Payments by product</h3>
        <Grid
          rows={[
            ["Gross receipts", cash(t, "gross")],
            ["Refunded or held", money(n(t, "gross") - n(t, "cash"))],
            ["Identified paying customers", String(n(t, "payers"))],
            ["Returning paying customers", String(n(t, "returning"))],
          ]}
        />
        {n(t, "unattributed") > 0 && (
          <p>
            {n(t, "unattributed")} retained payment(s) have no linked account.
          </p>
        )}
        <Table
          heads={[
            "Product",
            "Payments",
            "Net receipts",
            "Average payment",
            "Average suggested / chosen full price",
          ]}
          rows={["advanced", "ultimate", "human", "contribution"].map((k) => {
            const r = products.find((v) => v.product === k) || {};
            return [
              k === "contribution"
                ? "Voluntary contributions"
                : assessmentTierNames[k as AssessmentTier],
              n(r, "payments"),
              cash(r, "cash"),
              r.avg_gross == null ? "—" : cash(r, "avg_gross"),
              r.suggested == null
                ? "No recorded suggestion"
                : cash(r, "suggested") +
                  " / " +
                  cash(r, "chosen") +
                  " (" +
                  r.quotes +
                  " quotes)",
            ];
          })}
        />
        <p>
          Average payment uses confirmed cash collected before refunds.
          Suggested and chosen prices use the same orders with a recorded quote.
          Deposits and upgrade credits can reduce the amount collected.
        </p>
        <details>
          <summary>Source reports and revenue by entry platform</summary>
          <Table
            heads={[
              "Upload source",
              "Distinct reports uploaded",
              "Payments",
              "Net receipts",
            ]}
            rows={platforms.map((r) => [
              r.platform === "sorp2026"
                ? "SORP 2026"
                : r.platform === "mid"
                  ? "My Impact Director"
                  : "Source unrecorded",
              n(r, "uploads"),
              n(r, "payments"),
              cash(r, "cash"),
            ])}
          />
        </details>
        <details>
          <summary>Daily revenue</summary>
          {days.length ? (
            <Table
              heads={["Payment date", "Net receipts"]}
              rows={days.map((r) => [String(r.day), cash(r, "cash")])}
            />
          ) : (
            <p>No confirmed payments in this period.</p>
          )}
        </details>
      </section>
      <section>
        <h3 id="commercial-perspectives">
          Which free perspective leads to a purchase?
        </h3>
        <p>
          Verified customers choosing a snapshot during this period. Purchases
          and contributions must follow completion on the same report by the end
          date. A short follow-up window or a small cohort can change the rates
          substantially.
        </p>
        <Table
          heads={[
            "Free perspective",
            "People selecting",
            "Completed snapshots",
            "AI spend, incl. preparation",
            "Cost per completion",
            "Paid conversion",
            "Contributors / completers",
            "Revenue per completion",
          ]}
          rows={perspectives.map((r) => [
            frameworkNames[r.framework as Framework],
            n(r, "people"),
            n(r, "completed"),
            usd(r.usd) + (n(r, "missing") ? " (partial)" : ""),
            n(r, "completed") && !n(r, "missing")
              ? usd(n(r, "usd") / n(r, "completed"))
              : "—",
            pct(n(r, "buyers"), n(r, "completers")),
            pct(n(r, "contributors"), n(r, "completers")),
            n(r, "completed") ? money(n(r, "cash") / n(r, "completed")) : "—",
          ])}
        />
        <Table
          heads={[
            "Intelligence level",
            "Customers purchasing",
            "Conversion from snapshot completers",
          ]}
          rows={["advanced", "ultimate", "human"].map((k) => {
            const r = productMix.find((v) => v.product === k) || {};
            return [
              assessmentTierNames[k as AssessmentTier],
              n(r, "buyers"),
              pct(n(r, "buyers"), userCount),
            ];
          })}
        />
        <p>
          Customers who progress through multiple paid levels appear once in
          each level they purchased. Overall snapshot conversion is{" "}
          {pct(n(all, "buyers"), userCount)}.
        </p>
      </section>
      <section>
        <h3 id="commercial-acquisition">Acquisition and delivery</h3>
        <p>
          The site recorded {n(a, "sessions")} browser sessions. The following
          stages follow verified customers who uploaded during the selected
          dates. Each later step must follow the same report by the end date.
        </p>
        <ol className="commercial-stages">
          {[
            ["uploaded", "Report uploaded"],
            ["selected", "Free perspective selected"],
            ["completed", "Snapshot completed"],
            ["viewed", "Upgrade viewed"],
            ["opened", "Checkout started"],
            ["paid", "Retained payment"],
            ["delivered", "Paid review delivered"],
          ].map(([key, label]) => (
            <li key={key}>
              <span>{label}</span>
              <b>{n(journey, key)}</b>
            </li>
          ))}
        </ol>
        <Grid
          rows={[
            ["Browser sessions", String(a.sessions)],
            ["Verified registrations", String(a.registrations)],
            [
              "Registrations per 100 sessions",
              n(a, "sessions")
                ? ((100 * n(a, "registrations")) / n(a, "sessions")).toFixed(1)
                : "—",
            ],
            ["Verified customer uploads", String(a.uploads)],
            ["People uploading again", String(a.repeat_uploaders)],
            ["Snapshot selections", String(a.selections)],
            ["First-time snapshot completers", String(a.new_completers)],
            [
              "Expired unpaid checkouts",
              n(a, "expired") +
                " / " +
                n(a, "checkouts") +
                " (" +
                pct(n(a, "expired"), n(a, "checkouts")) +
                ")",
            ],
            ["Paid reviews needing retry support", String(a.failed_jobs)],
            ["Paid deliveries past threshold", String(a.delayed_jobs)],
          ]}
        />
        <p>
          Browser sessions are anonymous daily counters on UTC dates. The
          registration ratio compares period totals. Individual
          visitor-to-registration conversion is unavailable. Checkout
          abandonment counts expired unpaid live sessions opened in the period.
          Current delivery delays use 24 hours for digital reviews and the
          recorded due date for human work.
        </p>
      </section>
      <section>
        <h3 id="commercial-costs">Delivery costs and operating estimate</h3>
        <Grid
          rows={[
            ["AI generation · estimated USD", usd(t.ai)],
            ["Recorded payment fees", cash(t, "fees")],
            [
              "Estimated fees on " + t.missing_fees + " unpriced payments",
              display(feeEstimate),
            ],
            ["Actual human delivery costs", cash(t, "human_actual")],
            ["Estimated additional human costs", display(possibleLabour)],
          ]}
        />
        <Table
          heads={[
            "Assessment",
            "Jobs with costs",
            "AI cost incurred",
            "Average per fully costed job",
            "Incomplete / unattributed",
          ]}
          rows={generation.map((r) => [
            (
              {
                claims: "Social Impact Claims Code",
                excellence: "Social Impact Excellence",
                report: "Impact Design Review",
                document: "Shared document preparation",
                ...assessmentTierNames,
              } as Record<string, string>
            )[String(r.kind)] || "Unclassified",
            n(r, "jobs"),
            usd(r.usd),
            usd(r.average),
            n(r, "incomplete"),
          ])}
        />
        <p>
          Token-based USD estimates cover activity incurred in the period. A job
          spanning date ranges may have charges in both. Human delivery costs
          are matched to the payment date. Missing labour and fees use the
          founder’s current estimates when available. Unknown charges and
          uncosted completions prevent a total direct-cost estimate.
        </p>
        <label>
          Planning GBP per USD
          <input
            type="number"
            min="0.001"
            step="0.01"
            value={fx}
            onChange={(e) => setFx(e.target.value)}
          />
        </label>
        <details>
          <summary>Estimate operating profitability for these dates</summary>
          <p>
            Enter attributable costs for the whole period in GBP. Enter zero for
            a confirmed zero. These planning inputs apply to this view only.
          </p>
          <label>
            Acquisition spend (£)
            <input
              type="number"
              min="0"
              step=".01"
              value={acquisitionSpend}
              onChange={(e) => setAcquisitionSpend(e.target.value)}
            />
          </label>
          <label>
            Hosting (£)
            <input
              type="number"
              min="0"
              step=".01"
              value={hostingSpend}
              onChange={(e) => setHostingSpend(e.target.value)}
            />
          </label>
          <label>
            Other operating costs (£)
            <input
              type="number"
              min="0"
              step=".01"
              value={otherSpend}
              onChange={(e) => setOtherSpend(e.target.value)}
            />
          </label>
          <p>
            <strong>
              Estimated operating result before tax · {display(estimate)}
            </strong>
          </p>
        </details>
        <p>
          <a href="/founder/impact">
            View verified organisations supported, research participation and
            reporting improvement →
          </a>
        </p>
      </section>
    </>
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
          <Sustainability
            key={data.range.start + data.range.end}
            data={data}
            fx={fx}
            setFx={setFx}
          />
          <details>
            <summary>
              Historical assessments, upgrade placements and consultation offers
            </summary>
            <section>
              <h3>
                Assessment and consultation receipts from verified customers
              </h3>
              <p>
                Verified customers · GBP · Kampala dates. Receipts are grouped
                by payment date and reflect confirmed refunds and disputed
                amounts recorded to date.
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
                completion or a saved assessment reopened during the period.
                Each later stage follows the same assessment and viewing visit
                through the end date. {data.funnel.cohort_reports} uploads ·{" "}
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
                  Largest measured drop · {rates[0].drop} fewer accounts reached
                  “{rates[0].label}”.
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
                rows={(
                  ["advanced", "ultimate", "human"] as AssessmentTier[]
                ).map((t) => {
                  const r = data.tiers.find((x) => x.tier === t) || {};
                  return [
                    assessmentTierNames[t],
                    n(r, "orders") - n(r, "upgrades"),
                    n(r, "upgrades"),
                    cash(r, "credits"),
                    cash(r, "cash"),
                  ];
                })}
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
                source shows how the customer reached the report. Each view of
                the figures describes the same sales.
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
            </section>
          </details>
          <div id="commercial-controls">
            <CommercialPolicyControls />
          </div>
          <div id="commercial-human">
            <HumanReviewQueue />
          </div>
          <Roadmap records={data.roadmap} />
        </>
      )}
    </div>
  );
}
