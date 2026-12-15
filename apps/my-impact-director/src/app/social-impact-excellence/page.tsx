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

const maturityLevels = [
  [
    "Very early stage",
    "Below 2",
    "Practice is largely informal or has yet to start.",
  ],
  [
    "Developing",
    "2 to below 3",
    "Work has started, with important gaps in coverage or consistency.",
  ],
  [
    "Partly established",
    "3 to below 4",
    "Several practices are in place and some still need to become routine.",
  ],
  ["Strong", "4 to below 4.8", "Most practices are working consistently."],
  [
    "Fully embedded",
    "4.8 to 5",
    "Practices are routinely applied and sustained.",
  ],
];

const journey = [
  [
    "Maturity assessment",
    "Gather perspectives across the five pillars and use the profile as a starting point for discussion.",
  ],
  [
    "Diagnostic",
    "Explore what is driving the results. Check existing documents, systems and how people work to understand gaps and differences in the evidence.",
  ],
  [
    "Blueprint",
    "Use the diagnostic to describe better practice across the five pillars and the changes that would be proportionate for your organisation.",
  ],
  [
    "Roadmap",
    "Turn those changes into priorities with owners, milestones and a realistic sequence.",
  ],
  [
    "Continuous improvement",
    "Revisit the evidence and decisions, track whether changes stick and reassess as you learn.",
  ],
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
      <section className={s.frame} aria-labelledby="excellence-platform">
        <div className={s.spread}>
          <h2 id="excellence-platform">What teams can work on today.</h2>
          <div>
            <p>
              The existing Excellence platform supports an initial maturity
              assessment, a report and an organisation view that can bring
              together responses. Where a diagnostic is available to the team,
              the Purpose pathway supports assessment and evidence gathering,
              and the Data pathway supports a deeper assessment.
            </p>
            <p>
              The blueprint, roadmap and ongoing improvement describe the next
              stages of the method. They are a way to translate findings into
              work the organisation can lead.
            </p>
          </div>
        </div>
      </section>
      <section className={s.tint} aria-labelledby="maturity-scoring">
        <div className={s.frame}>
          <h2 id="maturity-scoring">How the maturity assessment works.</h2>
          <div className={s.spread}>
            <p>
              The Social Impact Maturity Assessment asks 25 questions, five per
              pillar. Each answer describes how established a practice is, on a
              scale from 1 to 5. The score for a pillar is the mean of its five
              answers. The overall score averages all 25.
            </p>
            <p>
              The starting profile reflects what respondents say. Compare where
              colleagues agree and where they see things differently before
              using the profile to decide what needs a closer look.
            </p>
          </div>
          <ul className={s.ledger}>
            {maturityLevels.map(([label, range, description]) => (
              <li key={label}>
                <h3>{label}</h3>
                <p>
                  <strong>{range}.</strong> {description}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <section
        className={`${s.frame} ${s.spread}`}
        aria-labelledby="excellence-example"
      >
        <h2 id="excellence-example">From a score to a decision.</h2>
        <div>
          <p>
            Suppose a team rates its five Data practices 2, 3, 2, 4 and 3. That
            averages 2.8. The team may already have a system for managing data,
            while struggling to collect consistent evidence across activities.
          </p>
          <p>
            A useful diagnostic would compare the definitions and follow-up
            records teams use. One first improvement might be to agree a
            definition for a shared outcome, name who owns it and review the
            next quarter’s evidence together.
          </p>
          <p>
            My Impact Director’s report review uses Excellence to assess what
            the draft or published report demonstrates. It looks for evidence
            such as who owns decisions, what the measures mean and what changed
            in delivery after the team reviewed the findings. A report may omit
            good practice that happens elsewhere.
          </p>
        </div>
      </section>
      <section className={s.tint} aria-labelledby="excellence-next">
        <div className={s.frame}>
          <h2 id="excellence-next">Find your starting point.</h2>
          {process.env.NODE_ENV !== "production" && process.env.SIE_FRESH_DATABASE_URL && (
            <p><a href="/excellence/snapshot">Start or resume the Maturity Assessment</a></p>
          )}
          <p>
            My Impact Director’s first digital job is report review. An
            Excellence review looks at what your report shows about your
            practice. The full maturity assessment looks across the
            organisation.
          </p>
          <div className={s.actions}>
            <a className={s.primary} href={excellence.source + "#maturity"}>
              Explore the methodology and maturity assessment ↗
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
