import type { Metadata } from "next";
import Link from "next/link";
import { claimsCode, excellence, starterPath } from "@/lib/impact-frameworks";
import s from "../impact-frameworks.module.css";

export const metadata: Metadata = {
  title: excellence.name,
  description:
    "Explore the five pillars of Social Impact Excellence and how to turn evidence into better decisions and practical improvement.",
  alternates: { canonical: excellence.path },
};

const pillars = [
  [
    "Purpose",
    "Define the change you want to create and use it to guide strategy.",
  ],
  [
    "Leadership",
    "Give people responsibility for impact and make it part of governance and everyday decisions.",
  ],
  [
    "Data",
    "Collect evidence that answers real questions. Use it to understand what is changing, for whom and where the gaps are.",
  ],
  [
    "Delivery",
    "Design and improve the activities, products or services that can create that change.",
  ],
  [
    "Communications",
    "Share what you’ve learned and communicate results credibly to the people who need to know.",
  ],
];

const journey = [
  ["Maturity assessment", "Establish where you are across all five pillars."],
  ["Diagnostic", "Understand what is helping and what is holding you back."],
  [
    "Blueprint",
    "Describe what better practice would look like for your organisation.",
  ],
  ["Roadmap", "Agree priorities, owners and a realistic sequence of work."],
  ["Continuous improvement", "Act, measure, learn and reassess as you go."],
];

export default function ExcellencePage() {
  return (
    <article className={`${s.page} ${s.framework}`}>
      <header className={s.hero}>
        <div className={s.frame}>
          <div>
            <p className={s.kicker}>My Social Impact methodology</p>
            <h1>
              Social Impact <span>Excellence.</span>
            </h1>
          </div>
          <p className={s.lead}>
            Build impact into the way your organisation works. The five pillars
            help impact leads strengthen existing practice and lean teams build
            capability they can sustain.
          </p>
        </div>
      </header>
      <section className={s.frame} aria-labelledby="pillars">
        <h2 id="pillars">Five pillars, working together.</h2>
        <ul className={s.ledger}>
          {pillars.map(([name, detail]) => (
            <li key={name}>
              <h3>{name}</h3>
              <p>{detail}</p>
            </li>
          ))}
        </ul>
      </section>
      <section className={s.tint} aria-labelledby="data-decisions">
        <div className={`${s.frame} ${s.spread}`}>
          <h2 id="data-decisions">Data for decisions.</h2>
          <div>
            <p>
              Say you need to decide which support to expand. Agree what
              improvement would look like, check who is missing from your data
              and compare experiences across groups. That might show where to
              adapt delivery or where to gather more evidence before committing
              resources.
            </p>
            <p>
              Agree who will review the evidence, when they’ll do it and which
              decision it will inform.
            </p>
          </div>
        </div>
      </section>
      <section className={`${s.frame} ${s.spread}`} aria-labelledby="journey">
        <div>
          <h2 id="journey">From diagnosis to improvement.</h2>
          <p>
            Start with a structured view of where you are. Then turn what you
            learn into changes your team can own, at a scale that suits your
            organisation.
          </p>
        </div>
        <ol className={s.step}>
          {journey.map(([name, detail]) => (
            <li key={name}>
              <strong>{name}.</strong> {detail}
            </li>
          ))}
        </ol>
      </section>
      <section className={s.tint} aria-labelledby="excellence-next">
        <div className={s.frame}>
          <h2 id="excellence-next">Find your starting point.</h2>
          <p>
            My Impact Director’s first digital job is report review. An
            Excellence review looks at what your report shows about your
            practice. The full maturity assessment looks across the
            organisation.
          </p>
          <div className={s.actions}>
            <a className={s.primary} href={excellence.source}>
              Explore the full framework ↗
            </a>
            <Link href="/methodology#excellence">
              How report reviews use Excellence
            </Link>
            <Link href={starterPath}>Explore the AI strategy starter</Link>
            <a href={claimsCode.path}>{claimsCode.name}</a>
          </div>
        </div>
      </section>
    </article>
  );
}
