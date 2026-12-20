"use client";
import { useState, useEffect } from "react";
import {
  audiences,
  type Group,
  pillars,
  challengePath,
  type Benchmark,
} from "@/lib/challenge";
import Image from "next/image";
import { founding50Path } from "@/lib/founding-50-copy";
import s from "./style.module.css";
export function Dashboard({
  group,
  initial,
  festive,
}: {
  group: Group;
  festive: boolean;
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
    <>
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
            Three groups.
            <br />
            <span>Three benchmarks.</span>
          </h2>
          <nav aria-label="View benchmark by group" className={s.tabs}>
            {Object.entries(audiences).map(([key, label]) => (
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
              We’ve just launched. The counter starts at zero and moves with
              every verified review in this group. Could yours be the first?
            </p>
          )}
          {!data ? (
            <p>
              Live figures are temporarily unavailable. Please check back
              shortly.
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
                    : audiences[group] + " reviewed"}
                  {group === "bcorp" && (
                    <progress
                      aria-label="Progress towards 3,000 B Corps"
                      max={3000}
                      value={data.count}
                    />
                  )}
                </div>
                <div>
                  <strong>
                    {data.averages ? data.averages[0] + "%" : "—"}
                  </strong>
                  Average Excellence score
                </div>
                <div>
                  <strong>
                    {data.remaining ?? "—"}
                    <small> / 50</small>
                  </strong>
                  <a href="#consultation-offer">
                    Meetings left with £29 Ultimate AI upgrades
                  </a>
                </div>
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
                non-provisional scores. This sample represents participants
                only.
              </p>
            </>
          )}
        </div>
      </section>
      <section className={s.bonus} id="consultation-offer">
        <div>
          {festive && (
            <figure>
              <Image
                src="/carols.webp"
                alt="Rudolf, the red-nosed reindeer, singing from his carol book"
                width={1254}
                height={1254}
                sizes="(max-width:760px) 72vw, 33vw"
              />
              <figcaption>Deck the halls with boughs of holly!</figcaption>
              <b aria-hidden>♫</b>
              <b aria-hidden>♪</b>
            </figure>
          )}
          <div>
            <div className={s.label}>
              {festive && data?.remaining !== 0
                ? "An extra Christmas bonus"
                : "Optional upgrade"}
            </div>
            <h2>Ultimate AI · £29</h2>
            <p>One report. Three assessments.</p>
            <ul className={s.assessments}>
              <li>Social Impact Claims Code</li>
              <li>Social Impact Excellence</li>
              <li>The Impact Design Review</li>
            </ul>
            {data?.remaining === 0 ? (
              <p>All 50 complimentary meetings have been allocated.</p>
            ) : (
              <>
                <p>
                  The first 50 eligible organisations to upgrade to Ultimate AI
                  get a{" "}
                  <strong>free 30-minute meeting with Marcus Warry ACA</strong>,
                  normally £150.
                </p>
                <small>
                  Book in My Progress once all three assessments are ready.
                </small>
              </>
            )}
            <a href={founding50Path} className={s.join}>
              See the Founding 50 offer →
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
