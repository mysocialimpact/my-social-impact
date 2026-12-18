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
              Amplify your impact team’s expertise. Get expert support if you
              don’t have one.
            </p>
            <div className={s.actions}>
              <Start primary />
              <a href="#platform">Discover what we do ↓</a>
            </div>
          </div>
          <div className={s.art}>
            <HumanIntention />
          </div>
        </div>
      </header>
      <section id="team" className={s.team} aria-labelledby="team-heading">
        <div className={s.wrap}>
          <h2 id="team-heading">
            Human-led. <em>AI-powered.</em>
          </h2>
          <TeamPortraits />
          <div className={s.teamCopy}>
            <p>
              We bring together accountancy, social impact consultancy, creative
              and marketing strategy, and data and technology.
            </p>
            <Link href="/about">
              Meet the team <Arrow diagonal />
            </Link>
          </div>
        </div>
      </section>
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
      <section
        className={s.who}
        id="audiences"
        aria-labelledby="audience-heading"
      >
        <div className={s.wrap}>
          <h2 className={s.label} id="audience-heading">
            Who we’re here for
          </h2>
          <Chorus />
          <div className={s.people}>
            <Link href="/for-funders#portfolio-pilot">
              <h3>
                Investors and <em>funders</em>
              </h3>
              <p>
                Give the organisations you back the tools and expertise to grow
                their impact.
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
              Bring a draft or finished report. Get scores, insights and
              practical edits. Compare with peers as our benchmark grows.
            </p>
            <p>
              Start with a free Social Impact Excellence Snapshot. Advanced AI
              and Ultimate AI (£29) cover all three perspectives.{" "}
              <Link href="/founding-50">Explore Founding 50 →</Link>
            </p>
            <div className={s.actions} id="upload">
              <Link href={review} className={s.cta}>
                Review a report for free <Arrow />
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
          <p className={s.label}>The wider job</p>
          <h2>
            Imagine a world where social impact is taken as seriously as{" "}
            <em>financial performance.</em>
          </h2>
          <p>
            <b>Social Impact Excellence</b> outlines the job of your Impact
            Director. My Social Impact developed these five pillars to embed
            impact as a management discipline.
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
              Human-led.
              <br /> <em>AI-powered.</em>
            </h2>
            <p>
              AI can find patterns in thousands of pages. It takes human
              judgement, creativity and experience to decide what matters and
              what to do next.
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
              Change how impact is <em>defined, made, managed, measured</em> and{" "}
              <em>reported.</em>
            </h2>
            <p>
              That’s our mission as a social enterprise. Every organisation that
              takes part brings us closer.
            </p>
            <Link href="/impact">
              See our targets and progress <Arrow diagonal />
            </Link>
          </div>
          <Link className={s.fifty} href="/impact#evidence">
            <span>{published ? "Public evidence" : "Benchmark milestone"}</span>
            <strong
              data-wide={published && published >= 100 ? true : undefined}
            >
              {(published ?? publicEvidenceMilestone).toLocaleString("en-GB")}
            </strong>
            <span>
              {published
                ? "Eligible reports assessed"
                : "Eligible reports · our first target"}
            </span>
          </Link>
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
              ["Free impact report review", review],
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
