import examples from "@/lib/public-review-examples.json";
import "./homepage.css";
import { Contact } from "@/components/contact";
import { Arrow } from "@/components/icons";
import Image from "next/image";
import Link from "next/link";
import { PricingPreview } from "@/components/pricing-preview";
import { ChapterMotion } from "@/components/chapter-motion";

export const dynamic = "force-dynamic";
import { claimsCode, excellence, starterPath } from "@/lib/impact-frameworks";
import { perspectives } from "@/lib/review-proposition";

const audiences = [
  {
    name: "Charities & NGOs",
    copy: "Help trustees and supporters see whose lives you’re trying to change, what you’ve learned and where the evidence is strongest.",
  },
  {
    name: "B Corps",
    copy: "Bring your commitments to life. Show how decisions about people and planet translate into practice.",
    href: "/for-b-corps",
  },
  {
    name: "Social enterprises",
    copy: "Connect your trading activity to your social purpose. Help customers see how one supports the other.",
  },
  {
    name: "Corporates & brands",
    copy: "Give your sustainability and community claims the context readers need to understand and trust them.",
  },
  {
    name: "Investors & funders",
    copy: "Help organisations across your portfolio ask better reporting questions, without losing the context that makes each one different.",
    href: "/for-funders",
  },
];

function StartReview() {
  return (
    <Link className="button primary" href="/review">
      Review my report for free <Arrow />
    </Link>
  );
}

