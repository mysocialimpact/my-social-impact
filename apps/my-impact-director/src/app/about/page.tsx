import Image from "next/image";
import Link from "next/link";
import { CopyMarcusEmail } from "@/components/service-contact";
import { AboutIntroCalendar } from "@/components/about-intro-calendar";
import { TeamPortraits } from "@/components/team-portraits";
import { designReviewPath, ongoingSupportPath, purposeWorksUrl } from "@/lib/service-journeys";
import { excellence } from "@/lib/impact-frameworks";
import { contactService, MARCUS_EMAIL, serviceMailto } from "@/lib/services";
import "./about.css";
export const metadata = {
  title: "About My Impact Director · Our people",
  description:
    "Why My Social Impact built My Impact Director, and how Marcus Warry, Dr Chris Arnold and Gareth Murphy contribute.",
  alternates: { canonical: "/about" },
};
const founders = [
  {
    name: "Marcus Warry ACA",
    photo: "/brand/marcus-warry.jpg",
    role: "Chartered Accountant and Social Impact Consultant",
    bio: "Marcus brings the discipline of accounting and audit to impact strategy. He asks what the evidence supports, who is accountable and what a team can do differently as a result.",
  },
  {
    name: "Dr Chris Arnold",
    photo: "/brand/chris-arnold.webp",
    role: "Creative strategist, social impact strategist and thought architect",
    bio: "A former creative and board director at Saatchi & Saatchi, Chris brings behavioural understanding and a communicator’s eye. He challenges assumptions and asks whose perspective might change the story.",
  },
];
export default async function AboutPage({
  searchParams,
}: {
  searchParams: Promise<{
    service?: string | string[];
    enquiry?: string | string[];
  }>;
}) {
  const { service, enquiry } = await searchParams;
  const isStarter = enquiry === "ai-strategy-starter";
  const email = isStarter
    ? `mailto:${MARCUS_EMAIL}?subject=${encodeURIComponent("My Impact Director — £50 AI strategy starter enquiry")}`
    : typeof service === "string" && service !== "general"
      ? serviceMailto(contactService(service))
      : "mailto:marcus@mysocialimpact.org";
  return (
    <article className="about-story">
      <header
        id="introduction"
        data-chapter="Our belief"
        className="about-cover"
      >
        <div className="about-frame">
          <h1>
            Make the most of AI.<span>Never lose the human.</span>
          </h1>
          <div className="about-cover-detail">
            <TeamPortraits aboveFold />
            <div className="about-cover-copy">
              <p>
                We believe artificial intelligence should do as much of the
                heavy lifting as possible — making expert analysis faster, more
                affordable and accessible to everyone.
              </p>
              <p>
                But real progress happens between people. Through conversations,
                relationships, judgement, creativity and the ability to turn
                intelligence into meaningful action.
              </p>
            </div>
          </div>
        </div>
      </header>
      <section
        id="origin"
        data-chapter="Our origin"
        className="about-frame about-spread"
      >
        <h2>
          Born from a <span>simple belief.</span>
        </h2>
        <div>
          <p className="about-lead">
            Better intelligence should be available to everyone.
          </p>
          <p>
            At My Social Impact, our work in measurement, accounting, strategy
            and creative communication kept bringing us back to two
            difficulties. Credible evidence takes time and money to produce.
            Even a well-evidenced report can leave a team wondering what to
            change.
          </p>
          <p>
            AI offered a way to bring detailed analysis within reach. Our
            experience showed how much difference a good question, a
            conversation and professional judgement make. My Impact Director
            grew from the ambition to bring those together.
          </p>
        </div>
      </section>
      <section
        id="our-purpose"
        data-chapter="Purpose & vision"
        className="about-declarations"
      >
        <div className="about-frame">
          <div>
            <p className="about-label">Our purpose</p>
            <h2>Better reporting. Better understanding. Greater impact.</h2>
            <p>
              We’re a social enterprise helping organisations define, make,
              manage, measure and report on impact. Our first job is to
              <Link href="/impact-report-reviews">
                {" "}
                help improve your impact report
              </Link>
              .
            </p>
          </div>
          <div>
            <p className="about-label">Our vision</p>
            <h2>
              Imagine if every organisation had access to an Impact Director.
            </h2>
            <p>
              We want specialist expertise to be within reach of charities,
              businesses and the organisations that fund them. We combine human
              judgement and AI to strengthen existing impact teams and help
              organisations without dedicated expertise build their own
              capability.
            </p>
            <Link href="/impact">Explore our public impact evidence ↗</Link>
          </div>
        </div>
      </section>
      <section
        id="our-thinking"
        data-chapter="AI & people"
        className="about-frame about-thinking"
      >
        <h2 id="human-judgement">
          Good intelligence informs.<span>Human intelligence transforms.</span>
        </h2>
        <div className="about-columns">
          <div>
            <h3>Artificial intelligence</h3>
            <p>
              AI helps examine reports, check evidence and spot patterns at a
              speed and cost that opens up expert analysis to more
              organisations. We automate the work we can do reliably.
            </p>
          </div>
          <div>
            <h3>Human intelligence</h3>
            <p>
              People shape the methods, choose the questions and interpret what
              matters. They bring imagination and accountability to a
              conversation, and build the relationships that turn a finding into
              action.
            </p>
          </div>
        </div>
      </section>
      <section
        id="our-people"
        data-chapter="Our people"
        className="about-people"
      >
        <div className="about-frame">
          <h2>
            Different minds.<span>One shared ambition.</span>
          </h2>
          <p>
            Marcus and Chris co-founded My Social Impact. Their complementary
            approaches shape the questions and methods built into My Impact
            Director.
          </p>
          <div className="about-columns">
            {founders.map((f) => (
              <article key={f.name}>
                <Image
                  src={f.photo}
                  alt={f.name}
                  width={840}
                  height={900}
                  sizes="(max-width: 700px) 90vw, 44vw"
                />
                <h3>{f.name}</h3>
                <p className="about-role">{f.role}</p>
                <p>{f.bio}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section className="about-frame about-spread" id="human-expertise" data-chapter="Human expertise">
        <div>
          <p className="about-label">Specialist delivery</p>
          <h2>Put good advice <span>into practice.</span></h2>
        </div>
        <div>
          <a href={purposeWorksUrl}>
            <Image src="/brand/purpose-works.png" alt="Purpose Works" width={185} height={77} />
          </a>
          <p>
            Chris brings creative strategy, marketing and communications to
            Purpose Works. We work with the team on impact storytelling, design
            and helping readers understand what the evidence says.
          </p>
          <p><Link href={designReviewPath + "#purpose-works"}>Meet our creative delivery partner →</Link></p>
          <p><Link href={ongoingSupportPath}>Explore ongoing impact support →</Link></p>
        </div>
      </section>
      <section
        id="data-and-technology"
        data-chapter="Supporting partner"
        className="about-partner"
        aria-labelledby="gareth-murphy"
      >
        <div className="about-frame about-partner-layout">
          <div className="about-partner-portrait">
            <Image
              src="/brand/gareth-murphy.webp"
              alt="Gareth Murphy"
              width={960}
              height={1198}
              sizes="(max-width: 480px) 90vw, 430px"
            />
          </div>
          <div className="about-partner-copy">
            <p className="about-label">Data, systems and technology</p>
            <h2 id="gareth-murphy">Gareth Murphy</h2>
            <p className="about-lead">CEO of Fluid IT</p>
            <p>
              Gareth helps organisations build the data and systems they need
              to use impact evidence in everyday decisions.
            </p>
            <div className="about-partner-credit">
              <a
                className="about-partner-logo"
                href="https://www.fluiditconsulting.co.uk/"
                aria-label="Visit Fluid IT"
              >
                <Image
                  src="/brand/fluid-consulting.png"
                  alt=""
                  width={161}
                  height={54}
                  unoptimized
                />
              </a>
              <p>
                <strong>Fluid IT is supporting this initiative.</strong> The
                team brings practical technology and data expertise to My
                Impact Director and{" "}
                <Link href={excellence.path}>Social Impact Excellence</Link>.
              </p>
            </div>
            <p>
              <a href="https://www.mysocialimpact.org/#team">
                Gareth’s profile at My Social Impact →
              </a>
            </p>
          </div>
        </div>
      </section>
      <section
        id="contact"
        data-chapter="Contact"
        tabIndex={-1}
        className="about-contact"
      >
        <div className="about-frame about-spread">
          <div>
            <h2>
              {isStarter
                ? "Enquire about the £50 AI strategy starter."
                : "Let’s talk."}
            </h2>
            {isStarter ? (
              <p className="about-lead">
                Tell Marcus about the workflow and the first improvement you’d
                like to try. You’ll agree the scope before deciding whether to
                proceed.
              </p>
            ) : (
              <>
                <p className="about-lead">
                  Sometimes the best place to start is a conversation.
                </p>
                <p>
                  Whether you have a question, an idea or something you’d like
                  to explore, I’d be delighted to hear from you.
                </p>
              </>
            )}
          </div>
          <div className="about-signature">
            <Image
              src={founders[0].photo}
              alt="Marcus Warry"
              width={100}
              height={118}
            />
            <div>
              <h3>Marcus Warry ACA</h3>
              <p>Co-founder, My Social Impact</p>
            </div>
            <a className="about-address" href={email}>
              marcus@mysocialimpact.org
            </a>
            <div className="about-contact-actions">
              <a href={email}>Email Marcus ↗</a>
              <CopyMarcusEmail />
            </div>
          </div>
        </div>
        <div
          id="intro-chat"
          data-chapter="Introductory chat"
          className="about-frame about-spread about-chat"
        >
          <div>
            <h2>Got ten minutes?</h2>
            <p className="about-lead">A free introductory chat with Marcus.</p>
            <p>
              Tell me what you’re working on, ask a question or explore whether
              we might be able to help.
            </p>
            <p>
              For a prepared report review, Ultimate AI and written next steps,{" "}
              <Link href="/book">book a professional consultation</Link>.
            </p>
          </div>
          <AboutIntroCalendar />
        </div>
      </section>
    </article>
  );
}
