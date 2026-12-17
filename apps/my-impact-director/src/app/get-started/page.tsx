import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  aiReadyPath,
  bespokeSolutionsPath,
  ongoingSupportPath,
} from "@/lib/service-journeys";
import { PILLARS } from "@/sie/lib/questions";
import "../director-home.css";

export const metadata: Metadata = {
  title: "Get Started",
  description:
    "Review an impact report, assess your organisation’s maturity or scope a project with My Impact Director.",
  alternates: { canonical: "/get-started" },
};

export default function GetStartedPage() {
  return (
    <article className="director-start">
      <header className="director-start-hero">
        <div className="director-wrap">
          <h1>
            Where shall we <em>start?</em>
          </h1>
          <p>
            Every organisation is different. Choose what matters most to yours
            right now.
          </p>
          <nav
            className="director-start-jumps"
            aria-label="Ways to get started"
          >
            <a href="#review-a-report">Review a report ↓</a>
            <a href="#assess-maturity">Assess impact maturity ↓</a>
            <a href="#solve-a-problem">Solve a problem ↓</a>
          </nav>
        </div>
      </header>
      <div className="director-start-options">
        <section className="director-start-report" id="review-a-report">
          <div className="director-wrap director-split">
            <div>
              <p className="director-kicker">Free report review</p>
              <h2>Let’s improve your impact report.</h2>
              <p>
                Bring a draft or finished PDF to see where your report works
                well and what you could improve.
              </p>
              <Link
                className="button primary"
                href="/impact-report-reviews#upload"
              >
                Review my report →
              </Link>
            </div>
            <div>
              <ul className="director-start-perspectives">
                <li>
                  <Image
                    src="/brand/claims-code.png"
                    width={48}
                    height={48}
                    alt=""
                  />{" "}
                  Social Impact Claims Code
                </li>
                <li>
                  <Image
                    src="/brand/excellence.png"
                    width={48}
                    height={48}
                    alt=""
                  />{" "}
                  Social Impact Excellence
                </li>
                <li>
                  <Image
                    src="/brand/impact-design-review-transparent.png"
                    width={48}
                    height={48}
                    alt=""
                  />{" "}
                  The Impact Design Review
                </li>
              </ul>
              <p>
                Start free with Claims Code or Excellence. Paid reviews cover
                all three perspectives.
              </p>
            </div>
          </div>
        </section>
        <section className="director-start-maturity" id="assess-maturity">
          <div className="director-wrap director-split">
            <div>
              <p className="director-kicker">Impact Maturity Assessment</p>
              <h2>Let’s understand your impact maturity.</h2>
              <p>
                See how impact is embedded across your organisation. The five
                pillars give you a starting point for continuous improvement.
              </p>
              <Link className="button primary" href="/excellence/snapshot">
                Assess my organisation →
              </Link>
            </div>
            <div>
              <ul className="director-pillars">
                {PILLARS.map(({ key, label }) => (
                  <li key={key}>
                    <Image
                      width={52}
                      height={52}
                      src={`/brand/excellence/${key === "communication" ? "communications" : key}-icon.png`}
                      alt=""
                    />
                    {label}
                  </li>
                ))}
              </ul>
              <p>
                Sign in or create a free account to take the 25-question
                Snapshot and save your results. Allow 10–15 minutes. Then{" "}
                <Link href="/reviews#diagnostic">
                  explore any pillar in Diagnostic Lite →
                </Link>
              </p>
            </div>
          </div>
        </section>
        <section className="director-start-build" id="solve-a-problem">
          <div className="director-wrap director-split">
            <div>
              <p className="director-kicker">Get started for £50</p>
              <h2>Let’s solve a problem.</h2>
              <p>
                Talk to Pinky, our AI adviser from The Ideas Shed. He’ll ask
                three questions and draft a free project brief for your £50
                kickoff.
              </p>
              <Link
                className="button primary"
                href={bespokeSolutionsPath + "#kickoff"}
              >
                Let’s build something →
              </Link>
              <p>
                <Link href={aiReadyPath}>
                  Explore AI Ready and the free assessment →
                </Link>
              </p>
            </div>
            <div className="director-start-kickoff">
              <Image
                src="/brand/the-ideas-shed.png"
                width={64}
                height={64}
                alt="The Ideas Shed"
              />
              <p>
                <strong>£50 secures a 30-minute creative kickoff.</strong>{" "}
                Explore a dashboard, feedback system or AI tool, and agree what
                to build. The payment counts towards any agreed project. Larger
                builds are quoted separately.
              </p>
            </div>
          </div>
        </section>
      </div>
      <aside className="director-wrap director-start-support">
        <h2>Looking for ongoing guidance?</h2>
        <Link href={ongoingSupportPath}>Explore Ongoing Support →</Link>
      </aside>
    </article>
  );
}
