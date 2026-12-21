import { useEffect, useState } from "react";
import type { Point } from "@/lib/bi/overview";
import { datedAfter } from "@/lib/bi/daily";
export const fmt = (n: number) => n.toLocaleString("en-GB");
const money = (n: number) => "£" + fmt(n / 100);
export function Trend({
  points,
  unit,
  small = false,
}: {
  points: [string, number][];
  unit: string;
  small?: boolean;
}) {
  const [hover, set] = useState<number>();
  const n = points.length;
  if (!n) return null;
  const values = points.map((p) => p[1]),
    lo = Math.min(...values),
    hi = Math.max(...values);
  const pos = (i: number) => [
    n === 1 ? 50 : (i / (n - 1)) * 100,
    hi === lo ? 50 : 92 - ((values[i] - lo) / (hi - lo)) * 84,
  ];
  const index = Math.min(hover ?? n - 1, n - 1),
    [x, y] = pos(index);
  const line = points.map((_, i) => pos(i).join(",")).join(" ");
  return (
    <div className={small ? "ov-mini" : "ov-trend"}>
      {!small && (
        <div className="ov-line">
          <span>
            {points[index][0]} · {fmt(values[index])} {unit}
          </span>
          <span>{n === 1 ? "First reading" : "Daily history"}</span>
        </div>
      )}
      <div className="ov-plot">
        <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none">
          {!small &&
            [10, 50, 90].map((h) => (
              <path
                key={h}
                d={"M0 " + h + "H100"}
                stroke="currentColor"
                opacity=".18"
                vectorEffect="non-scaling-stroke"
              />
            ))}
          {n > 1 && (
            <>
              <polygon
                points={"0,100 " + line + " 100,100"}
                fill="currentColor"
                opacity=".09"
              />
              <polyline
                points={line}
                stroke="currentColor"
                strokeWidth="2"
                fill="none"
                vectorEffect="non-scaling-stroke"
              />
            </>
          )}
        </svg>
        {!small && (
          <>
            <i style={{ left: x + "%", top: y + "%" }} />
            {n > 1 && (
              <input
                type="range"
                min="0"
                max={n - 1}
                value={index}
                aria-label={"Inspect daily " + unit}
                aria-valuetext={points[index].join(" · ")}
                onChange={(e) => set(+e.target.value)}
                onPointerMove={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  set(
                    Math.max(
                      0,
                      Math.round(((e.clientX - r.left) / r.width) * (n - 1)),
                    ),
                  );
                }}
              />
            )}
          </>
        )}
      </div>
      {!small && n > 1 && (
        <div className="ov-line">
          <span>{points[0][0]}</span>
          <span>{points[n - 1][0]}</span>
        </div>
      )}
    </div>
  );
}
export function usePerformance() {
  const [data, set] = useState<Point[] | null>(),
    [attempt, retry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/founder/intelligence?performance", {
      signal: controller.signal,
    })
      .then(async (r) => {
        if (!r.ok) throw Error();
        set(await r.json());
      })
      .catch(() => {
        if (!controller.signal.aborted) set(null);
      });
    return () => controller.abort();
  }, [attempt]);
  return {
    data,
    retry: () => {
      set(undefined);
      retry(attempt + 1);
    },
  };
}
export function Performance({
  today,
  report,
}: {
  today: string;
  report: ReturnType<typeof usePerformance>;
}) {
  const [days, pick] = useState(7);
  const { data } = report;
  const end = days < 0 ? datedAfter(today, -1) : today;
  const start =
    days === 0 ? data?.[0]?.day || today : datedAfter(end, 1 - Math.abs(days));
  const first = data?.find((x) => x.metric !== "bi_capital")?.day;
  const by = new Map(data?.map((p) => [p.day + p.metric, p.n]));
  const series = (key: string): [string, number][] => {
    const list: [string, number][] = [];
    const coverage =
      key === "converted"
        ? "checkout"
        : key.startsWith("traffic:")
          ? "traffic:tracked"
          : key === "uk_start"
            ? "uk"
            : key === "africa_start"
              ? "africa"
              : key === "returning_browser_session"
                ? "browser_session_started"
                : key;
    const from = [
      "paid",
      "checkout",
      "revenue",
      "commercial-upload",
      "commercial-complete",
      "gift",
      "service_cta_click",
    ].includes(key)
      ? first
      : data?.find((p) => p.metric === coverage)?.day;
    if (!from) return [];
    for (let d = start < from ? from : start; d <= end; d = datedAfter(d, 1))
      list.push([d, by.get(d + key) || 0]);
    return list;
  };
  const sum = (a: [string, number][]) => a.reduce((v, p) => v + p[1], 0);
  function card(label: string, key: string) {
    const a = series(key),
      v = sum(a),
      format = key === "revenue" ? money : fmt;
    const prior = datedAfter(start, -Math.abs(days));
    const old =
      data
        ?.filter((p) => p.metric === key && p.day >= prior && p.day < start)
        .reduce((s, p) => s + p.n, 0) || 0;
    const compare =
      days !== 0 &&
      first &&
      first <= prior &&
      a[0]?.[0] === start &&
      data?.some((p) => p.metric === key && p.day <= prior);
    return (
      <div key={key}>
        <span>{label}</span>
        <b>{a.length ? format(v) : "—"}</b>
        {a.length > 1 && <Trend points={a} unit={label} small />}
        <small>
          {!a.length
            ? "No coverage"
            : a[0][0] > start
              ? "From " + a[0][0]
              : compare
                ? (v > old ? "+" : "") + format(v - old) + " vs prior period"
                : "Recorded"}
        </small>
      </div>
    );
  }
  const starts = series("browser_session_started");
  return (
    <section>
      <div className="ov-line">
        <h2>Commercial performance</h2>
        <div
          className="ov-dates"
          role="group"
          aria-label="Commercial date range"
        >
          {[1, -1, 7, 30, 90, 0].map((n, i) => (
            <button key={n} aria-pressed={days === n} onClick={() => pick(n)}>
              {
                [
                  "Today",
                  "Yesterday",
                  "Seven days",
                  "30 days",
                  "90 days",
                  "All time",
                ][i]
              }
            </button>
          ))}
        </div>
      </div>
      {data === null ? (
        <button className="bi-primary" onClick={report.retry}>
          Figures unavailable · Retry
        </button>
      ) : !data ? (
        <p role="status">Reading traffic and payments…</p>
      ) : !first ? (
        <p>No activity recorded yet.</p>
      ) : (
        <>
          <small aria-live="polite">
            {start} to {end} · UTC · Comparisons use the preceding period
          </small>
          <div className="ov-grid">
            {card("Sessions", "browser_session_started")}
            {card("Returning sessions", "returning_browser_session")}
            {card("Paid purchases", "paid")}
            {card("Retained revenue", "revenue")}
          </div>
          <Trend key={days} points={starts} unit="sessions" />
          <details>
            <summary>Traffic sources and geography</summary>
            <div className="ov-grid">
              {["uk", "africa", "other", "unknown"].map((v, i) =>
                card(
                  ["UK", "Africa", "Elsewhere", "Unknown region"][i],
                  "traffic:region:" + v,
                ),
              )}
              {["direct", "search", "linkedin", "referral", "internal"].map(
                (v) =>
                  card(
                    v === "direct" ? "Direct or unknown" : v,
                    "traffic:source:" + v,
                  ),
              )}
            </div>
            <small>
              Session entries with source tracking. Unique visitors and unique
              returners aren’t tracked.
            </small>
          </details>
          <h3>Campaigns</h3>
          {[
            "Great British Impact Challenge",
            "Great African Impact Challenge",
          ].map((label, i) => {
            const k = i ? "africa" : "uk",
              a = series(k),
              v = sum(a),
              c = sum(series(k + "_start"));
            return (
              <div className="ov-row" key={k}>
                <strong>{label}</strong>
                <span>
                  {a.length
                    ? fmt(v) +
                      " visits · " +
                      fmt(c) +
                      " starts · " +
                      (v ? ((100 * c) / v).toFixed(1) + "%" : "—")
                    : "No coverage"}
                </span>
              </div>
            );
          })}
          <div className="ov-grid">
            {card("Christmas gift link visits", "gift")}
            {card("Impact Report Reviews", "traffic:entry:reviews")}
            {card("Founding 50", "traffic:entry:founding")}
            {card("Impact Design Review", "traffic:entry:design")}
          </div>
          <small>
            Gift links are a subset of British Challenge visits. Other pages
            count session entries.
          </small>
          <h3>Review funnel</h3>
          <div className="ov-grid">
            {card("Service CTA clicks", "service_cta_click")}
            {card("Report uploads", "commercial-upload")}
            {card("Free reviews completed", "commercial-complete")}
            {card("Live checkouts", "checkout")}
          </div>
          <p>
            Checkout conversion ·{" "}
            {sum(series("checkout"))
              ? (
                  (100 * sum(series("converted"))) /
                  sum(series("checkout"))
                ).toFixed(1) + "% of checkouts begun in this period have paid"
              : "No qualifying checkouts"}
          </p>
          <small>
            Uploads and completions count verified customer events. Purchases
            exclude refunds and disputes. Revenue is after refunds and disputes,
            before fees. These events can span different visits.
          </small>
        </>
      )}
    </section>
  );
}
