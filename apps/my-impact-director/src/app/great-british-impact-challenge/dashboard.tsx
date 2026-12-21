"use client";
import { CustomerError } from "@/components/customer-error";
import { useProgress } from "./use-progress";
import { audiences, pillars, type Benchmark } from "@/lib/challenge";
import { regions, type Region } from "@/lib/challenge-regions";

import { Consultation, UpgradeIntro, UltimateDetails } from "./ultimate";
import s from "./style.module.css";
export function Dashboard({
  region,
  initial,
}: {
  region: Region;

  initial: Benchmark | null;
}) {
  const data = useProgress(initial, region);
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
            <CustomerError message="Live figures are temporarily unavailable. Please check back shortly."/>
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
                {data.eligible} of {data.sample + 5} verified scores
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
      <section
        className={s.bonus}
        id="consultation-offer"
        aria-labelledby="bonus-title"
      >
        <div>
          <div className={s.package}>
            <div>
              <div className={s.label}>Want to go a little deeper?</div>
              <UpgradeIntro />
            </div>
            <div>
              <Consultation remaining={data?.remaining ?? null} />
            </div>
          </div>
          <UltimateDetails remaining={data?.remaining ?? null} />
        </div>
      </section>
    </>
  );
}
