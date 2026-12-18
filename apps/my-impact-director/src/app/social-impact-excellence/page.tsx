import type { Metadata } from "next";
import Image from "next/image";
import { excellence } from "@/lib/impact-frameworks";
import {
  ongoingSupportPath,
  bespokeSolutionsPath,
} from "@/lib/service-journeys";
import { MaturityExample } from "@/components/maturity-example";
import { PILLARS } from "@/sie/lib/questions";
import { maturityFor } from "@/sie/lib/scoring";
import { Pillars, Journey } from "./explorers";
import { ImpactPresentation } from "./presentation";
import s from "./excellence.module.css";

export const metadata: Metadata = {
  title: excellence.name,
  description:
    "Explore My Social Impact’s five pillars, start your Impact Maturity Assessment and see how My Impact Director helps you embed impact in everyday decisions.",
  alternates: { canonical: excellence.path },
};

function Assessment() {
  return (
    <a className={s.cta} href="/excellence/snapshot">
      Start your Impact Maturity Assessment <span aria-hidden="true">→</span>
    </a>
  );
}

const levels = [
  "1 to below 2",
  "2 to below 3",
  "3 to below 4",
  "4 to below 4.8",
  "4.8 to 5",
];
// Illustrative profile from My Social Impact, not a respondent's answers.
const profile = [4.2, 3.5, 1.6, 3.8, 3.1];

