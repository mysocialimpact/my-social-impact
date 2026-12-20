import Link from "next/link";
import { Arrow } from "@/components/icons";
import { publicPwcPath, pwcCohort } from "@/lib/pwc-impact-cohort";
import { publicPwcScores } from "@/lib/pwc-public";
import { Trophy } from "./trophy";
import { Brand, Score } from "./score";
import s from "./feature.module.css";

export async function BenchmarkFeature() {
  const { scores, assessed } = await publicPwcScores();
  if (!assessed)
    return (
      <section
        id="pwc-scores"
        className={s.feature}
        aria-label="PwC Impact Reporting Scores"
      >
        <div className={s.wrap}>
          <div className={s.copy}>
            <p className={s.label}>
              <Trophy /> PwC Impact Reporting Scores
            </p>
            <Link href={publicPwcPath}>
              Explore the benchmark <Arrow />
            </Link>
          </div>
        </div>
      </section>
    );
  return (
    <section
      id="pwc-scores"
      className={s.feature}
      aria-labelledby="pwc-heading"
    >
      <div className={s.wrap}>
        <div className={s.copy}>
          <p className={s.label}>
            <Trophy /> PwC Impact Reporting Scores
          </p>
          <h2 id="pwc-heading">
            We’ve tracked <em>the best.</em>
          </h2>
          <p>
            We used the same free Snapshot to score public reports from
            organisations recognised at PwC’s Building Trust Awards.
          </p>
          <Link href={publicPwcPath}>
            Explore the scores <Arrow />
          </Link>
        </div>
        <div className={s.snapshot}>
          {([2026, 2025] as const).map((year) => {
            const entries = pwcCohort
              .filter((entry) => entry.year === year)
              .flatMap((entry) => {
                const score = scores.find((r) => r.key === entry.key)?.score;
                return score == null ? [] : [{ ...entry, score }];
              })
              .sort((a, b) => b.score - a.score)
              .slice(0, year === 2026 ? 2 : 1);
            if (!entries.length) return null;
            return (
              <div key={year} className={s.year}>
                <h3>{year === 2026 ? "November 2026" : "2025"}</h3>
                <div>
                  {entries.map((entry) => (
                    <Link
                      key={entry.key}
                      href={publicPwcPath + "#" + entry.key}
                    >
                      <Brand id={entry.key} name={entry.name} />
                      <Score value={entry.score} />
                    </Link>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
