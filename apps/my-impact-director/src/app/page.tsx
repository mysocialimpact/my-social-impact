import "./homepage.css";
import "./positioning.css";
import "./director-home.css";
import Image from "next/image";
import Link from "next/link";
import { ReportScoreExample } from "@/components/report-score-example";
import { publicImpactEvidence } from "@/lib/impact-public";
import { claimsCode, excellence } from "@/lib/impact-frameworks";
import {
  bespokeSolutionsPath,
  designReviewPath,
  ongoingSupportPath,
} from "@/lib/service-journeys";
import { PILLARS } from "@/sie/lib/questions";

export const revalidate = 60;

const audiences = [
  "Charities",
  "NGOs",
  "Social enterprises",
  "B Corps",
  "Corporates",
  "Brands",
  "Investors",
  "Funders",
];

export default async function Home() {
  const impact = await publicImpactEvidence();
  return (
    <div className="director-home">
      <header className="director-vision" id="introduction">
        <div className="director-wrap director-split">
          <div>
            <p className="director-kicker">Human-led. AI-powered.</p>
            <h1>
              Imagine if every organisation had access to an{" "}
              <em>Impact Director.</em>
            </h1>
            <p>
              We’re a social enterprise combining human expertise and AI to make
              specialist impact intelligence and practical tools accessible to
              everyone.
            </p>
            <div className="director-actions">
              <Link href="/get-started" className="button primary">
                Get Started →
              </Link>
              <a href="#first-job">Discover what we do ↓</a>
            </div>
          </div>
          <Image
            className="director-landscape"
            src="/beyond-landscape.webp"
            alt=""
            width={1254}
            height={1254}
            sizes="(max-width: 760px) 82vw, 42vw"
            preload
          />
        </div>
      </header>

      <section className="director-audiences" id="audiences">
        <div className="director-wrap">
          <h2>For everyone who wants to make a difference.</h2>
          <ul>
            {audiences.map((audience) => {
              const href =
                audience === "B Corps"
                  ? "/for-b-corps"
                  : ["Investors", "Funders"].includes(audience)
                    ? "/for-funders"
                    : undefined;
              return (
                <li key={audience}>
                  {href ? <Link href={href}>{audience}</Link> : audience}
                </li>
              );
            })}
          </ul>
          <p>
            We strengthen impact directors, leads and teams, and bring
            specialist expertise to organisations without a dedicated impact
            role.
          </p>
        </div>
      </section>

      <section className="director-report" id="first-job">
        <div className="director-wrap">
          <div className="director-split">
            <div>
              <p className="director-kicker">Report Reviews</p>
              <h2>
                Your Impact Director’s first job?{" "}
                <em>A better impact report.</em>
              </h2>
              <p>
                Bring a draft or finished report. See what’s working and where
                you could make it stronger.
              </p>
              <div className="director-actions" id="upload">
                <Link
                  href="/impact-report-reviews#upload"
                  className="button primary"
                >
                  Review your report for free →
                </Link>
                <Link href="/impact-report-reviews">
                  Explore our report reviews
                </Link>
              </div>
            </div>
            <dl className="director-perspectives">
              <div>
                <dt>
                  <Link href={claimsCode.path}>Social Impact Claims Code</Link>
                </dt>
                <dd>Credibility and evidence</dd>
              </div>
              <div>
                <dt>
                  <Link href="/methodology/impact-report-excellence">
                    Social Impact Excellence
                  </Link>
                </dt>
                <dd>Impact management shown in your report</dd>
              </div>
              <div>
                <dt>
                  <Link href={designReviewPath}>The Impact Design Review</Link>
                </dt>
                <dd>Design and communication</dd>
              </div>
            </dl>
          </div>
          <ReportScoreExample anchor="review-example" />
        </div>
      </section>

      <section className="director-method" id="impact-management">
        <div className="director-wrap">
          <p className="director-kicker">Social Impact Excellence</p>
          <h2>
            Imagine a world where social impact is taken as seriously as
            financial performance.
          </h2>
          <p>
            Social Impact Excellence is the job description for your Impact
            Director. The five pillars help you see how deeply impact is
            embedded in the way your organisation works.
          </p>
          <ul className="director-pillars">
            {PILLARS.map(({ key, label }) => (
              <li key={key}>
                <Image
                  width={60}
                  height={60}
                  src={`/brand/excellence/${key === "communication" ? "communications" : key}-icon.png`}
                  alt=""
                />
                {label}
              </li>
            ))}
          </ul>
          <Link href={excellence.path}>Explore Social Impact Excellence →</Link>
        </div>
      </section>

      <section className="director-wrap director-services" id="put-it-to-work">
        <h2>How else can we help?</h2>
        <div>
          <article>
            <p className="director-kicker">Ongoing Support</p>
            <h3>Someone in your corner. All year round.</h3>
            <p>
              Regular guidance, specialist expertise and AI-powered help. From
              £149 per month.
            </p>
            <Link href={ongoingSupportPath}>Explore support options →</Link>
          </article>
          <article>
            <p className="director-kicker">Create</p>
            <h3>Bring your impact to life.</h3>
            <p>
              Create a report from £1,000 or digitise one from £500 with impact
              and design specialists using AI.
            </p>
            <Link href="/impact-report-reviews#report-production">
              Explore report creation →
            </Link>
            <Link
              href={designReviewPath + "#purpose-works"}
              className="director-partner"
            >
              <Image
                src="/brand/purpose-works.png"
                width={124}
                height={52}
                alt="Purpose Works"
              />
              <span>
                Meet Dr Chris Arnold, former Saatchi &amp; Saatchi board
                director →
              </span>
            </Link>
          </article>
          <article>
            <p className="director-kicker">We Build</p>
            <h3>Have a problem? Let’s build a solution.</h3>
            <p>
              Scope a dashboard, AI tool or bespoke build with The Ideas Shed.
              Get started for £50.
            </p>
            <Link href={bespokeSolutionsPath}>Explore what we build →</Link>
            <Link
              href={bespokeSolutionsPath + "#ideas-shed"}
              className="director-partner"
            >
              <Image
                src="/brand/the-ideas-shed.png"
                width={54}
                height={54}
                alt="Meet The Ideas Shed"
              />
            </Link>
          </article>
        </div>
      </section>

      <section className="director-future" id="human-led">
        <div className="director-wrap director-split">
          <Image
            src="/beyond/portrait.webp"
            width={984}
            height={870}
            sizes="(max-width: 760px) 82vw, 32vw"
            alt=""
          />
          <div>
            <h2>
              Human-led. <em>AI-powered.</em>
            </h2>
            <p>
              People bring judgement, creativity and impact expertise. AI helps
              us work through evidence faster and put more of that expertise
              within reach.
            </p>
            <Link href="/beyond-the-report">
              Explore The Future of Impact →
            </Link>
          </div>
        </div>
      </section>

      <section className="director-impact" id="our-intelligence">
        <div className="director-wrap director-split">
          <div>
            <p className="director-kicker">Our Impact</p>
            <h2>
              Improve how impact is defined, made, managed, measured and
              reported.
            </h2>
            <p>
              Every organisation that takes part helps us work towards that
              mission.
            </p>
            <Link href="/impact">See our targets and progress →</Link>
          </div>
          <div className="director-milestone">
            {impact.status === "published" && impact.snapshot ? (
              <>
                <strong>
                  {impact.snapshot.measurements.reports.toLocaleString("en-GB")}
                </strong>
                <p>Distinct eligible customer reports assessed</p>
              </>
            ) : (
              <>
                <h3>Founding 50</h3>
                <p>
                  Our first evidence milestone brings together 50 eligible
                  reports.
                </p>
                <Link href="/impact#benchmarking">
                  Explore our benchmarking plans →
                </Link>
              </>
            )}
          </div>
        </div>
      </section>
      <section className="director-close">
        <div className="director-wrap">
          <h2>Where shall we start?</h2>
          <Link href="/get-started" className="button primary">
            Get Started →
          </Link>
        </div>
      </section>
    </div>
  );
}
