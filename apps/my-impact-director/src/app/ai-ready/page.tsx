import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  aiReadinessAssessmentPath,
  aiReadyPath,
  bespokeSolutionsPath,
  ideasShedIntroPath,
  ideasShedKickoffUrl,
} from "@/lib/service-journeys";
import { PILLARS, QUESTIONS } from "@/components/workshop/readiness";
import { UK_PROJECT_TERMS as offer } from "@/components/workshop/project-rules";
import { Roadmap } from "./roadmap";
import s from "./ai-ready.module.css";

export const metadata: Metadata = {
  title: "AI Ready | Strategy and consultancy",
  description:
    "Find where AI could help your organisation with The Ideas Shed’s free AI Readiness Assessment. Explore AI strategy, consultancy and practical implementation.",
  alternates: { canonical: aiReadyPath },
};

export default function AiReady() {
  return (
    <article className={s.page}>
      <header className={s.hero}>
        <div className={s.frame}>
          <div className={s.heroCopy}>
            <p className={s.eyebrow}>The Ideas Shed with My Impact Director</p>
            <h1>
              Are you <em>AI-ready?</em>
            </h1>
            <p>
              Artificial intelligence is changing how organisations work. Are
              your people, data, systems and processes ready to make the most of
              it?
            </p>
            <Link className={s.button} href={aiReadinessAssessmentPath}>
              Take the AI Readiness Assessment <span aria-hidden="true">→</span>
            </Link>
            <p className={s.access}>
              Free · {QUESTIONS.length} questions · About 10 minutes
            </p>
          </div>
          <div className={s.art}>
            <Image
              src="/brand/the-ideas-shed.png"
              alt="The Ideas Shed"
              width={1254}
              height={1254}
              sizes="(max-width: 760px) 52vw, 340px"
              preload
            />
          </div>
        </div>
      </header>

      <section className={s.snapshot} aria-labelledby="readiness-heading">
        <div className={s.frame}>
          <div>
            <h2 id="readiness-heading">
              See where <em>you stand.</em>
            </h2>
            <p>
              The free assessment shows your strengths and suggests where to
              start. Use it to see where AI could improve decisions, how your
              team uses information and the impact you deliver.
            </p>
            <p>
              Start without an account, or{" "}
              <Link
                href={
                  "/login?next=" + encodeURIComponent(aiReadinessAssessmentPath)
                }
              >
                sign in first
              </Link>{" "}
              to save your progress and compare results over time.
            </p>
          </div>
          <dl className={s.pillars}>
            {PILLARS.map(({ name, subtitle }) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{subtitle}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className={s.strategy} id="strategy">
        <div className={s.frame}>
          <h2>
            From readiness <em>to strategy.</em>
          </h2>
          <p>
            Decide what’s worth doing, try it with your team and measure the
            difference.
          </p>
          <Roadmap />
        </div>
      </section>

      <section className={s.consultancy} id="consultancy">
        <div className={s.frame}>
          <div>
            <p className={s.eyebrow}>Human-led. AI-powered.</p>
            <h2>
              AI strategy <em>&amp; consultancy.</em>
            </h2>
          </div>
          <div>
            <p>
              Work with The Ideas Shed’s specialists to interpret your results,
              decide which opportunities to pursue and turn them into a
              practical plan.
            </p>
            <p>
              That could mean better data and systems, simpler workflows,
              stronger staff skills or better decisions about how you deliver
              services and manage impact. We build in clear responsibilities,
              data safeguards and human oversight.
            </p>
            <Link className={s.button} href={ideasShedIntroPath}>
              Book a free 10-minute introduction{" "}
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </section>

      <section className={s.build} aria-labelledby="build-heading">
        <div className={s.frame}>
          <div>
            <h2 id="build-heading">
              Have something in mind? <em>Let’s build it.</em>
            </h2>
            <p>
              Bring a specific challenge to The Ideas Shed. Pinky can help you
              prepare a brief, or you can go straight to the kickoff.
            </p>
            <p>
              {offer.prices} {offer.eligibility} The remaining balance is
              payable when you’re happy with the agreed result, subject to the{" "}
              <Link href={ideasShedKickoffUrl}>project terms</Link>.
            </p>
            <div className={s.links}>
              <Link className={s.button} href={ideasShedKickoffUrl}>
                Get started for £50 <span aria-hidden="true">→</span>
              </Link>
              <Link href={bespokeSolutionsPath + "#conversation"}>
                Talk to Pinky →
              </Link>
            </div>
          </div>
          <figure className={s.method}>
            <Image
              src="/pinky/loop.webp"
              alt="Think, Build, Test, Grow. People at the centre."
              width={1254}
              height={1254}
              sizes="(max-width: 760px) 68vw, 330px"
            />
            <figcaption>
              AI helps us build faster. People help us build better. We learn
              what’s useful, intuitive and accessible by putting it in people’s
              hands.
            </figcaption>
          </figure>
        </div>
      </section>
    </article>
  );
}
