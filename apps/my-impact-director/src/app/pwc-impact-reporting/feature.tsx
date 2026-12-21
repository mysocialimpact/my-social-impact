import Image from "next/image";
import Link from "next/link";
import { Arrow } from "@/components/icons";
import { publicPwcPath, pwcCohort } from "@/lib/pwc-impact-cohort";
import type { publicPwcScores } from "@/lib/pwc-public";
import { Trophy } from "./trophy";
import { Brand, Score } from "./score";
import s from "./feature.module.css";

const highlights = [
  {
    year: 2026,
    label: "November 2026",
    keys: ["wwf", "migrateful", "national-trust", "tutors"],
  },
  {
    year: 2025,
    label: "2025",
    keys: ["royal-society", "breadwinners", "macmillan"],
  },
];

export function BenchmarkFeature({
  scores,
  assessed,
}: Awaited<ReturnType<typeof publicPwcScores>>) {
  return (
    <section
      id="pwc-scores"
      className={s.feature}
      aria-labelledby="pwc-heading"
    >
      <div className={s.wrap}>
        <header className={s.intro}>
          <div>
            <div className={s.lockup}>
              <Image
                src="/brands/pwc.svg"
                width={76}
                height={58}
                unoptimized
                alt="PwC"
              />
              <span>Building Trust Awards</span>
            </div>
            <h2 id="pwc-heading">
              We’ve tracked <em>the best.</em>
            </h2>
          </div>
          <p>
            How does your report compare? We’re benchmarking the UK charities
            and social enterprises recognised by PwC, using the same Social
            Impact Excellence Snapshot you can try for free.
          </p>
        </header>
        {highlights.map(({ year, label, keys }) => (
          <div key={year} className={s.group}>
            <h3>{label}</h3>
            <div className={year === 2026 ? s.latest : s.previous}>
              {keys.map((key) => {
                const entry = pwcCohort.find((e) => e.key === key)!;
                const result = scores.find((row) => row.key === key);
                return (
                  <Link
                    key={key}
                    className={s.card}
                    href={publicPwcPath + "#" + key}
                    data-winner={entry.winner}
                  >
                    <span className={s.honour}>
                      <span>
                        {entry.winner && <Trophy />}
                        {entry.winner ? "Winner" : "Highly commended"}
                      </span>
                      <span>{entry.category}</span>
                    </span>
                    <span className={s.logo}>
                      <Brand id={entry.key} name={entry.name} />
                      {entry.key === "breadwinners" && <b>Breadwinners</b>}
                    </span>
                    <span className={s.value}>
                      {result?.score != null ? (
                        <Score value={result.score} />
                      ) : (
                        <b>{result?.status ?? "Score unavailable"}</b>
                      )}
                      <span className={s.arrow}>
                        <Arrow diagonal />
                      </span>
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
        <div className={s.end}>
          <p>
            Independent scores from My Impact Director, out of 100. PwC does not
            produce or endorse these scores.
          </p>
          <Link href={publicPwcPath}>
            {assessed === pwcCohort.length
              ? "Explore all 12 scores"
              : "Explore the full benchmark"}{" "}
            <Arrow />
          </Link>
        </div>
      </div>
    </section>
  );
}
