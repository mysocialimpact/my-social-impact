"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import dynamic from "next/dynamic";
import type { PinkyState } from "@/components/workshop/pinky-types";
import { savedBooking } from "@/components/workshop/kickoff";
import { useSession } from "@/components/session";
import { UK_PROJECT_TERMS as offer } from "@/components/workshop/project-rules";
import { ideasShedUrl } from "@/lib/service-journeys";
import s from "./workshop.module.css";

const loading = () => <p role="status">Opening the workshop…</p>;
const PinkyAdviser = dynamic(
  () =>
    import("@/components/workshop/PinkyAdviser").then((m) => m.PinkyAdviser),
  { loading },
);
const ProjectBooking = dynamic(
  () =>
    import("@/components/workshop/ProjectBooking").then(
      (m) => m.ProjectBooking,
    ),
  { loading },
);
const Terms = dynamic(() =>
  import("@/components/workshop/Terms").then((m) => m.Terms),
);

function Rise({ reverse = false }: { reverse?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="1em"
      height="1em"
      stroke="currentColor"
      strokeWidth="2"
      fill="none"
      style={{
        verticalAlign: "middle",
        transform: reverse ? "rotate(180deg)" : undefined,
      }}
    >
      <path d="M4 20 20 4M5 4h15v15" />
    </svg>
  );
}
const topics = {
  report:
    "Our report review highlighted a gap in the evidence we collect. We’d like a tool that ",
  maturity:
    "Our Impact Maturity Assessment highlighted a process to improve. We’d like to ",
  dashboard:
    "We want to see which projects are on track across our portfolio. ",
  feedback:
    "We’d like a simpler way to listen to the people our work affects. ",
  assistant: "We’d like to help people find answers in our own guidance. ",
};
function Demonstrations({ start }: { start: (topic: string) => void }) {
  const [demo, setDemo] = useState(0);
  const [focus, setFocus] = useState(0);
  const [rating, rate] = useState<number>();
  const names = [
    "Portfolio dashboard",
    "Participant feedback",
    "Ask SORP 2026",
  ];
  const groups = ["All projects", "Training", "Mentoring"];
  const figures = [
    [48, 58, 51, 71, 66, 79],
    [43, 57, 40, 68, 57, 74],
    [53, 59, 62, 74, 75, 84],
  ][focus];
  return (
    <section className={s.lab} id="possibilities">
      <div className={s.wrap}>
        <div className={s.examples}>
          <div>
            <h2>
              What could we <em>build?</em>
            </h2>
            <div className={s.menu} role="group" aria-label="Choose an example">
              {names.map((name, i) => (
                <button
                  key={name}
                  onClick={() => setDemo(i)}
                  aria-pressed={i === demo}
                >
                  <span>0{i + 1}</span>
                  {name}{" "}
                  <span>
                    <Rise />
                  </span>
                </button>
              ))}
            </div>
          </div>
          <div className={s.preview}>
            <div className={s.screen} key={demo}>
              <div className={s.toolbar}>
                <i />
                <i />
                <i />
                <span>
                  {demo === 2
                    ? "Built by The Ideas Shed"
                    : "Interactive demo · fictional data"}
                </span>
              </div>
              {demo === 0 ? (
                <div className={s.chart}>
                  <div>
                    {groups.map((name, i) => (
                      <button
                        key={name}
                        aria-pressed={focus === i}
                        onClick={() => setFocus(i)}
                      >
                        {name}
                      </button>
                    ))}
                  </div>
                  <p aria-live="polite">
                    <strong>{figures[5]}%</strong> of participants reached their
                    goals in June
                  </p>
                  <div className={s.plot}>
                    {figures.map((v, i) => (
                      <div key={i}>
                        <span>{v}%</span>
                        <i style={{ height: v + "%" }} />
                        {["Jan", "Feb", "Mar", "Apr", "May", "Jun"][i]}
                      </div>
                    ))}
                  </div>
                </div>
              ) : demo === 1 ? (
                <div className={s.poll}>
                  <h3>How useful was today’s session?</h3>
                  <div>
                    {["Not useful", "A little", "Very useful"].map(
                      (option, i) => (
                        <button
                          key={option}
                          aria-pressed={rating === i}
                          onClick={() => rate(i)}
                        >
                          <svg
                            viewBox="0 0 60 60"
                            fill="none"
                            aria-hidden="true"
                            stroke="currentColor"
                            strokeWidth="3"
                          >
                            <circle cx="30" cy="30" r="28" />
                            <path
                              d={`M21 18v8m18-8v8M18 40Q30 ${[27, 40, 54][i]} 42 40`}
                            />
                          </svg>
                          {option}
                        </button>
                      ),
                    )}
                  </div>
                  <p aria-live="polite">
                    {rating === undefined
                      ? "Pick a response. Nothing is sent or saved."
                      : "Very useful · " +
                        (rating === 2 ? 15 : 14) +
                        " of 21 sample replies"}
                  </p>
                  <div className={s.tally}>
                    <i
                      style={{
                        width:
                          (rating === undefined
                            ? 70
                            : (100 * (rating === 2 ? 15 : 14)) / 21) + "%",
                      }}
                    />
                  </div>
                </div>
              ) : (
                <Image
                  src="/pinky/ask-sorp.webp"
                  width={810}
                  height={540}
                  sizes="(max-width: 760px) 88vw, 48vw"
                  alt="The Ideas Shed’s Ask SORP 2026 tool for My Social Impact"
                />
              )}
            </div>
            <p>
              {
                [
                  "See where a programme needs attention. Switch between projects to compare outcomes.",
                  "Give participants a voice, with feedback that reaches your team as it comes in.",
                  "A real My Social Impact tool. Charities ask a reporting question and find the relevant paragraphs in the SORP.",
                ][demo]
              }
            </p>
            <button
              className={s.text}
              onClick={() =>
                start(
                  [topics.dashboard, topics.feedback, topics.assistant][demo],
                )
              }
            >
              Discuss something like this with Pinky <Rise />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
type Kind = "paid" | "intro";
function Studio({ scope }: { scope: string }) {
  const { user, loading: waiting } = useSession();
  const [started, open] = useState(false),
    [conversation, setConversation] = useState<PinkyState | null>(null),
    [selection, setSelection] = useState(""),
    [kind, book] = useState<Kind>(),
    [topic, seed] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [terms, showTerms] = useState(false);
  const [restored, restore] = useState(false);
  const key = "mid-pinky-open-" + scope;
  const emailKey = "mid-pinky-contact-" + scope;
  const brief = conversation?.assessment;
  const begun = !!conversation?.exchanges.length;
  const chatLabel = brief
    ? "View my brief"
    : begun
      ? "Continue with Pinky"
      : "Talk to Pinky";
  function sharedEmail(value: string) {
    setContactEmail(value);
    try {
      if (value)
        sessionStorage.setItem(
          emailKey,
          JSON.stringify({ email: value, expires: Date.now() + 86400000 }),
        );
      else sessionStorage.removeItem(emailKey);
    } catch {
      /* Session storage is optional. */
    }
  }
  function moveTo(id: string) {
    requestAnimationFrame(() =>
      document.getElementById(id)?.scrollIntoView({ block: "start" }),
    );
  }
  function start(suggestion = "") {
    if (!restored) {
      // An early click can scroll straight away. Resume opens the right
      // conversation once we know whether the visitor is signed in.
      location.hash = "conversation";
      return;
    }
    if (!started) seed(suggestion);
    open(true);
    try {
      sessionStorage.setItem(key, "1");
    } catch {}
    moveTo(brief && started ? "pinky-brief-title" : "conversation");
  }
  function reserve(choice: Kind) {
    book(choice);
    moveTo("project-booking");
  }
  useEffect(() => {
    if (waiting) return;
    const params = new URLSearchParams(location.search);
    const query = params.get("from");
    const suggestion =
      query === "report" || query === "maturity" ? topics[query] : "";
    const draft = savedBooking("mid-shed-hold-" + scope);
    let saved = false;
    try {
      saved = sessionStorage.getItem(key) === "1";
    } catch {}
    const controller = new AbortController();
    async function resume() {
      try {
        const res = await fetch("/api/we-build/pinky/conversation?resume=1", {
          cache: "no-store",
          signal: AbortSignal.any([
            controller.signal,
            AbortSignal.timeout(6000),
          ]),
        });
        if (res.ok) {
          const current: PinkyState | null = await res.json();
          if (controller.signal.aborted) return;
          if (current?.exchanges.length) setConversation(current);
          const contact = JSON.parse(
            sessionStorage.getItem(emailKey) || "null",
          );
          if (current?.assessment && contact?.expires > Date.now())
            setContactEmail(contact.email);
          else sessionStorage.removeItem(emailKey);
        }
      } catch {
        /* Direct booking and manually opening the chat still work. */
      }
      if (controller.signal.aborted) return;
      if (
        saved ||
        suggestion ||
        location.hash === "#pinky" ||
        location.hash === "#conversation"
      ) {
        seed(suggestion);
        open(true);
      }
      if (draft?.reference || params.has("project_session")) book("paid");
      else if (draft?.returnSlot)
        book(draft.kind === "intro" ? "intro" : "paid");
      restore(true);
      if (params.has("project_session") || location.hash === "#kickoff")
        moveTo("kickoff");
      else if (
        suggestion ||
        ["#conversation", "#pinky"].includes(location.hash)
      )
        moveTo("conversation");
    }
    void resume();
    return () => controller.abort();
  }, [key, emailKey, scope, waiting]);
  return (
    <article className={s.page}>
      <header className={s.mast}>
        <div className={s.wrap}>
          <div className={s.title}>
            <p className={s.tag}>
              <span aria-hidden="true">
                <svg
                  width="1em"
                  height="1em"
                  viewBox="0 0 30 30"
                  stroke="currentColor"
                  strokeWidth="4"
                >
                  <path d="M15 0v30M0 15h30M4 4l22 22M4 26 26 4" />
                </svg>
              </span>{" "}
              We Build <i /> with The Ideas Shed
            </p>
            <h1>
              Have a problem?
              <br />
              <em>
                Let’s build
                <br /> a solution.
              </em>
            </h1>
            <p>
              <strong>Start with Pinky.</strong> Our AI adviser is on loan from
              The Ideas Shed. Three quick questions and he’ll turn your idea
              into a free project brief, ready for your £50 kickoff.
            </p>
            <div className={s.actions}>
              <button className={s.cta} onClick={() => start()}>
                {chatLabel}{" "}
                <span>
                  <Rise />
                </span>
              </button>
              <a href="#kickoff">£50 kickoff ↓</a>
            </div>
          </div>
          <div className={s.art}>
            <div className={s.stamp}>
              <svg viewBox="0 0 180 180" aria-hidden="true">
                <defs>
                  <path id="curve" d="M10 90a80 80 0 0 1 160 0" />
                </defs>
                <text>
                  <textPath href="#curve" textLength="251">
                    THREE QUESTIONS • ONE BRIEF
                  </textPath>
                </text>
              </svg>
            </div>
            <Image
              src="/pinky/original.webp"
              width={570}
              height={1100}
              sizes="(max-width: 760px) 70vw, 38vw"
              alt="Pinky, the pink cow from The Ideas Shed, holding his cup of tea"
              preload
            />
            <button className={s.sticker} onClick={() => start()}>
              Meet Pinky
              <span>
                <Rise reverse />
              </span>
            </button>
          </div>
        </div>
      </header>
      <section id="conversation" className={s.chat}>
        <div className={s.wrap}>
          {started ? (
            <PinkyAdviser
              book={reserve}
              resumed={conversation}
              onConversation={setConversation}
              returnToBooking={selection}
              onSharedEmail={sharedEmail}
              initialTopic={topic}
              defaultEmail={
                contactEmail || (user?.anonymous ? "" : user?.email || "")
              }
            />
          ) : (
            <div className={s.invitation}>
              <Image
                alt="Pinky with a cup of tea"
                src="/pinky/original.webp"
                width={125}
                height={241}
                sizes="125px"
              />
              <div>
                <h2>
                  {brief
                    ? "Splendid."
                    : begun
                      ? "Ah, you’re back."
                      : "I’m Pinky."}
                  <br />
                  <em>
                    {brief
                      ? "Your brief’s ready."
                      : begun
                        ? "Shall we carry on?"
                        : "Fancy a cuppa?"}
                  </em>
                </h2>
                <p>
                  {brief
                    ? "I’ve kept your brief handy. Have a read, then decide what to share with the team."
                    : begun
                      ? "I’ve saved our conversation. We can pick up right where we left off."
                      : "Tell me what’s getting in your way. I’ll pop the kettle on and get a brief together for the nerds downstairs."}
                </p>
              </div>
              <div>
                <button
                  disabled={!restored}
                  className={s.cta}
                  onClick={() => start()}
                >
                  {begun ? chatLabel : "Let’s talk"} <span>→</span>
                </button>
                <small>Free · No signup</small>
              </div>
            </div>
          )}
        </div>
      </section>
      <section id="kickoff" className={s.booking}>
        <div className={s.wrap}>
          <div className={s.offer}>
            <div>
              <p className={s.tag}>
                <span aria-hidden="true">
                  <svg
                    width="1em"
                    height="1em"
                    viewBox="0 0 30 30"
                    stroke="currentColor"
                    strokeWidth="4"
                  >
                    <path d="M15 0v30M0 15h30M4 4l22 22M4 26 26 4" />
                  </svg>
                </span>{" "}
                The creative kickoff
              </p>
              <h2>
                Start for <em>£50.</em>
              </h2>
              <p>
                Bring Pinky’s brief to a 30-minute session with The Ideas Shed.
                Your £50 deposit counts towards the agreed project price.
              </p>
            </div>
            <div className={s.pricing}>
              <p>
                <b>£500</b> standard <span>/</span> <b>£250</b> eligible
              </p>
              <p>{offer.satisfaction} We quote separately for extra work.</p>
              <details>
                <summary>Who qualifies for £250?</summary>
                <p>
                  {offer.eligibility} {offer.invitations}
                </p>
              </details>
              <details
                onToggle={(e) => {
                  if (e.currentTarget.open) showTerms(true);
                }}
              >
                <summary>Project and cancellation terms</summary>
                {terms && <Terms />}
              </details>
            </div>
          </div>
          <div className={s.sequence}>
            <div className={s.first}>
              <Image
                src="/pinky/original.webp"
                width={65}
                height={125}
                alt=""
              />
              <div>
                <strong>
                  {brief
                    ? "Your brief is ready"
                    : begun
                      ? "Finish your brief with Pinky"
                      : "1. Talk to Pinky for free"}
                </strong>
                <p>
                  {brief
                    ? "I’ll bring your brief to the Details step. You decide what to share."
                    : begun
                      ? "Your answers are saved. Pick up where you left off."
                      : "Answer three questions and take a free project brief into your kickoff."}
                </p>
                <button
                  className={s.text}
                  disabled={!restored}
                  onClick={() => start()}
                >
                  {chatLabel} →
                </button>
              </div>
            </div>
            <div className={s.next}>
              <strong>{begun ? "Choose a time" : "2. Choose a time"}</strong>
              <p>
                {selection
                  ? "You’ve chosen " +
                    selection +
                    ". Your time isn’t reserved yet."
                  : brief
                    ? "Review your summary before you pay."
                    : "Already know what you need? You can book directly."}
              </p>
              <button
                className={s.cta}
                disabled={!restored}
                aria-pressed={kind === "paid"}
                onClick={() => reserve("paid")}
              >
                {selection && kind === "paid"
                  ? "Return to my booking"
                  : "Book a £50 kickoff"}{" "}
                <span>↓</span>
              </button>
              <button
                className={s.text}
                disabled={!restored}
                aria-pressed={kind === "intro"}
                onClick={() => reserve("intro")}
              >
                Prefer a free 10-minute chat?
              </button>
            </div>
          </div>
          <div id="project-booking">
            {kind && (
              <ProjectBooking
                scope={scope}
                user={user?.anonymous ? null : user}
                initialKind={kind}
                chat={conversation}
                onChat={() => start()}
                onSelection={setSelection}
                contactEmail={contactEmail}
              />
            )}
          </div>
        </div>
      </section>
      <Demonstrations start={start} />
      <section id="ideas-shed" className={s.partner}>
        <div className={s.wrap}>
          <Image
            src="/brand/the-ideas-shed.png"
            width={186}
            height={155}
            alt="The Ideas Shed"
          />
          <div>
            <h2>Meet the makers.</h2>
            <p>
              My Impact Director brings the impact expertise. The Ideas Shed
              brings software developers who use AI to build faster and more
              affordably. Their work includes Ask SORP 2026 and this platform.
            </p>
            <div>
              <a href={ideasShedUrl} target="_blank" rel="noopener noreferrer">
                Visit The Ideas Shed <Rise />
              </a>
              <Link href="/ai-strategy-starter">Explore AI strategy →</Link>
            </div>
          </div>
          <details id="workshop-privacy">
            <summary>How Pinky handles your information</summary>
            <p>
              The Ideas Shed processes your messages and optional recordings
              using OpenAI. Leave out personal records and confidential details.
              You can reopen the conversation here on this browser for up to 24
              hours or clear it. A private brief link lasts seven days. If you
              request a human review, The Ideas Shed keeps that enquiry for 30
              days.
            </p>
            <p>
              We send your details to The Ideas Shed when you book. You choose
              whether to include your summary or full conversation. After you
              request a copy or a human review, this tab can remember your email
              for up to 24 hours to fill in your booking. When you go from
              Details to Pinky, this tab can restore your chosen time and
              booking details for up to 30 minutes. A booking keeps its own copy
              of what you share. Your browser can remember reservation
              references for 30 days.{" "}
              <Link href="/privacy">Privacy policy</Link> ·{" "}
              <Link href="/contact">Request help or deletion</Link>
            </p>
          </details>
        </div>
      </section>
    </article>
  );
}
export function Workshop() {
  const { user } = useSession();
  const scope = user && !user.anonymous ? user.id : "guest";
  return <Studio key={scope} scope={scope} />;
}