export default function ExcellencePage() {
  return (
    <article className={s.page}>
      <header className={s.hero}>
        <div className={s.wrap}>
          <div className={s.intro}>
            <div className={s.label}>Social Impact Excellence</div>
            <h1>
              Imagine a world where <em>social impact</em> is taken as seriously
              as financial performance.
            </h1>
            <p>
              Social Impact Excellence is My Social Impact’s methodology for
              making impact part of everyday decisions. My Impact Director helps
              you put it into practice.
            </p>
            <div className={s.actions}>
              <Assessment />
              <a href="#presentation" className={s.watch}>
                <span aria-hidden="true" />
                View presentation
              </a>
            </div>
            <div className={s.meta}>
              25 questions <span>·</span> 10–15 minutes{" "}
              <a href="/excellence/snapshot">Resume assessment</a>
            </div>
          </div>
        </div>
        <div className={s.art} aria-hidden="true">
          <div className={s.sun} />
          <Image
            src="/brand/excellence/hands.png"
            alt=""
            width={1254}
            height={1254}
            sizes="(max-width:800px) 100vw, 53vw"
            priority
          />
        </div>
      </header>
      <Pillars />
      <section className={s.dark}>
        <div className={s.wrap}>
          <div className={s.lead}>
            <div>
              <small className={s.label}>
                Interactive presentation / 08 slides
              </small>
              <h2>
                Impact as a <em>management discipline.</em>
              </h2>
            </div>
            <p>
              Organisations don’t achieve financial excellence simply by
              producing annual accounts. Leaders build financial thinking into
              strategy, governance, systems and daily decisions. Social impact
              deserves the same rigour, in every team, long before anyone writes
              the annual report.
            </p>
          </div>
          <ImpactPresentation />
          <div className={s.caption}>
            Swipe or use arrows{" "}
            <a href={excellence.source}>Original methodology →</a>
          </div>
        </div>
      </section>
      <section className={s.block} id="journey">
        <div className={s.wrap}>
          <small className={s.label}>
            The Social Impact Excellence journey
          </small>
          <h2>
            Five pillars. <em>One system.</em>
          </h2>
          <p className={s.summary}>
            Strong data is wasted if leaders never use it. A clear purpose needs
            effective delivery. See how one employment programme can strengthen
            all five pillars through a continuous cycle of improvement.
          </p>
          <Journey />
        </div>
      </section>
      <section id="maturity-scoring" className={s.paper}>
        <div className={s.wrap}>
          <div className={s.lead}>
            <div>
              <small className={s.label}>The Impact Maturity Assessment</small>
              <h2>
                Start with <em>where you are.</em>
              </h2>
              <p>
                For a quick, subjective Snapshot, rate 25 practices, five per
                pillar, from 1 to 5. Your self-assessment report shows how
                established those practices are and where you could improve.
                Compare colleagues’ answers to see where perceptions differ.
              </p>
              <Assessment />
            </div>
            <div className={s.profile}>
              <h3>Illustrative maturity profile</h3>
              {PILLARS.map(({ label }, i) => (
                <div key={label}>
                  <strong>{label}</strong>
                  <span>
                    <i style={{ width: profile[i] * 20 + "%" }} />
                  </span>
                  <b>{profile[i]} / 5</b>
                </div>
              ))}
              <p id="data-decisions">
                Data scores lowest here. Before expanding a service, check
                whether teams collect comparable evidence about who benefits.
              </p>
            </div>
          </div>
          <details id="excellence-example">
            <summary>How scoring works · Try a calculation</summary>
            <div className={s.calculation}>
              <div>
                <p>
                  Each pillar score is the mean of its five answers. The overall
                  score averages all 25. The scale describes your current
                  practice and gives you a starting point for Diagnostic Lite.
                </p>
                {levels.map((range, i) => (
                  <div key={range}>
                    <strong>{maturityFor(i + 1)}</strong> {range}
                  </div>
                ))}
              </div>
              <MaturityExample />
            </div>
          </details>
        </div>
      </section>
      <section id="excellence-platform" className={s.dark}>
        <div className={s.wrap}>
          <small className={s.label}>My Impact Director</small>
          <h2 className={s.statement}>
            Social Impact Excellence is our <em>job description.</em>
          </h2>
          <p className={s.summary}>
            The methodology sets the ambition for how you manage impact. My
            Impact Director brings the people, intelligence and practical tools
            to put it to work. Reviewing a report is one small part of that
            role.
          </p>
          <div className={s.columns}>
            <div>
              <h3>Human-led.</h3>Experienced specialists challenge assumptions
              and bring context, creativity and strategic judgement. We work
              alongside impact directors and their teams, and give organisations
              without a dedicated lead access to the same expertise.
            </div>
            <div>
              <h3>AI-powered.</h3>AI can speed up research, organise evidence
              and help build tools. For example, it can flag missing follow-ups.
              People decide what those gaps mean and how to reach those who went
              unheard.
            </div>
            <div>
              <h3>Built with you.</h3>Today you can assess maturity, compare
              team responses and access reports. Explore any pillar in
              Diagnostic Lite. People lead the Deep Dive, Blueprint, Roadmap and
              implementation, with AI assisting preparation and analysis.
            </div>
          </div>
          <details>
            <summary>What’s in development?</summary>
            <p>
              We’re developing AI support for interpreting evidence, planning
              improvements and following up actions. Our longer-term ambition is
              to monitor progress with you across all five pillars, extending
              Impact Director-level intelligence to every organisation.{" "}
              <a href="/beyond-the-report">Explore The Future of Impact →</a>
            </p>
          </details>
        </div>
      </section>
      <section className={s.block}>
        <div className={s.wrap}>
          <small className={s.label}>Putting the Roadmap to work</small>
          <h2>
            From a priority to <em>a change in practice.</em>
          </h2>
          <div className={s.services}>
            <a href={ongoingSupportPath}>
              Ongoing impact support{" "}
              <span>
                Work with an adviser from £149 per month to review progress and
                plan the next improvement.
              </span>
              →
            </a>
            <a href="/services">
              Specialist consultancy{" "}
              <span>
                Investigate gaps, develop your strategy or strengthen impact
                reporting and communications.
              </span>
              →
            </a>
            <a href={bespokeSolutionsPath}>
              Bespoke solutions{" "}
              <span>
                Start with a £50 problem-solving session. Scope a dashboard,
                data collection system, custom software or AI-assisted workflow.
              </span>
              →
            </a>
          </div>
          <a href="/pricing">See pricing and options →</a>
        </div>
      </section>
      <section id="three-measures" className={s.end}>
        <div className={s.wrap}>
          <small className={s.label}>The ultimate test</small>
          <h2>
            What changed <em>for people?</em>
          </h2>
          <p>
            A free Social Impact Excellence Snapshot examines what a report
            demonstrates. Maturity describes how consistently you manage impact.
            A higher score alone can’t tell you whether more people kept a job.
          </p>
          <p>
            That takes evidence of outcomes and the experiences of the people
            you support. Use both to decide where to invest, what to change and
            how to help more people thrive.
          </p>
          <p>
            <a href="/review">Get your free report Snapshot →</a>
          </p>
          <div id="excellence-next">
            <Assessment />
          </div>
        </div>
      </section>
    </article>
  );
}
