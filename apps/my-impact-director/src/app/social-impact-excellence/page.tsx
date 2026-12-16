import type { Metadata } from "next";
import Link from "next/link";
import { ongoingSupportPath } from "@/lib/service-journeys";
import { claimsCode, excellence, starterPath } from "@/lib/impact-frameworks";
import { PILLARS } from "@/sie/lib/questions";
import { MaturityExample } from "@/components/maturity-example";
import s from "../impact-frameworks.module.css";

export const metadata: Metadata = {
  title: excellence.name,
  description:
    "Explore the five pillars of Social Impact Excellence and how to turn evidence into better decisions and practical improvement.",
  alternates: { canonical: excellence.path },
};

const pillarDefinitions = {
  purpose: "Define the change you want to create and use it to guide strategy.",
  leadership:
    "Give people responsibility for impact and make it part of governance and everyday decisions.",
  data: "Collect evidence that answers real questions. Use it to understand what is changing, for whom and where the gaps are.",
  delivery:
    "Design and improve the activities, products or services that can create that change.",
  communication:
    "Share what you’ve learned and communicate results credibly to the people who need to know.",
};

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
    "Assess current maturity",
    "Gather perspectives across the five pillars and discuss your starting profile.",
  ],
  [
    "Identify strengths and opportunities",
    "Use a diagnostic to check the evidence and find what is driving the results.",
  ],
  [
    "Prioritise improvements",
    "Use the Blueprint stage to agree what better practice would look like and where to focus.",
  ],
  [
    "Develop practical actions",
    "Turn priorities into a Roadmap with owners, milestones and a realistic sequence.",
  ],
  [
    "Support implementation",
    "Help the people responsible make changes part of everyday work and decisions.",
  ],
  [
    "Reassess progress",
    "Check whether changes have stuck and review evidence of what happened for the people you serve.",
  ],
  [
    "Continue improving",
    "Keep what works, adapt what doesn’t and agree the next improvement together.",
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
          <div className={s.lead}>
            <p>
              <strong>
                Social Impact Excellence defines what good looks like. My Impact
                Director helps organisations achieve it.
              </strong>
            </p>
            <p>
              Build impact into your strategy, systems and decisions, whatever
              the size of your team.
            </p>
            <div className={s.actions}>
              {process.env.MID_EXCELLENCE_ENABLED === "true" && (
                <a className={s.primary} href="/excellence/snapshot">
                  Start or resume the Maturity Assessment
                </a>
              )}
              <a href="#maturity-scoring">See how scoring works ↓</a>
            </div>
          </div>
        </div>
      </header>
      <section className={s.frame} aria-labelledby="pillars">
        <h2 id="pillars">Five pillars, working together.</h2>
        <ul className={s.ledger}>
          {PILLARS.map(({ key, label, strapline }) => (
            <li key={key}>
              <h3>{label}</h3>
              <p>
                <strong>{strapline}.</strong> {pillarDefinitions[key]}
              </p>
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
              Use your My Impact Director account to start or resume the
              maturity assessment, open your report and bring team responses
              together. Where a diagnostic has been opened for your team,
              Purpose supports assessment and evidence gathering, and Data
              supports a deeper assessment.
            </p>
            <p>
              Our consultants can help you turn the baseline into priorities,
              agree who will act and decide what evidence to gather before
              reassessing. We’re developing AI support to help teams organise
              that evidence, prepare decisions and follow up actions through the
              Blueprint, Roadmap and Continuous Improvement stages.
            </p>
            <p><Link href={ongoingSupportPath}>Explore ongoing support to put your priorities into practice →</Link></p>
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
            A team may already have a system for managing data while struggling
            to collect consistent evidence across activities. Explore how the
            five questions combine into a single pillar score.
          </p>
          <MaturityExample />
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
      <section className={s.tint} aria-labelledby="three-measures">
        <div className={s.frame}>
          <h2 id="three-measures">Three different questions.</h2>
          <dl className={s.measureGrid}>
            <div>
              <dt>What does the report show?</dt>
              <dd>
                Report review scores describe the evidence and practice visible
                in a particular document.
              </dd>
            </div>
            <div>
              <dt>How established is our practice?</dt>
              <dd>
                The maturity score reflects responses about how your
                organisation manages impact across the five pillars.
              </dd>
            </div>
            <div>
              <dt>What changed for people?</dt>
              <dd>
                Better practices can help you improve outcomes. To know whether
                that happened, gather and examine evidence from the work and the
                people it serves.
              </dd>
            </div>
          </dl>
        </div>
      </section>
      <section className={s.tint} aria-labelledby="excellence-next">
        <div className={s.frame}>
          <h2 id="excellence-next">Find your starting point.</h2>
          {process.env.MID_EXCELLENCE_ENABLED === "true" && (
            <p>
              <a href="/excellence/snapshot">
                Start or resume the Maturity Assessment
              </a>
            </p>
          )}
          <p>
            My Impact Director’s first digital job is report review. An
            Excellence review looks at what your report shows about your
            practice. The full maturity assessment looks across the
            organisation.
          </p>
          <div className={s.actions}>
            <a href={excellence.source + "#maturity"}>
              Read the original Excellence methodology ↗
            </a>
            <Link href="/impact-report-reviews#perspectives">
              How report reviews use Excellence
            </Link>
            <Link href="/beyond-the-report">
              See how AI and people could support the wider role
            </Link>
            <Link href={starterPath}>Explore the AI strategy starter</Link>
            <a href={claimsCode.path}>{claimsCode.name}</a>
          </div>
        </div>
      </section>
    </article>
  );
}
