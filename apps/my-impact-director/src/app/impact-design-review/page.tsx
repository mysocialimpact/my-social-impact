import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { PurposeWorksCredit } from "@/components/purpose-works-credit";
import { ReportExample } from "@/components/report-example";
import { ReportProduction } from "@/components/report-production";
import { reportPillars, reportWeights } from "@/lib/report-methodology";
import { designReviewPath } from "@/lib/service-journeys";
import s from "../impact-frameworks.module.css";
import offer from "@/components/offering.module.css";
import "../positioning.css";

export const metadata: Metadata = {
  title: "The Impact Design Review",
  description:
    "See how your impact report reads, looks and communicates. Explore page-based AI feedback and work with experienced creative professionals to improve it.",
  alternates: { canonical: designReviewPath },
};

const questions = [
  "Can readers follow the writing? Look at body-text legibility, readability, tone and editing.",
  "Can readers find what matters? Look at navigation, order, typography and the balance of page elements.",
  "Do creative direction, visual identity, imagery and layout make the ideas easier to understand?",
  "Does the report hold attention and connect outcomes to human experience and evidence?",
  "Can readers interpret the charts, figures and tables without losing the context they need?",
];

export default function ImpactDesignReviewPage() {
  return (
    <article className={s.page}>
      <header className={s.hero}>
        <div className={s.frame}>
          <div>
            <p className={s.kicker}>The Impact Design Review</p>
            <h1>
              Making good impact <span>impossible to overlook.</span>
            </h1>
          </div>
          <div className={s.lead}>
            <Image
              src="/brand/impact-design-review-dark.svg"
              width={1200}
              height={770}
              className={offer.designMark}
              alt=""
            />
            <p>
              Making a difference matters. So does how you communicate it. See
              what makes your report clearer, more engaging and easier to use,
              then work with experienced creatives on what to change.
            </p>
            <div className={s.actions}>
              <Link className={s.primary} href="/review">
                Start free with Social Impact Excellence
              </Link>
              <Link href="/impact-report-reviews#perspectives">
                See what’s included
              </Link>
            </div>
          </div>
        </div>
      </header>

      <section className={s.frame} id="criteria" data-chapter="Design criteria">
        <div className={s.spread}>
          <h2>What can a reader take away?</h2>
          <div>
            <p>
              The Design Review is included in complete paid report reviews. It
              examines the pages themselves and grounds recommendations in
              specific examples. Start with a free Social Impact Excellence
              Snapshot. Advanced AI and Ultimate AI include the Design Review.
            </p>
            <p>
              Twenty-five anchored criteria inform five weighted pillars. Scores
              are indicative, and may be withheld if page coverage or evidence
              is insufficient.
            </p>
          </div>
        </div>
        <ul className={s.ledger}>
          {reportPillars.map((pillar, index) => (
            <li key={pillar}>
              <h3>{pillar}</h3>
              <p>
                {questions[index]}{" "}
                <strong>{reportWeights[index]} points.</strong>
              </p>
            </li>
          ))}
        </ul>
        <p className={s.actions}>
          <Link href="/methodology/impact-report-excellence#scoring">
            Explore the full rubric and scoring method →
          </Link>
        </p>
      </section>

      <section
        className={s.tint}
        id="design-example"
        data-chapter="Try an edit"
      >
        <div className={s.frame}>
          <h2>One number. Two ways to read it.</h2>
          <p>
            Try the suggested edit to see how the layout can make an important
            qualification easier to notice.
          </p>
          <div className={offer.designExample}>
            <ReportExample initialPerspective="report" />
          </div>
        </div>
      </section>

      <section
        className={s.frame}
        id="human-judgement"
        data-chapter="Human judgement"
      >
        <h2>Speed from AI. Direction from people.</h2>
        <div className={offer.deliveryGrid}>
          <div>
            <h3>Find and test improvements faster.</h3>
            <p>
              AI can spot inconsistencies, assess visible layouts and
              readability, explore visual alternatives and accelerate research,
              writing, chart development and production.
            </p>
          </div>
          <div>
            <h3>Make creative decisions in context.</h3>
            <p>
              Experienced professionals bring judgement about originality,
              cultural context, brand personality, emotional resonance and what
              audiences need to understand. The design score is an informed
              reading of the report. Formal accessibility testing and audience
              research are separate work.
            </p>
          </div>
        </div>
      </section>

      <section
        className={s.tint}
        id="purpose-works"
        data-chapter="Purpose Works"
      >
        <div className={s.frame}>
          <PurposeWorksCredit />
        </div>
      </section>
      <section
        className={s.frame}
        id="report-production"
        data-chapter="Create or digitise"
      >
        <ReportProduction />
      </section>
    </article>
  );
}
