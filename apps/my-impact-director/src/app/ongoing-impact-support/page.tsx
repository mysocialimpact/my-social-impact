import type { Metadata } from "next";
import Link from "next/link";
import { SupportIntroduction } from "@/components/support-introduction";
import { excellence } from "@/lib/impact-frameworks";
import {
  bespokeSolutionsPath,
  ongoingSupportPath,
} from "@/lib/service-journeys";
import s from "../impact-frameworks.module.css";
import offer from "@/components/offering.module.css";

export const metadata: Metadata = {
  title: "Ongoing Impact Support",
  description:
    "Build a regular rhythm of assessment, action and learning with a named adviser or specialist support tailored to your impact priorities.",
  alternates: { canonical: ongoingSupportPath },
};

const improvement = [
  [
    "Understand where you are",
    "Use Social Impact Excellence to establish a maturity baseline across Purpose, Leadership, Data, Delivery and Communications.",
  ],
  [
    "Choose what to improve",
    "Review the evidence with an experienced professional and agree which changes are worth prioritising.",
  ],
  [
    "Put improvements into practice",
    "Turn priorities into actions and strengthen the systems, responsibilities and evidence that support them.",
  ],
  [
    "Review progress and keep learning",
    "Reassess what has changed. Look for evidence that better practices are helping the people you serve.",
  ],
];

export default function OngoingImpactSupportPage() {
  return (
    <article className={s.page}>
      <header className={s.hero}>
        <div className={s.frame}>
          <div>
            <p className={s.kicker}>Ongoing Impact Support</p>
            <h1>
              Make impact part of <span>how you manage.</span>
            </h1>
          </div>
          <div className={s.lead}>
            <p>
              Combine specialist human expertise, AI and practical tools to
              define, make, manage, measure and report impact. We work alongside
              your existing team or bring expertise you don’t have in-house.
            </p>
            <div className={s.actions}>
              <a className={s.primary} href="#human-support">
                Explore monthly support
              </a>
            </div>
          </div>
        </div>
      </header>
      <section className={s.frame} id="improvement" data-chapter="How it works">
        <h2>A rhythm for continuous improvement.</h2>
        <div className={offer.deliveryGrid}>
          {improvement.map(([title, copy]) => (
            <div key={title}>
              <h3>{title}</h3>
              <p>{copy}</p>
            </div>
          ))}
        </div>
        <p className={s.actions}>
          <Link href={excellence.path}>
            Explore the Social Impact Excellence methodology →
          </Link>
        </p>
      </section>
      <SupportIntroduction />
      <section
        className={s.frame}
        id="implementation"
        data-chapter="Implementation"
      >
        <div className={s.spread}>
          <h2>Need a better system to act on what you learn?</h2>
          <div>
            <p>
              If a priority needs a tool or integration, we can agree a separate
              build with The Ideas Shed. Start with the people who will use it
              and the decisions it needs to support.
            </p>
            <Link href={bespokeSolutionsPath}>
              Explore bespoke solutions and builds →
            </Link>
          </div>
        </div>
      </section>
    </article>
  );
}