export default function Home() {
  return (
    <div className="campaign creative-home">
      <ChapterMotion />
      <header
        id="introduction"
        data-chapter="Introduction"
        className="home-mast"
        aria-labelledby="director-title"
      >
        <div className="mast-spread">
          <div className="meet-identity">
            <p className="chapter-label">
              My Social Impact · A social enterprise
            </p>
            <h1 id="director-title">
              MY IMPACT
              <br />
              <span>DIRECTOR.</span>
            </h1>
            <p className="meet-signature">
              Human-led. <em>AI-powered.</em>{" "}
              <span>Accessible to everyone.</span>
            </p>
          </div>
          <div className="meet-proposition">
            <h2>
              Imagine a world where everyone had an <em>Impact Director.</em>
            </h2>
            <p>
              We’re on a mission to make the expertise, tools and support of an
              Impact Director accessible to every organisation seeking to make a
              positive difference.
            </p>
            <p>
              <strong>
                Your Impact Director’s first job? Helping you improve your
                impact report.
              </strong>
            </p>
            <StartReview />
            <p className="meet-credit">
              Bring a draft or a published PDF. See your first feedback before
              signing in.
            </p>
          </div>
        </div>
      </header>
      <section
        id="audiences"
        data-chapter="Who it’s for"
        className="review-studio"
      >
        <div className="campaign-width companion-spread">
          <div className="studio-heading" data-reveal>
            <h2>
              Who we’re <em>here for.</em>
            </h2>
          </div>
          <dl className="audience-ledger">
            {audiences.map((a) => (
              <div key={a.name}>
                <dt>
                  {a.href ? <Link href={a.href}>{a.name} →</Link> : a.name}
                </dt>
                <dd>{a.copy}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
      <section
        id="reporting-journey"
        data-chapter="Reporting journey"
        className="review-studio"
      >
        <div className="campaign-width companion-spread">
          <div className="studio-heading" data-reveal>
            <h2>
              With you throughout your <em>reporting journey.</em>
            </h2>
            <p>
              Impact reporting isn’t a one-off exercise. Neither is My Impact
              Director.
            </p>
            <p>
              Bring the draft you have today. Keep your saved feedback beside
              you as you revise, then return to it when you plan the next
              edition.
            </p>
          </div>
          <figure
            className="report-cycle"
            aria-label="Draft, review, improve, repeat, then return to your draft. Continuous improvement."
          >
            <span className="cycle-draft">Draft</span>
            <span className="cycle-review">Review</span>
            <span className="cycle-improve">Improve</span>
            <span className="cycle-repeat">Repeat</span>
            <i aria-hidden="true" />
            <i aria-hidden="true" />
            <i aria-hidden="true" />
            <i aria-hidden="true" />
            <figcaption>
              Continuous
              <br />
              improvement
            </figcaption>
          </figure>
        </div>
      </section>
      <section
        id="first-job"
        data-chapter="Free review"
        className="review-studio"
        aria-labelledby="first-job-title"
      >
        <div className="campaign-width free-spread">
          <div className="studio-heading" data-reveal>
            <div>
              <p className="chapter-label">How it works</p>
              <h2 id="first-job-title">
                See what you’ll <em>discover.</em>
              </h2>
            </div>
            <p>
              Find the passages that communicate your work well, see where
              readers could draw a different conclusion and decide what to edit
              next.
            </p>
          </div>
          <div className="studio-upload">
            <div className="homepage-review-invitation">
              <p className="eyebrow">
                From a public report · charity: water, FY2024
              </p>
              <h3>People reached, or people a project expects to reach?</h3>
              <p>
                The report says the projects it funded “will bring clean water
                to 1,523,255 people”. The future tense tells readers what the
                projects are expected to achieve.
              </p>
              <p>
                <strong>An edit to try</strong> Keep that qualification beside
                the reach figure wherever it appears, including in charts and
                headlines.
              </p>
              <a href={examples.source + "#page=12"}>
                Read the source on PDF page 12 →
              </a>
            </div>
          </div>
          <div className="studio-perspectives" id="how-it-works">
            <h3>Three perspectives</h3>
            <p>
              Choose Claims Code or Social Impact Excellence for your one free
              review. A free account opens and saves the full digital findings
              for that choice. Paid reviews include all three perspectives.
            </p>
            {perspectives.map((f) => (
              <article className="studio-framework" key={f.id}>
                <Image
                  src={`/brand/${f.logo}`}
                  alt={f.name}
                  width={104}
                  height={104}
                />
                <div>
                  <p className="perspective-access">
                    {f.id === "report"
                      ? "Included in paid reviews"
                      : "Available as your free snapshot"}
                  </p>
                  <h4>{f.name}</h4>
                  {f.id !== "report" && (
                    <Link
                      href={
                        f.id === "claims" ? claimsCode.path : excellence.path
                      }
                    >
                      Explore{" "}
                      {f.id === "claims" ? claimsCode.name : excellence.name} →
                    </Link>
                  )}
                  <p className="framework-question">{f.question}</p>
                  <p className="framework-pillars">{f.pillars}</p>
                  <details className="assessment-method">
                    <summary>How this assessment works</summary>
                    <div>
                      <p>{f.explanation}</p>
                      <p>
                        Indicative scores, source references and practical
                        improvements. These reviews do not independently verify
                        your organisation’s impact.
                      </p>
                      <a href={f.href}>{f.link} →</a>
                    </div>
                  </details>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section className="review-studio" aria-labelledby="ai-starter">
        <div className="campaign-width studio-heading">
          <h2 id="ai-starter">Build on your team’s expertise.</h2>
          <div>
            <p>
              Report review is My Impact Director’s first job. We also help
              established impact leads strengthen how they work and give lean
              teams the capability to manage impact.
            </p>
            <Link href={starterPath}>
              Explore the £50 AI strategy starter →
            </Link>
          </div>
        </div>
      </section>
      <Contact />
      <section
        className="home-intelligence-statement"
        id="our-intelligence"
        data-chapter="Our mission"
        aria-labelledby="intelligence-statement-title"
      >
        <div className="campaign-width" data-reveal>
          <h2 id="intelligence-statement-title">
            Better <em>together.</em>
          </h2>
          <div>
            <p>
              As our community grows, we want charities, B Corps and funders to
              learn from comparable reports and see how reporting improves over
              time. Building reliable benchmarks will take enough comparable
              evidence, a sound method and permission to use the data.
            </p>
            <Link href="/privacy#research">
              How research permissions work →
            </Link>
          </div>
          <h3>Accessible to everyone.</h3>
          <div>
            <p>
              My Social Impact is a social enterprise. Paid reviews and
              voluntary contributions help keep a first review within reach of
              organisations with limited budgets.
            </p>
            <Link href="/impact">Our social purpose →</Link>
          </div>
        </div>
      </section>
      <PricingPreview />
      <section className="review-studio" id="upload" data-chapter="Get started">
        <div className="campaign-width studio-heading" data-reveal>
          <h2>
            Bring your <em>report.</em>
          </h2>
          <div>
            <p>A first draft is a good place to start.</p>
            <StartReview />
          </div>
        </div>
      </section>
    </div>
  );
}
