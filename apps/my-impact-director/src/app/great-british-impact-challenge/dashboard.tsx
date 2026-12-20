"use client";
import { useState, useEffect } from "react";
import {
  groups,
  type Group,
  pillars,
  challengePath,
  type Benchmark,
} from "@/lib/challenge";
import s from "./style.module.css";
export function Dashboard({
  group,
  initial,
}: {
  group: Group;
  initial: Benchmark | null;
}) {
  const [data, set] = useState(initial);
  useEffect(() => {
    const refresh = async () => {
      if (document.hidden) return;
      try {
        const r = await fetch("/api" + challengePath + "?group=" + group, {
          cache: "no-store",
        });
        set(r.ok ? await r.json() : null);
      } catch {
        set(null);
      }
    };
    const timer = setInterval(refresh, 60000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [group]);
  return (
    <section
      className={s.band}
      id="benchmark"
      aria-label="Live participation dashboard"
    >
      <div className={s.grid}>
        <div className={s.label}>
          <i /> Live progress
        </div>
        <h2>
          {group === "bcorp" ? (
            <>
              Our goal?
              <br />
              <span>3,000 UK B Corps.</span>
            </>
          ) : (
            <>
              {groups[group]}
              <br />
              <span>benchmark.</span>
            </>
          )}
        </h2>
        <nav aria-label="View benchmark by group" className={s.tabs}>
          {Object.entries(groups).map(([key, label]) => (
            <a
              key={key}
              href={challengePath + "?group=" + key + "#benchmark"}
              aria-current={group === key ? "page" : undefined}
            >
              {label}
            </a>
          ))}
        </nav>
        {data?.count === 0 && (
          <p>
            We’ve just launched. The counter starts at zero and moves with every
            verified review in this group. Could yours be the first?
          </p>
        )}
        {!data ? (
          <p>
            Live figures are temporarily unavailable. Please check back shortly.
          </p>
        ) : (
          <>
            <div className={s.stats}>
              <div>
                <strong>
                  {data.count.toLocaleString("en-GB")}{" "}
                  {group === "bcorp" && <small>/ 3,000</small>}
                </strong>
                {group === "bcorp"
                  ? "UK B Corps reviewed"
                  : "Organisations reviewed"}
                {group === "bcorp" && (
                  <progress
                    aria-label="Progress towards 3,000 B Corps"
                    max={3000}
                    value={data.count}
                  />
                )}
              </div>
              <div>
                <strong>{data.averages ? data.averages[0] + "%" : "—"}</strong>
                Average Excellence score
              </div>
              {group === "bcorp" && (
                <div>
                  <strong>
                    {data.remaining}
                    <small> / 50</small>
                  </strong>
                  Free consultations left
                </div>
              )}
            </div>
            <div className={s.bars}>
              {pillars.map((p, i) => (
                <div key={p}>
                  {p}
                  <b>{data.averages ? data.averages[i + 1] + "%" : "—"}</b>
                  <div>
                    {data.averages && (
                      <span style={{ width: data.averages[i + 1] + "%" }} />
                    )}
                  </div>
                </div>
              ))}
            </div>
            <p>
              {data.count < 10 ? "Early pilot · " : ""}Benchmark sample of{" "}
              {data.sample} reports. Averages update in groups of five
              non-provisional scores. This sample represents participants only.
            </p>
          </>
        )}
      </div>
    </section>
  );
}
