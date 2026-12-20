import Link from "next/link";
import { Arrow } from "@/components/icons";
import {
  pwcCohort,
  pwcAwards2025,
  pwcAwards2026,
} from "@/lib/pwc-impact-cohort";
import { publicPwcScores } from "@/lib/pwc-public";
import { Explorer } from "./explorer";
import { Trophy } from "./trophy";
import s from "./style.module.css";

export const revalidate = 60;
export const metadata = {
  title: "PwC Impact Reporting Scores",
  description:
    "Explore independent assessments of public reports from UK charities and social enterprises recognised in PwC’s 2025 and 2026 Building Trust Awards.",
};

const perspectives = [
  {
    name: "Social Impact Excellence",
    question:
      "How does the organisation measure impact and use what it learns to improve its work?",
    path: "/social-impact-excellence",
  },
  {
    name: "Social Impact Claims Code",
    question:
      "Does the evidence support the claims the report makes about what changed?",
    path: "/social-impact-claims-code",
  },
  {
    name: "The Impact Design Review",
    question:
      "Can readers find, understand and interpret the evidence in the report?",
    path: "/impact-design-review",
  },
];

function Ribbon() {
  return (
    <svg
      className={s.ribbon}
      viewBox="0 0 500 360"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="copper" x2=".8" y2=".6">
          <stop stopColor="#ff4500" />
          <stop offset=".5" stopColor="#ffab52" />
          <stop offset="1" stopColor="#ff4b13" />
        </linearGradient>
      </defs>
      <g stroke="url(#copper)" strokeWidth="1.1">
        {Array.from({ length: 64 }, (_, i) => (
          <path
            key={i}
            d={`M0 ${340 + i * 2} C180 ${400 + i},230 ${-180 + i * 3},${332 + i} ${85 + i * 3} S${25 - i} ${70 - i},${125 + i} ${230 + i * 2} S450 ${70 - i * 2},550 ${172 - i * 2}`}
          />
        ))}
      </g>
    </svg>
  );
}

export default async function Page() {
  const { scores, assessed } = await publicPwcScores();
  // Keep the founder data and scoring logic on the server.
  const reports = pwcCohort.map((entry) => {
    const result = scores.find((row) => row.key === entry.key);
    return {
      ...entry,
      score: result?.score ?? null,
      status: result?.status ?? null,
    };
  });
  return (
    <div className={s.page}>
      <header className={s.hero}>
        <div className={s.wrap}>
          <Ribbon />
          <div className={s.intro}>
            <p className={s.kicker}>
              <Trophy /> Building Trust Awards · 2025 &amp; 2026
            </p>
            <h1>
              PwC Impact Reporting <em>Scores</em>
            </h1>
            <p>
              My Impact Director independently assesses public reports from 12
              UK charities and social enterprises. PwC does not produce or
              endorse these scores.
            </p>
            <div className={s.links}>
              <Link className={s.button} href="/review">
                Get your free review <Arrow />
              </Link>
              <a href="#method">How we score ↓</a>
            </div>
          </div>
        </div>
      </header>
      <section
        id="results"
        className={s.wrap + " " + s.results}
        aria-labelledby="reports"
      >
        <div className={s.heading}>
          <h2 id="reports">Report explorer</h2>
          <p>
            {!scores.length
              ? "Scores are temporarily unavailable. Select an organisation to explore its sources."
              : assessed
                ? `${assessed} of ${reports.length} scores published`
                : "Scores will appear as reviews are completed."}
          </p>
        </div>
        <Explorer reports={reports} />
        <div className={s.sources}>
          <span>PwC award results</span>
          <a href={pwcAwards2026} target="_blank" rel="noreferrer">
            2026 <Arrow diagonal />
          </a>
          <a href={pwcAwards2025} target="_blank" rel="noreferrer">
            2025 <Arrow diagonal />
          </a>
        </div>
      </section>
      <section id="method" className={s.method}>
        <div className={s.wrap}>
          <h2>
            How we <em>score</em>
          </h2>
          <p>
            Our first assessment uses the free Social Impact Excellence
            Snapshot. We publish a score out of 100 once the review is complete
            and the result is final. It reflects what the report demonstrates. A
            higher score alone doesn’t mean an organisation has greater impact.
          </p>
          <div className={s.perspectives}>
            {perspectives.map((p, i) => (
              <Link href={p.path} key={p.path}>
                <span>
                  0{i + 1} / {i === 0 ? "Snapshot" : "Planned"}{" "}
                  <Arrow diagonal />
                </span>
                <h3>{p.name}</h3>
                <p>{p.question}</p>
              </Link>
            ))}
          </div>
          <p className={s.note}>
            The award recognises the organisation’s submission. Where we
            couldn’t verify the exact edition, we identify the public report
            separately. Each year features different organisations, so a
            difference between years can’t establish a trend across the sector.
          </p>
        </div>
      </section>
      <section className={s.cta}>
        <div className={s.wrap}>
          <div>
            <h2>
              How does <em>your report</em> score?
            </h2>
            <p>
              Try the same free Snapshot with your own draft or published
              report.
            </p>
          </div>
          <Link className={s.button} href="/review">
            Review my report <Arrow />
          </Link>
        </div>
      </section>
    </div>
  );
}
