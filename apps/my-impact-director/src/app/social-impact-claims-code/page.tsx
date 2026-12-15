import type { Metadata } from "next";
import Link from "next/link";
import { claimsCode, excellence } from "@/lib/impact-frameworks";
import s from "../impact-frameworks.module.css";

export const metadata: Metadata = {
  title: claimsCode.name,
  description:
    "Make social impact claims your evidence can support. Explore the Code’s principles and a practical example of reach, outcomes and attribution.",
  alternates: { canonical: claimsCode.path },
};

const principles = [
  ["Evidence", "Check what happened, what changed and how you know."],
  [
    "Proportion",
    "Match the strength of the claim to the strength of the evidence.",
  ],
  ["Transparency", "Show the source, method, assumptions and limitations."],
  [
    "Balance",
    "Include mixed results, different experiences and unintended effects.",
  ],
  ["Learning", "Use the evidence to decide what to keep, change or test."],
];

const example = [
  [
    "Reach",
    "Attendance records show 120 people took part in employment workshops. That establishes participation.",
  ],
  [
    "Measured outcome",
    "Of 80 people who completed the same skills assessment before and after the workshops, 52 scored higher. That measures change for those 80.",
  ],
  [
    "Reported outcome",
    "Of 50 people who answered a follow-up survey, 18 said they had started paid work. Present that as self-reported and give the response count.",
  ],
  [
    "Unsupported attribution",
    "“Our workshops got 18 people into work” goes beyond the evidence. The survey cannot establish how much the workshops contributed or what would have happened anyway.",
  ],
];

export default function ClaimsCodePage() {
  return (
    <article className={`${s.page} ${s.framework}`}>
      <header className={s.hero}>
        <div className={s.frame}>
          <div>
            <p className={s.kicker}>An openly developed code</p>
            <h1>
              Social Impact <span>Claims Code.</span>
            </h1>
          </div>
          <p className={s.lead}>
            Make claims your evidence can support. Show readers what you know,
            how you know it and where there’s still uncertainty.
          </p>
        </div>
      </header>
      <section className={s.frame} aria-labelledby="evidence-limits">
        <p className={s.kicker}>
          Illustrative example · fictional organisation
        </p>
        <h2 id="evidence-limits">What can the evidence support?</h2>
        <p>
          An employment support charity wants to describe the difference its
          workshops made.
        </p>
        <ul className={s.ledger}>
          {example.map(([name, detail]) => (
            <li key={name}>
              <h3>{name}</h3>
              <p>{detail}</p>
            </li>
          ))}
        </ul>
      </section>
      <section className={s.tint} aria-labelledby="principles">
        <div className={s.frame}>
          <h2 id="principles">Five principles for better claims.</h2>
          <ul className={s.ledger}>
            {principles.map(([name, detail]) => (
              <li key={name}>
                <h3>{name}</h3>
                <p>{detail}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <section className={s.frame} aria-labelledby="open-code">
        <h2 id="open-code">An open code for practice.</h2>
        <p>
          My Social Impact is developing the Code openly. It guides how to make
          and scrutinise claims. Use of the Code does not provide certification,
          independent verification or a guarantee that a claim is true.
        </p>
        <div className={s.actions}>
          <a className={s.primary} href={claimsCode.source}>
            Read the full Code and its development ↗
          </a>
          <Link href="/methodology#claims">
            How report reviews use the Code
          </Link>
          <a href={excellence.path}>{excellence.name}</a>
        </div>
      </section>
    </article>
  );
}
