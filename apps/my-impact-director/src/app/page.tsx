import Image from "next/image";
import Link from "next/link";
import { HumanIntention } from "./games/artworks/archive/human-intention/artwork";
import { Chorus } from "@/components/chorus";
import { Mind } from "@/components/director-art";
import { ReportWindow } from "@/components/report-window";
import { TeamPortraits } from "@/components/team-portraits";
import {
  publicImpactEvidence,
  publicEvidenceMilestone,
} from "@/lib/impact-public";
import { excellence } from "@/lib/impact-frameworks";
import { publicPwcPath } from "@/lib/pwc-impact-cohort";
import {
  bespokeSolutionsPath,
  ongoingSupportPath,
} from "@/lib/service-journeys";
import { PILLARS } from "@/sie/lib/questions";
import s from "./director.module.css";
export const revalidate = 60;
export const metadata = {
  description:
    "Your digital platform for understanding, managing and improving social impact. Free tools, specialist intelligence and experienced human support.",
};
const review = "/review";
const audiences = [
  [
    "Charities and NGOs",
    "Show how your work changes lives and strengthens communities.",
    "/impact-report-reviews?audience=charities#audience-example",
  ],
  [
    "Social enterprises and B Corps",
    "Grow your business and its impact together.",
    "/for-b-corps",
  ],
  [
    "Corporates and brands",
    "Understand your social impact and act on the evidence.",
    "/impact-report-reviews?audience=corporates#audience-example",
  ],
  [
    "People and impact professionals",
    "Develop your skills and help others make better decisions.",
    "/impact-report-reviews?audience=practitioners#audience-example",
  ],
];
function Arrow({ diagonal = false }: { diagonal?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
    >
      <path d={diagonal ? "M5 19 19 5M5 5h14v14" : "M2 12H22M13 3l9 9-9 9"} />
    </svg>
  );
}
function Start({ primary = false }: { primary?: boolean }) {
  return (
    <Link className={s.cta} href="/get-started">
      {primary ? "Start a free review" : "Get Started"} <Arrow />
    </Link>
  );
}
const offers = [
  [
    "Support",
    "Regular guidance from a specialist who works alongside your team.",
    "From £149 a month",
    ongoingSupportPath,
    "/brand/marcus-warry.jpg",
    "Marcus Warry",
  ],
  [
    "Create",
    "Human storytelling, writing and design, amplified by AI.",
    "Digitise from £500 · Create from £1,000",
    "/impact-report-reviews#report-production",
    "/brand/chris-arnold.webp",
    "Dr Chris Arnold",
  ],
  [
    "Build",
    "Custom dashboards, AI assistants and software for your team.",
    "Start with a £50 kickoff",
    bespokeSolutionsPath,
    "/brand/the-ideas-shed.png",
    "The Ideas Shed",
  ],
];
export default async function Home() {
  const impact = await publicImpactEvidence();
  const published =
    impact.status === "published"
      ? impact.snapshot?.measurements.reports
      : undefined;
  return (
    <div className={s.home}>
      <header id="introduction" className={s.hero}>
        <div className={s.wrap}>
          <div className={s.voice}>
            <p className={s.signature}>
              <i aria-hidden="true" /> Human-led. AI-powered.
            </p>
            <h1>
              Imagine if every
              <br /> organisation had
              <br /> access to an
              <br /> <em>Impact Director.</em>
            </h1>
            <p className={s.amplify}>
              Strengthen the expertise you already have. Access the expertise
              you don’t.
            </p>
            <div className={s.actions}>
              <Start primary />
              <a href="#platform">Discover what we do ↓</a>
            </div>
            <Link className={s.pwcHighlight} href={publicPwcPath}>
              <span>
                <strong>How do the UK’s best impact reports score?</strong>
                <span>
                  We’re benchmarking reports from the November 2026 PwC award
                  recipients and the 2025 cohort across our three impact report
                  assessment perspectives.
                </span>
                <b>Explore the PwC Impact Reporting Scores →</b>
              </span>
            </Link>
          </div>
          <div className={s.art}>
            <HumanIntention />
          </div>
        </div>
      </header>
      <section id="platform" className={s.platform}>
        <div className={s.wrap}>
          <h2>
            Your digital platform for understanding, managing and{" "}
            <em>improving social impact.</em>
          </h2>
          <p className={s.promise}>
            Free tools. Powerful intelligence. Human support whenever you need
            it.
          </p>
          <p>
            As a social enterprise, we make specialist impact expertise,
            intelligence and practical tools more accessible.
          </p>
          <div className={s.pair}>
            <div>
              <h3>Already have an impact team?</h3>
              <p>
                Give them sharper insights and practical tools that free up time
                to make a difference.
              </p>
            </div>
            <div>
              <h3>No dedicated impact team?</h3>
              <p>
                Get specialist intelligence, practical tools and guidance from
                experienced impact professionals.
              </p>
            </div>
          </div>
        </div>
      </section>
      <section id="team" className={s.team} aria-labelledby="team-heading">
        <div className={s.wrap}>
          <h2 id="team-heading">
            Real people. <em>Real expertise.</em>
          </h2>
          <TeamPortraits showExpertise />
          <div className={s.teamCopy}>
            <p>Impact. Creativity. Technology.</p>
            <Link href="/about">
              Meet the team <Arrow diagonal />
            </Link>
          </div>
        </div>
      </section>
      <section
        className={s.who}
        id="audiences"
        aria-labelledby="audience-heading"
      >
        <div className={s.wrap}>
          <h2 className={s.label} id="audience-heading">
            For everyone who wants to make a difference.
          </h2>
          <Chorus />
          <div className={s.people}>
            <Link href="/for-funders#portfolio-pilot">
              <h3>
                Investors and <em>funders</em>
              </h3>
              <p>
                Amplify the impact of the organisations you fund and support.
              </p>
              <Arrow diagonal />
            </Link>
            {audiences.map(([name, desc, path]) => (
              <Link key={name} href={path}>
                <h3>{name}</h3>
                <p>{desc}</p>
                <Arrow diagonal />
              </Link>
            ))}
          </div>
        </div>
      </section>
      <section className={s.report} id="first-job">
        <div className={s.wrap}>
          <div>
            <h2>
              Your Impact Director’s first job? <em>A better impact report.</em>
            </h2>
            <p>
              Discover what your report reveals about how you manage impact. Get
              a free Social Impact Excellence Snapshot with strengths, gaps in
              the evidence and practical edits.
            </p>
            <p>
              <Link href="/founding-50">Founding 50</Link> · The first 50
              eligible organisations to buy Ultimate AI for £29 also receive a
              30-minute professional review with Marcus Warry ACA, normally
              £150.
            </p>
            <p>
              Ultimate AI (£29) covers all three perspectives, including the
              credibility of your claims and how clearly your design
              communicates impact.
            </p>
            <div className={s.actions} id="upload">
              <Link href={review} className={s.cta}>
                Review your report for free <Arrow />
              </Link>
              <Link href="/impact-report-reviews">
                Explore Report Reviews →
              </Link>
            </div>
          </div>
          <ReportWindow />
        </div>
      </section>
      <section id="impact-management" className={s.method}>
        <div className={s.wrap}>
          <p className={s.label}>From the first job to the wider job.</p>
          <h2>
            Imagine a world where social impact is taken as seriously as{" "}
            <em>financial performance.</em>
          </h2>
          <p>
            <b>Social Impact Excellence</b> is the methodology that defines the
            role of your Impact Director. My Social Impact developed its five
            pillars to help organisations embed impact as a management
            discipline.
          </p>
          <div className={s.pillars}>
            {PILLARS.map(({ key, strapline, label }) => (
              <Link key={key} href={excellence.path + "#maturity-scoring"}>
                <Image
                  src={`/brand/excellence/${key === "communication" ? "communications" : key}-icon.png`}
                  width={104}
                  height={104}
                  alt=""
                />
                <b>{label}</b>
                <span>{strapline}</span>
              </Link>
            ))}
          </div>
          <div className={s.actions}>
            <Link className={s.cta} href={excellence.path}>
              Assess your impact maturity <Arrow />
            </Link>
          </div>
        </div>
      </section>
      <section id="put-it-to-work" className={s.services}>
        <div className={s.wrap}>
          <h2>
            From intelligence <em>to action.</em>
          </h2>
          {offers.map(([name, description, price, url, pic, alt]) => (
            <Link key={name} href={url}>
              <h3>
                {name}
                <span>.</span>
              </h3>
              <Image
                className={name === "Build" ? undefined : s.portrait}
                src={pic}
                width={180}
                height={122}
                alt={alt}
                sizes="(max-width:760px) 100px,170px"
              />
              <div>
                {name === "Create" && (
                  <Image
                    className={s.purposeWordmark}
                    src="/brand/purpose-works.png"
                    width={130}
                    height={54}
                    alt="Purpose Works"
                  />
                )}
                <p>{description}</p>
                <b>{price}</b>
              </div>
              <Arrow diagonal />
            </Link>
          ))}
        </div>
      </section>
      <section className={s.future} id="human-led">
        <div className={s.wrap}>
          <Mind />
          <div className={s.affect}>
            <h2>
              Imagine what more <em>we could achieve.</em>
            </h2>
            <p>
              As artificial intelligence expands what’s possible, how could we
              transform the way organisations make, manage and measure impact?
            </p>
            <Link className={s.cta} href="/beyond-the-report">
              Explore The Future of Impact <Arrow />
            </Link>
          </div>
        </div>
      </section>
      <section className={s.impact} id="our-intelligence">
        <div className={s.wrap}>
          <div>
            <p className={s.label}>Our Impact</p>
            <h2>
              Together, we can raise the standard of <em>social impact.</em>
            </h2>
            <p>
              We’re a social enterprise. We set targets, track our progress and
              use what we learn to improve how impact is defined, made, managed,
              measured and reported. Every organisation that takes part helps us
              learn.
            </p>
            <div className={s.sdg}>
              <Image
                src="/impact/un-sdg-17.jpg"
                alt="United Nations Sustainable Development Goal 17 — Partnerships for the Goals"
                width={466}
                height={466}
                unoptimized
              />
              <p>
                We aim to contribute to SDG 17 through shared learning,
                partnerships and accessible expertise and technology that
                strengthen organisations working towards sustainable
                development.
              </p>
            </div>
            <Link href="/impact">
              See our framework, targets and progress <Arrow diagonal />
            </Link>
            <p>
              {published
                ? `${published.toLocaleString("en-GB")} eligible reports assessed in our published evidence snapshot.`
                : `Our first benchmarking milestone is ${publicEvidenceMilestone} eligible reports.`}
            </p>
          </div>
          <div className={s.founding}>
            <Link className={s.fifty} href="/founding-50">
              <span>Join our Founding</span>
              <strong>50</strong>
              <span>Explore the offer</span>
            </Link>
            <p>
              Your £29 Ultimate AI purchase includes a £150 review with Marcus
              Warry ACA if you qualify for the Founding 50.
            </p>
          </div>
        </div>
      </section>
      <section className={s.end}>
        <div className={s.wrap}>
          <h2>
            Where shall <em>we start?</em>
          </h2>
          <Start />
          <nav aria-label="Ways to get started">
            {[
              ["Free Social Impact Excellence report review", review],
              ["Impact Maturity Assessment", excellence.path],
              ["£50 project kickoff", bespokeSolutionsPath + "#kickoff"],
            ].map(([label, url]) => (
              <Link key={url} href={url}>
                {label} <Arrow diagonal />
              </Link>
            ))}
          </nav>
        </div>
      </section>
    </div>
  );
}
