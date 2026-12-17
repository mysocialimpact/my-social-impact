import type { Metadata } from "next";
import Link from "next/link";
import {
  aiReadinessAssessmentPath,
  ideasShedKickoffUrl,
  ongoingSupportPath,
} from "@/lib/service-journeys";
import s from "./start.module.css";

export const metadata: Metadata = {
  title: "Get Started",
  description:
    "Review an impact report, assess your impact maturity or start a project.",
  alternates: { canonical: "/get-started" },
};

export default function GetStartedPage() {
  return (
    <article className={s.page}>
      <header className={s.intro}>
        <p>My Impact Director</p>
        <h1>
          Where shall we <em>start?</em>
        </h1>
      </header>
      <div className={s.routes}>
        <section id="review-a-report" className={s.report}>
          <div className={s.paper} aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
            <i />
          </div>
          <div className={s.reportContent}>
            <span>Free Snapshot</span>
            <h2>Review an impact report.</h2>
            <p>
              Bring a draft or published PDF. Get practical feedback on one
              perspective for free.
            </p>
            <Link className={s.action} href="/review">
              Upload my report <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </section>
        <section id="assess-maturity" className={s.maturity}>
          <h2>Assess impact maturity.</h2>
          <p>
            See how your organisation manages impact across the five pillars of
            Social Impact Excellence.
          </p>
          <p className={s.meta}>25 questions · 10–15 minutes</p>
          <Link href="/excellence/snapshot">
            Assess my organisation <span aria-hidden="true">↗</span>
          </Link>
        </section>
        <section id="solve-a-problem" className={s.solve}>
          <h2>Solve a problem.</h2>
          <div>
            <p>Exploring where AI could help?</p>
            <Link href={aiReadinessAssessmentPath}>
              Take the free AI Readiness Assessment{" "}
              <span aria-hidden="true">↗</span>
            </Link>
          </div>
          <div>
            <p>Have a specific problem in mind?</p>
            <Link href={ideasShedKickoffUrl}>
              Start a £50 project kickoff <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </section>
      </div>
      <p className={s.support}>
        <Link href={ongoingSupportPath}>Explore ongoing support ↗</Link>
      </p>
    </article>
  );
}
