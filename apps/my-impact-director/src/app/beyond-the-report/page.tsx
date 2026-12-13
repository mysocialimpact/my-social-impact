import Image from "next/image";
import { Brand } from "@/components/shell";
import { Contents } from "./contents";
import { Brief, Dashboard } from "./examples";
import s from "./feature.module.css";

export const metadata = {
  title: "Beyond the report review",
  description:
    "Marcus Warry on giving every organisation access to impact expertise, from a first report review to the decisions in the room.",
  alternates: { canonical: "/beyond-the-report" },
};
const contact = "/about#contact";
function Arrow() {
  return (
    <svg
      aria-hidden="true"
      width="19"
      height="19"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <path d="M4 16 16 4M5 4h11v11" />
    </svg>
  );
}

export default function Feature() {
  return (
    <article className={s.feature} id="opening">
      <header className={s.mast}>
        <div className={s.wrap}>
          <a href="/" aria-label="My Impact Director home">
            <Brand className={s.logo} />
          </a>
          <Contents />
          <a href={contact} className={s.button}>
            Talk to Marcus <Arrow />
          </a>
        </div>
      </header>
      <div className={s.wrap}>
        <div className={s.hero}>
          <div>
            <div className={s.kicker}>The bigger picture</div>
            <h1>
              Beyond the
              <br />
              report review<span>.</span>
            </h1>
            <p>
              My ambition is for every organisation to have access to expert
              impact support. We bring specialist methods, AI and experienced
              people alongside your own team.
            </p>
            <div className={s.by}>
              <Image
                src="/brand/marcus-warry.jpg"
                alt=""
                unoptimized
                width="54"
                height="54"
              />
              <div>
                By <strong>Marcus Warry</strong>
                <small>
                  Chartered Accountant &amp; social impact consultant
                </small>
              </div>
            </div>
          </div>
          <Image
            className={s.art}
            src="/beyond-landscape.webp"
            alt="A path leads from the pages of an open report into the hills, with people walking towards an orange sun."
            width="1200"
            height="1200"
            unoptimized
            preload
          />
        </div>
        <div className={s.strip}>
          <a href="#people">
            <span aria-hidden="true">↓</span> Read the article
          </a>
          <div>12 min read</div>
          <a href="/review">
            Try a free report review <Arrow />
          </a>
        </div>

        <section className={s.row} id="people">
          <aside>
            <div className={s.label}>01 / The ambition</div>
            <div className={s.people}>
              <Image
                src="/brand/marcus-warry.jpg"
                alt="Marcus Warry"
                unoptimized
                width="100"
                height="125"
              />
              <Image
                src="/brand/chris-arnold.webp"
                alt="Dr Chris Arnold"
                unoptimized
                width="100"
                height="125"
              />
            </div>
            Marcus Warry &amp; Dr Chris Arnold
            <br />
            Co-founders, My Social Impact
          </aside>
          <div>
            <h2>Who’s doing the thinking?</h2>
            <p>
              Somewhere in your organisation, somebody is trying to work out
              what difference you make and what to do about it. You might be an
              experienced impact director with a method of your own. Or you
              might be fitting it in as an operations director, in the gap
              between a staffing meeting and a cash flow forecast.
            </p>
            <p>
              Either way, you know things about your organisation we couldn’t
              possibly know from outside it. My Impact Director starts with that
              knowledge. We agree what help would be useful and how closely
              you’d like us involved. You can{" "}
              <a href="/review">try a report review</a> today. You can also{" "}
              <a href="/services/human-director">
                work with a human Impact Director
              </a>{" "}
              on an ongoing basis.
            </p>
            <p>
              If impact is your profession, you may already have a carefully
              developed way of listening to people and interpreting what you
              hear. Perhaps the real drain on your time is pulling together
              evidence from five projects, each with its own reporting
              timetable. I’d want to understand where the work slows down before
              suggesting we add anything to it.
            </p>
            <p>
              I’m Marcus. As a Chartered Accountant and social impact
              consultant, I’m interested in what gets discussed when the figures
              come out. I can help you work out where you need support, give us
              a useful job to do and choose measures that earn their place in a
              management meeting.
            </p>
            <p>
              Dr Chris Arnold brings creative strategy and communications to the
              work. How will somebody interpret the findings? Whose experience
              gets lost when we turn a complicated result into a headline? Chris
              helps us think through how to present the answer.
            </p>
            <p>
              <a href="/about">My Social Impact</a> brings the people and the
              methodologies. The Ideas Shed contributes the product and
              technical work. Between us we develop the methods, help set up the
              approach and interpret difficult findings. Where it’s part of our
              agreement, we can join the conversation too.
            </p>
            <details>
              <summary>What does human support cost?</summary>
              <p>
                Light-touch support starts at £149 a month, ongoing support at
                £495 and embedded or bespoke support at £1,500. These are
                indicative monthly fees. We confirm the scope, including any
                meetings, and any applicable VAT in your quote.{" "}
                <a href="/pricing#human-support">Compare levels of support</a>.
              </p>
            </details>
          </div>
        </section>
        <section id="report" className={s.row}>
          <aside className={s.label}>02 / The first job</aside>
          <div>
            <h2>Why start with a report?</h2>
            <p>
              It’s a rather good way to interview us. Give us something you know
              well and see whether the questions we ask make you pause. Can you
              find the passage we’re talking about? Have we spotted something
              important? Would you take the advice?
            </p>
            <p>
              A report gives us a manageable piece of work with a beginning and
              an end. The free snapshot lets you choose one perspective, the
              Claims Code or Social Impact Excellence.{" "}
              <a href="/pricing">Paid reviews</a> offer a fuller look across all
              three perspectives.
            </p>
            <p>
              Of course, we’re reading an account of your work. Your team may
              have spent months listening to participants and given that process
              half a sentence. We can point to what’s missing from the account.
              We can’t infer that the listening never happened, or independently
              verify what people said.
            </p>
            <p>
              The interesting bit comes when you trace a sentence backwards.
              Before someone wrote it, somebody chose a figure. Before that,
              somebody decided what to ask. How much more useful could we be at
              the point when you’re choosing the question?
            </p>
          </div>
        </section>
      </div>

      <section className={s.methods} id="methods">
        <div className={s.wrap}>
          <div className={s.label}>03 / The methodologies</div>
          <h2>One sentence, three readings.</h2>
          <p>
            Imagine finding this line in a report. Here’s how the three methods
            developed by My Social Impact would take us in different directions.
          </p>
          <blockquote>
            “We helped <em>60%</em> of participants stay in work.”
          </blockquote>
          <div className={s.columns}>
            <div>
              <a href="https://www.mysocialimpact.org/social-impact-claims-code">
                Social Impact Claims Code <Arrow />
              </a>
              <h3>60% of whom?</h3>
              <p>
                Find the evidence, then ask whether the claim is in proportion
                to it. Be transparent about who answered. Give a balanced
                account of different experiences. Show what you’ve learnt from
                the gaps. And look closely at “helped”. What supports our part
                in the change?
              </p>
            </div>
            <div>
              <a href="https://socialimpactexcellence.org/">
                Social Impact Excellence <Arrow />
              </a>
              <h3>Who acts on it?</h3>
              <p>
                How does staying in work fit the purpose? Look for leadership
                taking responsibility, data informing delivery and
                communications bringing learning back to participants. This
                review examines what the report demonstrates. The full maturity
                assessment is a separate exercise.
              </p>
            </div>
            <div>
              <a href="/methodology">
                The Impact Design Review <Arrow />
              </a>
              <h3>What do you see first?</h3>
              <p>
                A huge percentage and a tiny footnote tell their own story.
                Consider the writing, visual hierarchy, design and presentation
                of data together. Does the story of one participant illuminate
                the figures, or leave the reader thinking everybody had the same
                experience?
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className={s.wrap}>
        <section className={s.row}>
          <aside className={s.label}>A fair challenge</aside>
          <div>
            <h2>Room to disagree</h2>
            <p>
              We all have a preferred version of our own story. One reason for
              using a <a href="/methodology">published method</a> is to give us
              a reference point outside it. Apply the same criteria each time.
              Show the passage, explain the reasoning and give people enough
              detail to challenge the result.
            </p>
            <p>
              Checking whether a table gives the number of respondents is fairly
              straightforward. Deciding whether the evidence justifies a claim
              about cause takes professional judgement. Deciding whether the
              opening spread moves a reader involves a degree of taste. I’d want
              those differences to be obvious in the feedback.
            </p>
            <p>
              There’s another advantage to keeping the method steady. If a
              finding changes between drafts, you can go looking for the reason.
              Did you gather better evidence? Did you explain the same evidence
              more clearly? Or did you narrow the claim? All three can improve a
              report. Only the first changes how much you know.
            </p>
            <p>
              AI can bring bias into the assessment and it can get things wrong.
              If you can show us the missing figure on page 19, we should be
              able to revisit the judgement and learn from the mistake. That’s
              how we work towards greater consistency.
            </p>
            <details>
              <summary>Could we compare reports?</summary>
              <p>
                Potentially. We’d keep the common criteria and their version
                clear, even as your own measures and brief change. We’d need
                permission, enough relevant material, genuinely comparable
                groups and evidence that we apply the method reliably. A
                comparison of reporting quality would tell us very little about
                which organisation had the greatest effect on people’s lives.
              </p>
            </details>
          </div>
        </section>
        <section className={s.row} id="brief">
          <aside className={s.label}>04 / The working brief</aside>
          <div>
            <h2>What job would you give us?</h2>
            <p>
              Here’s where we’d like to go next. I like the idea of giving My
              Impact Director a job description. You ought to be able to read it
              over a cup of tea and say, “Yes, that would save me half a day on
              Thursday,” or “Actually, we need help deciding what to measure in
              the first place.”
            </p>
            <p>
              Consider two possible assignments. Both are fictional. The
              difference is in who needs to do the thinking at each stage.
            </p>
          </div>
        </section>
        <Brief />
        <section className={s.row}>
          <aside className={s.label}>In practice / Two examples</aside>
          <div>
            <h3>When the impact lead knows the trade-off</h3>
            <p>
              A procurement proposal would put more money through qualifying
              suppliers. It would also concentrate contracts in a handful of
              larger businesses. The impact lead spots the tension with a
              commitment to support smaller social enterprises.
            </p>
            <p>
              Given the policy, a supplier list and the proposed awards, AI
              could prepare a side-by-side comparison and flag any uncertain
              classifications. The lead might ask us to challenge the options
              before the meeting. Could splitting one contract into lots keep
              smaller suppliers involved? What would it cost to administer? The
              lead takes a considered recommendation to colleagues.
            </p>
            <h3>When the operations director has an hour</h3>
            <p>
              A community programme has excellent attendance records. The
              operations director wants to know whether people who come to the
              sessions feel more connected locally. There’s very little time to
              follow up.
            </p>
            <p>
              We could help the team settle on a manageable question. “In the
              last month, have you met up with anyone you first met here?” Ask a
              few participants whether that captures what matters to them.
              Someone may value having a person to ring more than meeting up.
              That’s a useful discovery before committing to a year of data
              collection.
            </p>
            <p>
              In either case, we’d revisit the brief together as the work
              changed. A new source, a wider task or a different level of
              involvement would need agreement. Responsibility stays with the
              people named in the brief.
            </p>
          </div>
        </section>
      </div>
      <section className={s.measure} id="dashboard">
        <div className={s.wrap}>
          <div className={s.label}>05 / The management meeting</div>
          <h2>What’s behind the number?</h2>
          <div className={s.twins}>
            <p>
              One habit I’d borrow from accounting is the regular appointment in
              the diary. Keep clear records, agree what the figures mean and sit
              down together to decide what needs attention. We can do all of
              that without putting a pound sign against every social outcome.
            </p>
            <p>
              I’d like a dashboard to be central to that meeting. Start with the
              purpose and the decision. AI could suggest key performance
              indicators, but you and your advisers would decide which ones to
              keep. Let’s go back to that employment claim.
            </p>
          </div>
          <Dashboard />
          <div className={s.row}>
            <aside className={s.label}>From evidence to action</aside>
            <div>
              <h3>What would you do on Monday?</h3>
              <p>
                First, I’d change the sentence. “Of the 60 people due a
                six-month follow-up, 30 replied and 18 of those told us they’d
                stayed in paid work.” It’s a few words longer. It’s also a good
                deal more useful.
              </p>
              <p>
                {" "}
                We know nothing about the employment of half the group. People
                who found work might be especially pleased to reply. Equally,
                they might be the hardest to reach during office hours.
              </p>
              <p>
                I’d put a very different question on the agenda now. Before we
                expand the programme, could we find out who our follow-up is
                missing?
              </p>
              <p>
                Here’s one way that meeting could go, from the preparation to
                the date in the diary.
              </p>
              <ol className={s.sequence}>
                <li>
                  <strong>Prepare.</strong> Bring the register, contact attempts
                  and survey replies together. Check who was due to respond.
                </li>
                <li>
                  <strong>Review.</strong> Ask delivery staff what they know
                  about the timing of calls and how people prefer to be
                  contacted.
                </li>
                <li>
                  <strong>Decide.</strong> Test an evening call option with
                  people who’ve agreed to be contacted that way.
                </li>
                <li>
                  <strong>Assign.</strong> The programme manager owns the trial
                  and records any extra staff time.
                </li>
                <li>
                  <strong>Revisit.</strong> On 12 November, check whether we
                  heard from a wider range of people and what the extra effort
                  cost.
                </li>
              </ol>
              <p>
                The dashboard could show delivery and reach alongside outcomes,
                and keep the agreed action in view. Opening it today tells you
                what’s on file today. The outcome still describes a particular
                group six months on. Both the period and the date of the last
                update matter.
              </p>
              <p>
                I’d also leave room for a short note from the people running the
                programme. Say a local employer has just closed. It may take six
                months for that to show up in the figures. The team deciding
                whether to offer extra support to people who’ve lost their jobs
                needs to hear about it now.
              </p>
              <p>
                By the time you sit down to write the annual report, you have
                the makings of a much better paragraph. It can describe what you
                knew, what worried you, what you changed and what happened next.
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className={s.wrap}>
        <section className={s.row} id="context">
          <aside className={s.label}>06 / Context &amp; trust</aside>
          <div>
            <h2>What should we know about you?</h2>
            <p>
              Even a beautifully kept spreadsheet can mislead. Suppose you
              changed the definition of a small supplier in April. A comparison
              with March might appear to show a dramatic change in purchasing.
              One line of context could save an entire meeting.
            </p>
            <p>
              I’d start with a short agreed brief and a few selected documents.
              Part of our job would be to help tidy the picture as we go. Which
              definition was in force? Is this an agreed policy or somebody’s
              draft? Where two records disagree, we should show you the
              difference and help resolve it.
            </p>
            <h3>Bring your own intelligence</h3>
            <p>
              One option we’re exploring is BYOI. If you already work with an AI
              assistant, you could ask it to prepare a focused handover. Here’s
              a starting point you can adapt.
            </p>
            <blockquote className={s.prompt}>
              “Summarise my role, what our organisation is trying to achieve,
              our priorities and constraints. Include recent decisions and what
              we’re still unsure about. Flag assumptions and leave out unrelated
              personal information.”
            </blockquote>
            <p>
              Read it, correct it and check you have permission to share it.
              Treat it as a proposed briefing. You and your colleagues would
              decide what belongs in a lasting record, what needs checking and
              when to revisit it.
            </p>
            <details>
              <summary>Who would control access?</summary>
              <p>
                These are design requirements for future connections. We’d only
                consider a folder, mailbox or other system for a specific agreed
                task. People should be able to see which sources are connected,
                who has access and what the service used, and withdraw access.
              </p>
              <p>
                Permissions should be limited to the work agreed. The
                application and connected systems must enforce those limits. A
                sentence in an AI prompt can’t do that job.
              </p>
            </details>
          </div>
        </section>
        <section className={s.row}>
          <aside className={s.label}>The specialist case</aside>
          <div>
            <h2>Why bring in a specialist?</h2>
            <p>
              If you’re good at working with general AI, you may already get a
              very useful analysis out of it. I’d be curious to see what you’ve
              built. The test I’d set us is whether we can make one recurring
              piece of your work dependably better.
            </p>
            <p>
              Consider next month’s procurement meeting. Can we apply the same
              method, remember the agreed exception to the policy, find the
              source of a disputed figure and have someone available to
              challenge the recommendation? Would you spend more of your time
              weighing up the options?
            </p>
            <p>
              A useful trial would include the time it takes to check our work.
              If it takes you twenty minutes to draft a paper yourself and half
              an hour to untangle ours, we’ve got some thinking to do. And if we
              save you ten minutes but lose the one dissenting voice in the
              evidence, we’ve made the paper worse.
            </p>
            <p>
              That combination of method, context, preparation and professional
              judgement is the service we want to build. The fuller AI service
              is in development. Preparing a pack between meetings could come
              later, within agreed limits. There’s plenty we can do together
              today with a report and a good question.
            </p>
          </div>
        </section>
      </div>

      <section className={s.close} id="invitation">
        <div className={s.wrap}>
          <div className={s.label}>07 / An invitation</div>
          <h2>Bring me one recurring job.</h2>
          <div className={s.twins}>
            <div>
              <p>
                If you lead impact work in-house, advise organisations
                independently or see a possible role in delivering the service,
                I’d love to hear from you. Pick one responsibility that comes
                round regularly and tell me what makes it difficult.
              </p>
              <p>
                Perhaps it’s the quarterly paper for trustees. We could agree
                what a good one looks like, work through a difficult example and
                test whether our preparation actually helps you in the room.
              </p>
            </div>
            <div>
              <p>
                You might improve an assessment method, help choose a measure or
                show us a better way to organise the evidence. Before starting,
                we’d agree the scope, time involved, what each of us gets in
                return, how to credit your work and how any material may be
                used.
              </p>
              <p>
                And if you’re carrying impact alongside half a dozen other jobs,
                you’re just as welcome. Tell me about the next decision you have
                to make. We can start there.
              </p>
            </div>
          </div>
          <div className={s.end}>
            <a className={s.button} href={contact}>
              Talk to Marcus <Arrow />
            </a>
            <a href="/review">
              Try a free report review <Arrow />
            </a>
            <a href="#opening">Back to top ↑</a>
          </div>
        </div>
      </section>
    </article>
  );
}
