import { ReportHelp } from "@/components/report-help";
import type { Metadata } from "next";
import Link from "next/link";
import styles from "./page.module.css";

const title = "Better impact reporting for B Corps";
const description =
  "A free impact report review for B Corps and businesses working towards certification. Starting in the UK and Africa, open to organisations worldwide.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/for-b-corps" },
  openGraph: { title, description, url: "/for-b-corps" },
};

const topics = [
  "Purpose & Stakeholder Governance",
  "Fair Work",
  "Human Rights",
  "Justice, Equity, Diversity & Inclusion",
  "Climate Action",
  "Environmental Stewardship & Circularity",
  "Government Affairs & Collective Action",
];

export default function ForBCorps() {
  return (
    <article className={styles.feature} aria-labelledby="b-corp-title">
      <header className={styles.hero}>
        <div className={styles.heroInner}>
          <p className={styles.kicker}>
            For B Corps and social enterprises · UK &amp; Africa
          </p>
          <h1 id="b-corp-title">
            <span>Better reporting.</span>
            <span>Greater impact.</span>
          </h1>
          <p className={styles.lede}>
            We’re on a mission to speak to every B Corp in Africa and learn with
            as many in the UK as we can. Our roots are in the UK, and Africa is
            central to the work. Wherever you are, if you’re a B Corp or working
            towards becoming one, you’re welcome here.
          </p>
        </div>
      </header>

      <section className={styles.chapter} aria-labelledby="b-corp-standards">
        <p className={styles.kicker}>01 · A shared starting point</p>
        <div className={styles.copy}>
          <h2 id="b-corp-standards">Why we’re excited about B Corps.</h2>
          <p>
            The B Corp movement takes seriously a question we care deeply about:
            what difference does a business make to people and the planet? B
            Lab’s latest standards turn that question into concrete commitments
            across seven areas:
          </p>
          <ul className={styles.topics}>
            {topics.map((topic) => (
              <li key={topic}>{topic}</li>
            ))}
          </ul>
          <p>
            B Lab Africa reports a community of more than 100 B Corps. That
            gives us a growing group to learn with. We want to build on that
            spirit by helping teams get better at defining, making, measuring
            and reporting their impact.
          </p>
        </div>
      </section>

      <section className={styles.statement} aria-labelledby="b-corp-evidence">
        <div>
          <p className={styles.kicker}>02 · Why it matters</p>
          <h2 id="b-corp-evidence">Good evidence helps good work grow.</h2>
          <p>
            An impact report is increasingly part of how organisations earn
            trust. Funders need credible evidence to decide what to back. Staff
            need to see what their work is changing and where to focus next. The
            people affected by that work deserve to see what was promised, what
            changed and what still needs attention.
          </p>
          <p>
            When organisations can show what works, the impact economy can
            direct more money, time and talent towards it.
          </p>
        </div>
      </section>

      <section className={styles.chapter} aria-labelledby="b-corp-benchmark">
        <p className={styles.kicker}>03 · Be more</p>
        <div className={styles.copy}>
          <h2 id="b-corp-benchmark">
            Use the same method. Learn from each other.
          </h2>
          <p>
            A useful benchmark starts with a consistent method. In your own
            review, you can see how clearly you explain your goals, present your
            evidence and acknowledge what you still need to learn. Context still
            matters: a coffee business and a care provider don’t need to produce
            the same outcomes to learn from one another.
          </p>
          <p>
            UK B Corps can contribute to an anonymous peer benchmark through The
            Great British Impact Challenge. It measures reporting quality and is
            independent of B Lab certification.
          </p>
        </div>
      </section>

      <section className={styles.close} aria-labelledby="b-corp-try">
        <div className={styles.copy}>
          <p className={styles.kicker}>Help shape the pilot</p>
          <h2 id="b-corp-try">Start with the report you already have.</h2>
          <p>
            Upload a draft or published impact report you have permission to
            share for a free Social Impact Excellence Snapshot. Tell us what
            helped and what we missed. We’re using that feedback to improve the
            tool before we roll it out more widely.
          </p>
          <p>
            Certified in the UK?{" "}
            <Link href="/great-british-impact-challenge">
              Join The Great British Impact Challenge →
            </Link>
          </p>
          <p>
            Based in Africa?{" "}
            <Link href="/great-african-impact-challenge">
              Join The Great African Impact Challenge →
            </Link>
          </p>
          <Link href="/review" className={styles.reviewButton}>
            Review my report for free <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </section>
      <ReportHelp />
    </article>
  );
}
