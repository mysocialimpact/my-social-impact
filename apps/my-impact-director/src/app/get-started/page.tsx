import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Arrow } from "@/components/icons";
import {
  aiReadinessAssessmentPath,
  ideasShedKickoffUrl,
  ongoingSupportPath,
} from "@/lib/service-journeys";
import s from "./start.module.css";

export const metadata: Metadata = {
  title: "Get Started",
  description:
    "Review an impact report, assess impact maturity, check your AI readiness or start a project.",
  alternates: { canonical: "/get-started" },
};

const excellence = {
  file: "excellence.png",
  name: "Social Impact Excellence",
  width: 1200,
  height: 1200,
};

const ideasShed = {
  file: "the-ideas-shed.png",
  name: "The Ideas Shed",
  width: 1254,
  height: 1254,
};

const reviewMethods = [
  excellence,
  {
    file: "claims-code.png",
    name: "Social Impact Claims Code",
    width: 1078,
    height: 1090,
  },
  {
    file: "impact-design-review-transparent.png",
    name: "The Impact Design Review",
    width: 1536,
    height: 1024,
  },
];

function BrandLogo({
  file,
  name,
  width,
  height,
}: (typeof reviewMethods)[number]) {
  return (
    <Image
      className={s.logo}
      src={"/brand/" + file}
      alt={name}
      width={width}
      height={height}
      sizes="(max-width: 680px) 28vw, 146px"
    />
  );
}

export default function GetStartedPage() {
  return (
    <article className={s.page}>
      <header className={s.masthead}>
        <div className={s.wrap}>
          <h1>
            <span className={s.count}>4</span>{" "}
            <span className={s.title}>
              ways to <em>get started.</em>
            </span>
          </h1>
        </div>
      </header>

      <div className={s.wrap}>
        <ol className={s.routes} role="list">
          <li id="review-a-report" className={s.report}>
            <span className={s.index}>1</span>
            <div className={s.copy}>
              <p className={s.label}>Free Snapshot</p>
              <h2>Review an impact report</h2>
              <p>
                Get a free Social Impact Excellence Snapshot of your draft or
                published PDF. Advanced AI and Ultimate AI cover all three
                perspectives.
              </p>
              <Link className={s.primary} href="/review">
                Upload my report <Arrow diagonal />
              </Link>
            </div>
            <div
              className={s.methods}
              role="group"
              aria-label="Report review methodologies"
            >
              {reviewMethods.map((method) => (
                <BrandLogo key={method.file} {...method} />
              ))}
            </div>
          </li>

          <li id="assess-maturity">
            <span className={s.index}>2</span>
            <div className={s.copy}>
              <h2>Assess impact maturity</h2>
              <p>
                See how your organisation manages impact across all five pillars
                of Social Impact Excellence.
              </p>
              <p className={s.label}>25 questions · 10–15 minutes</p>
              <Link className={s.secondary} href="/social-impact-excellence">
                Assess my organisation <Arrow diagonal />
              </Link>
            </div>
            <div className={s.partner}>
              <BrandLogo {...excellence} />
            </div>
          </li>

          <li id="ai-readiness">
            <span className={s.index}>3</span>
            <div className={s.copy}>
              <h2>Are you AI ready?</h2>
              <p>
                Find out where AI could help your organisation and what to get
                in place before you start.
              </p>
              <Link className={s.secondary} href={aiReadinessAssessmentPath}>
                Take the free AI Readiness Assessment <Arrow diagonal />
              </Link>
            </div>
            <div className={s.partner}>
              <BrandLogo {...ideasShed} />
            </div>
          </li>

          <li id="solve-a-problem">
            <span className={s.index}>4</span>
            <div className={s.copy}>
              <h2>Solve a problem</h2>
              <p>
                Bring The Ideas Shed a specific problem and use the kickoff to
                plan how to tackle it.
              </p>
              <Link className={s.secondary} href={ideasShedKickoffUrl}>
                Start a £50 project kickoff <Arrow diagonal />
              </Link>
            </div>
            <div className={s.partner}>
              <BrandLogo {...ideasShed} />
            </div>
          </li>
        </ol>

        <p className={s.support}>
          <Link href={ongoingSupportPath}>
            Explore ongoing support <Arrow diagonal />
          </Link>
        </p>
      </div>
    </article>
  );
}
