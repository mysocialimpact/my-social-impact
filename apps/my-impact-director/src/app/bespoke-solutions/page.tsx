import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { IDEAS_SHED_PROJECT } from "@/lib/services";
import {
  bespokeSolutionsPath,
  ideasShedKickoffUrl,
  ideasShedUrl,
} from "@/lib/service-journeys";
import s from "../impact-frameworks.module.css";
import offer from "@/components/offering.module.css";

export const metadata: Metadata = {
  title: "We Build",
  description:
    "Work with My Impact Director and The Ideas Shed to explore and build practical impact tools. Start with a £50 creative kickoff.",
  alternates: { canonical: bespokeSolutionsPath },
};

const examples = [
  [
    "Understand performance",
    "Impact dashboards, monitoring and evaluation tools, interactive data visualisations and portfolio reporting for funders or investors.",
  ],
  [
    "Make evidence easier to collect",
    "Data collection, beneficiary feedback, grant management and integrations between tools your team already uses.",
  ],
  [
    "Spend less time on repeated work",
    "Workflow automation, scoped AI assistants and internal tools that help staff prepare, review and follow up decisions.",
  ],
  [
    "Open up your reporting",
    "Digital impact reports and interactive stories that help different audiences find the evidence they need.",
  ],
];

export default function BespokeSolutionsPage() {
  return (
    <article className={s.page}>
      <header className={s.hero}>
        <div className={s.frame}>
          <div>
            <p className={s.kicker}>We Build</p>
            <h1>
              Better impact.<span>Built together.</span>
            </h1>
          </div>
          <div className={s.lead}>
            <p>
              Bring a problem you haven’t found the right tool for. With The
              Ideas Shed, we combine impact expertise, creative problem-solving,
              AI-assisted development and software engineering to build
              something useful.
            </p>
            <div className={s.actions}>
              <a className={s.primary} href="#kickoff">
                Get started for £50
              </a>
            </div>
          </div>
        </div>
      </header>
      <section
        className={s.frame}
        id="possibilities"
        data-chapter="What we can build"
      >
        <h2>Build around the way you work.</h2>
        <p>
          Examples we can explore with you and scope around the people who will
          use them.
        </p>
        <div className={offer.deliveryGrid}>
          {examples.map(([title, copy]) => (
            <div key={title}>
              <h3>{title}</h3>
              <p>{copy}</p>
            </div>
          ))}
        </div>
      </section>
      <section className={s.tint} id="kickoff" data-chapter="£50 kickoff">
        <div className={`${s.frame} ${s.spread}`}>
          <h2>One challenge. A £50 creative kickoff.</h2>
          <div>
            <p>
              The Ideas Shed’s £50 payment secures a 30-minute creative kickoff.
              Bring one challenge. Together, we can understand the problem,
              explore approaches and agree what a useful result would look like.
              A small demonstration may make sense where the scope allows.
            </p>
            <p>
              The £50 counts towards the agreed project total. The Ideas Shed
              lists £500 for a standard, agreed Project in a Day. Larger builds
              are scoped and quoted separately. The Ideas Shed explains the
              current terms and when the balance is due before you book.
            </p>
            <div className={s.actions}>
              <a className={s.primary} href={ideasShedKickoffUrl}>
                Start a project with The Ideas Shed
              </a>
              <a href={IDEAS_SHED_PROJECT}>Read the project terms →</a>
            </div>
          </div>
        </div>
      </section>
      <section
        className={s.frame}
        id="ideas-shed"
        data-chapter="The Ideas Shed"
      >
        <div className={s.spread}>
          <div>
            <a href={ideasShedUrl}>
              <Image
                className={offer.logoSmall}
                src="/brand/the-ideas-shed.png"
                width={1254}
                height={1254}
                sizes="170px"
                alt="The Ideas Shed"
              />
            </a>
            <h2>Impact expertise meets practical development.</h2>
          </div>
          <div>
            <p>
              My Impact Director brings the impact methodology and strategic
              context. The Ideas Shed brings commercial judgement, rapid
              prototyping, AI and software development to turn ideas into tools
              people can use.
            </p>
            <p>
              The Ideas Shed built Are You SORP Ready?, a tool that helps
              charities explore reporting readiness and identify practical next
              steps.
            </p>
            <div className={s.actions}>
              <a href="https://sorp2026.org/">Explore Are You SORP Ready? →</a>
              <a href={ideasShedUrl}>Visit The Ideas Shed →</a>
              <Link href="/ai-strategy-starter">
                Explore the AI strategy starter →
              </Link>
            </div>
          </div>
        </div>
      </section>
    </article>
  );
}
