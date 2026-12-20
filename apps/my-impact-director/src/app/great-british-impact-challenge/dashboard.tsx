"use client";
import { useState, useEffect } from "react";
import {
  audiences,
  pillars,
  challengePath,
  type Benchmark,
} from "@/lib/challenge";
import { regions, type Region } from "@/lib/challenge-regions";
import Image from "next/image";
import { founding50Path } from "@/lib/founding-50-copy";
import s from "./style.module.css";
export function Dashboard({
  region,
  initial,
  festive,
}: {
  region: Region;
  festive: boolean;
  initial: Benchmark | null;
}) {
  const [data, set] = useState(initial);
  useEffect(() => {
    const refresh = async () => {
      if (document.hidden) return;
      try {
        const r = await fetch("/api" + challengePath + "?region=" + region, {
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
  }, [region]);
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
            {regions[region].short} participation.
            <br />
            <span>Every report counts.</span>
          </h2>
          {!data ? (
            <p>
              Live figures are temporarily unavailable. Please check back
              shortly.
            </p>
          ) : (
            <>
              {!data.count && <p>We’ve just launched. Be the first to join.</p>}
              <div className={s.stats}>
                <div>
                  <strong>{data.count.toLocaleString("en-GB")}</strong>
                  Organisations participating
                </div>
                <div>
                  <strong>{data.completed.toLocaleString("en-GB")}</strong>
                  Completed reviews
                </div>
                <div>
                  <strong>
                    {data.averages ? data.averages[0] + "%" : "—"}
                  </strong>
                  Average Excellence score
                </div>
              </div>
              <div className={s.typeCounts}>
                {Object.entries(data.types).map(([k, n]) => (
                  <span key={k}>
                    <b>{n}</b> {audiences[k as keyof typeof audiences]}
                  </span>
                ))}
              </div>
              <div className={s.milestone}>
                {data.sample ? "Next benchmark update" : "First benchmark"} ·{" "}
                {data.eligible} of {data.sample + 5} verified, opted-in scores
                <progress
                  aria-label="Eligible scores towards next benchmark"
                  value={data.eligible}
                  max={data.sample + 5}
                />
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
                {data.sample < 10 ? "Early pilot · " : ""}
                {data.sample} reports in this benchmark
                {data.date ? " · " + data.date : ""}. Updated every five
                comparable scores. Voluntary sample, not representative of{" "}
                {region === "uk" ? "the UK" : "Africa"}. One organisation per
                domain. Types can overlap. Counts as of {data.asOf} UTC.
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
          <div className={s.package}>
            <div>
              <div className={s.label}>
                {festive && data?.remaining !== 0
                  ? "An extra Christmas bonus"
                  : "Optional upgrade"}
              </div>
              <h2>Ultimate AI · £29</h2>
              <p>One upload. Three digital reports.</p>
              <ul className={s.assessments}>
                <li>Social Impact Claims Code</li>
                <li>Social Impact Excellence</li>
                <li>The Impact Design Review</li>
              </ul>
            </div>
            <div>
              {data?.remaining === 0 ? (
                <p>All 50 complimentary meetings have been allocated.</p>
              ) : (
                <>
                  <p>
                    The first 50 eligible organisations to upgrade to Ultimate
                    AI get a{" "}
                    <strong>
                      free 30-minute meeting with Marcus Warry ACA
                    </strong>
                    , normally £150.
                  </p>
                  <small>
                    Book in My Progress once all three assessments are ready.
                  </small>
                </>
              )}
              {data?.remaining != null && data.remaining > 0 && (
                <small>
                  {data.remaining} of 50 meetings left across the site · One per
                  organisation.
                </small>
              )}
              <a href={founding50Path} className={s.join}>
                See the Founding 50 offer →
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
