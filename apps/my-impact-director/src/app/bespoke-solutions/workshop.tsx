"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import dynamic from "next/dynamic";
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
    [brief, setBrief] = useState(false),
    [kind, book] = useState<Kind>(),
    [topic, seed] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [terms, showTerms] = useState(false);
  const [restored, restore] = useState(false);
  const key = "mid-pinky-open-" + scope;
  function moveTo(id: string) {
    requestAnimationFrame(() =>
      document.getElementById(id)?.scrollIntoView({ block: "start" }),
    );
  }
  function start(suggestion = "") {
    if (!started) seed(suggestion);
    open(true);
    try {
      sessionStorage.setItem(key, "1");
    } catch {}
    moveTo("conversation");
  }
  function reserve(choice: Kind) {
    book(choice);
    moveTo("kickoff");
  }
  useEffect(() => {
    if (waiting) return;
    const params = new URLSearchParams(location.search);
    const query = params.get("from");
    const suggestion =
      query === "report" || query === "maturity" ? topics[query] : "";
    let saved = false,
      hold = false;
    try {
      saved = sessionStorage.getItem(key) === "1";
      hold = !!JSON.parse(
        sessionStorage.getItem("mid-shed-hold-" + scope) || "null",
      )?.reference;
    } catch {}
    if (
      saved ||
      suggestion ||
      location.hash === "#pinky" ||
      location.hash === "#conversation"
    ) {
      seed(suggestion);
      open(true);
    }
    if (hold || params.has("project_session")) book("paid");
    restore(true);
    if (params.has("project_session") || location.hash === "#kickoff")
      moveTo("kickoff");
    else if (suggestion || ["#conversation", "#pinky"].includes(location.hash))
      moveTo("conversation");
  }, [key, scope, waiting]);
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
              My Impact Director brings impact expertise, AI and software
              development together. With The Ideas Shed, we can build practical
              tools faster and more affordably.
            </p>
            <div className={s.actions}>
              <button
                className={s.cta}
                disabled={!restored}
                onClick={() => start()}
              >
                {started ? "Return to Pinky" : "Talk to Pinky"}{" "}
                <span>
                  <Rise />
                </span>
              </button>
              <a href="#kickoff">Start for £50 ↓</a>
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
              src="/pinky/pinky-booking-point.webp"
              width={720}
              height={870}
              sizes="(max-width: 760px) 75vw, 43vw"
              alt="Pinky, The Ideas Shed’s AI project adviser, in sunglasses"
              preload
            />
            <div className={s.sticker}>
              Meet Pinky
              <span>
                <Rise reverse />
              </span>
            </div>
          </div>
        </div>
      </header>
      <section id="conversation" className={s.chat}>
        <div className={s.wrap}>
          {started ? (
            <PinkyAdviser
              book={reserve}
              onBrief={setBrief}
              onSharedEmail={setContactEmail}
              initialTopic={topic}
              defaultEmail={user?.anonymous ? "" : user?.email || ""}
            />
          ) : (
            <div className={s.invitation}>
              <Image
                alt="Pinky with a cup of tea"
                src="/pinky/tea.png"
                width={180}
                height={225}
                sizes="155px"
              />
              <div>
                <h2>
                  Three questions.
                  <br />
                  <em>One project brief.</em>
                </h2>
                <p>
                  Tell Pinky, our AI adviser, what gets in your way. Speak or
                  type. Review the idea together before you share it with a
                  human.
                </p>
              </div>
              <div>
                <button
                  disabled={!restored}
                  className={s.cta}
                  onClick={() => start()}
                >
                  Let’s talk <span>→</span>
                </button>
                <small>Free · No signup</small>
              </div>
            </div>
          )}
        </div>
      </section>
      <Demonstrations start={start} />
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
                Spend 30 minutes with The Ideas Shed agreeing what to build
                first. Your £50 deposit counts towards the agreed project price.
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
          <div className={s.actions}>
            <button
              className={s.cta}
              disabled={!restored}
              aria-pressed={kind === "paid"}
              onClick={() => reserve("paid")}
            >
              Book a £50 kickoff <span>↓</span>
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
          {kind && (
            <ProjectBooking
              scope={scope}
              user={user?.anonymous ? null : user}
              initialKind={kind}
              pinkyEntry={brief}
              contactEmail={contactEmail}
            />
          )}
        </div>
      </section>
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
              Our specialist development partner builds tools like Ask SORP 2026
              and the platform you’re using now.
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
              We send your details to The Ideas Shed when you book. Sharing your
              Pinky conversation is optional. A booking you share it with keeps
              its own copy. Your browser can remember reservation references for
              30 days. <Link href="/privacy">Privacy policy</Link> ·{" "}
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
