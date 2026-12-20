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
      status: result?.status ?? "Unavailable",
      principles: result?.principles ?? [],
    };
  });
  return (
    <div className={s.page}>
      <header className={s.hero}>
        <div className={s.wrap}>
          <Ribbon />
          <div className={s.intro}>
            <p className={s.kicker}>
              <Trophy /> Independent benchmark · Building Trust Awards
            </p>
            <h1>
              PwC Impact Reporting <em>Scores</em>
            </h1>
            <p>
              We scored public reporting from organisations recognised in
              November 2026 and 2025. PwC does not produce or endorse these
              scores. <a href="#method">How we score ↓</a>
            </p>
          </div>
        </div>
      </header>
      <section
        id="results"
        className={s.wrap + " " + s.results}
        aria-labelledby="reports"
      >
        <h2 id="reports" className={s.srOnly}>
          Social Impact Excellence scores
        </h2>
        <Explorer
          reports={reports}
          assessed={assessed}
          available={scores.length > 0}
          awards={{ 2026: pwcAwards2026, 2025: pwcAwards2025 }}
        />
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
            The award year identifies the cohort. The source for each score is
            linked in its breakdown. Where the submission could not be verified,
            we reviewed a public edition. For Breathe we assessed its Our Impact
            page and for Nimbus the Bristol Old Vic case study. These narrower
            sources cover less than a full annual report. Scores across
            different sources and years can’t establish a trend for the sector.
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
