import Image from "next/image";
import Link from "next/link";
import { Connection, Mind } from "@/components/director-art";
import { ReportWindow } from "@/components/report-window";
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
const review = "/impact-report-reviews#upload",
  maturity = "/excellence/snapshot";
const audiences = [
  [
    "Charities and NGOs",
    "Show what changes for people.",
    review,
    "M40 56 14 30C2 14 24 0 40 20 56 0 78 14 66 30ZM6 57l16 13h36l16-13",
  ],
  [
    "Social enterprises and B Corps",
    "Put purpose into daily decisions.",
    "/for-b-corps",
    "M40 68V32Q12 34 12 8Q40 7 40 32ZM40 45Q40 13 70 13Q71 45 40 45ZM16 68h48",
  ],
  [
    "Corporates and brands",
    "Make claims you can stand behind.",
    "/social-impact-claims-code",
    "M8 68h64M15 68V21h21v47M36 68V8h28v60M46 20h8M46 31h8M46 42h8M46 53h8M25 33v5M25 48v5",
  ],
  [
    "People and impact professionals",
    "Grow your skills and influence.",
    ongoingSupportPath,
    "M30 38a13 13 0 1 0 0-26 13 13 0 0 0 0 26ZM7 70q0-22 23-22t23 22ZM61 8q0 15-13 15 13 0 13 15 0-15 13-15-13 0-13-15Z",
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
function Mark({ path }: { path: string }) {
  return (
    <svg className={s.mark} aria-hidden="true" viewBox="0 0 80 80" fill="none">
      <circle fill="#ff5825" cx="54" cy="47" r="22" />
      <path
        d={path}
        stroke="currentColor"
        strokeWidth="4.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
function Start() {
  return (
    <Link className={s.cta} href="/get-started">
      Get Started <Arrow />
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
    "/brand/purpose-works.png",
    "Purpose Works",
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
            <div className={s.actions}>
              <Start />
              <a href="#platform">Discover what we do ↓</a>
            </div>
          </div>
          <Connection />
        </div>
      </header>
      <section id="platform" className={s.platform}>
        <div className={s.wrap}>
          <h2>
            Your digital platform for understanding, managing and{" "}
            <em>improving social impact.</em>
          </h2>
          <div>
            <p>
              Free tools. Powerful intelligence. Human support when you need it.
            </p>
            <p>
              We’re a social enterprise making specialist expertise accessible
              to everyone.
            </p>
          </div>
          <div className={s.pair}>
            <Link href={ongoingSupportPath}>
              <b>Already have an impact team?</b>
              <span>
                Give them extra expertise and tools. <Arrow diagonal />
              </span>
            </Link>
            <Link href="/get-started">
              <b>No impact team yet?</b>
              <span>
                Work directly with our specialists. <Arrow diagonal />
              </span>
            </Link>
          </div>
        </div>
      </section>
      <section className={s.who} id="audiences">
        <div className={s.wrap}>
          <h2 className={s.label}>Who we’re here for</h2>
          <Link className={s.invest} href="/for-funders">
            <Mark path="M10 62v-9l25-9q5-1 5 5l-12 7M35 54l27-15q10-5 9 4L39 68H10ZM38 34V7M25 20 38 7l13 13M15 34V23M61 34V23" />
            <div>
              <h3>
                Investors and funders <Arrow diagonal />
              </h3>
              <p>
                Give every organisation you back the tools to grow its impact.
              </p>
            </div>
          </Link>
          <svg
            className={s.branches}
            aria-hidden="true"
            viewBox="0 0 1000 90"
            preserveAspectRatio="none"
          >
            {[125, 375, 625, 875].map((x) => (
              <path key={x} d={`M500 0C500 58 ${x} 24 ${x} 90`} />
            ))}
          </svg>
          <div className={s.people}>
            {audiences.map(([name, desc, path, icon]) => (
              <Link key={name} href={path}>
                <Mark path={icon} />
                <h3>
                  {name} <Arrow diagonal />
                </h3>
                <p>{desc}</p>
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
            <Link className={s.cta} href={maturity}>
              Assess your impact maturity <Arrow />
            </Link>
            <Link href={excellence.path}>
              Explore Social Impact Excellence →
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
                src={pic}
                width={180}
                height={122}
                alt={alt}
                sizes="(max-width:760px) 100px,170px"
              />
              <div>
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
            <span>{published ? "Public evidence" : "Founding 50"}</span>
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
              ["Impact Maturity Assessment", maturity],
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
