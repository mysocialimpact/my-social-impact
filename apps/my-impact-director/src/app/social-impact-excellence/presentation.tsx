"use client";
import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type KeyboardEvent,
  type CSSProperties,
} from "react";
import { PILLARS } from "@/sie/lib/questions";
import { PillarIcon } from "@/sie/components/PillarIcon";
import Image from "next/image";
import "./presentation.css";
// Eight original slides from social-impact-excellence-platform at 9c1be0e.
const chapters = [
  "The big idea",
  "A management discipline",
  "Five connected pillars",
  "The journey",
  "Why it matters",
  "Technology + expertise",
  "The people",
  "Your starting point",
];
const people = [
  {
    name: "Marcus Warry",
    role: "Co-founder · My Social Impact",
    expertise: "Chartered Accountant (ACA) · Social Impact & Strategy",
    photo: "marcus-final.jpg",
    bio: "Combines financial and strategic thinking with social impact measurement, reporting and innovation. Making complex questions practical, commercially relevant and useful for decisions.",
  },
  {
    name: "Dr Chris Arnold",
    role: "Co-founder · My Social Impact",
    expertise: "Brand, Purpose & Ethical Marketing",
    photo: "chris-final.jpg",
    bio: "Creative strategist, author and ethical marketing specialist. A former Board Director at Saatchi & Saatchi, helping organisations communicate their impact credibly and effectively.",
  },
  {
    name: "Gareth Murphy",
    role: "Specialist partner · Managing Director, Fluid IT",
    expertise: "Data, Systems & Technology",
    photo: "gareth-final.jpg",
    bio: "Connects impact strategy to the data architecture, CRM and business systems organisations need to manage, measure and report meaningful impact.",
  },
];

const journeyStages = [
  {
    title: "Maturity Assessment",
    description:
      "A subjective snapshot of where your organisation stands today, based on what you and your team believe. Receive an initial maturity score for each of the five pillars.",
  },
  {
    title: "Diagnostic",
    description:
      "Go beyond perception with a light or deep diagnostic. We examine your evidence and practices to make an objective, evidence-informed assessment of your organisation’s maturity in each pillar.",
  },
  {
    title: "Blueprint",
    description:
      "Turn the diagnostic findings into a tailored blueprint for excellence: identifying strengths, gaps, opportunities and the practical improvements your organisation needs to make.",
  },
  {
    title: "Roadmap",
    description:
      "Translate the blueprint into action. Establish clear priorities, responsibilities, milestones and realistic timescales to make meaningful progress.",
  },
  {
    title: "Continuous Improvement",
    description:
      "Measure progress, strengthen your evidence, learn from results and keep improving your organisation’s social impact over time.",
  },
];

export function ImpactPresentation() {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const headings = useRef<(HTMLHeadingElement | null)[]>([]);
  const panels = useRef<(HTMLElement | null)[]>([]);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const interacted = useRef(false);
  function go(next: number) {
    if (next < 0 || next >= chapters.length || next === index) return;
    interacted.current = true;
    setDirection(next > index ? 1 : -1);
    setIndex(next);
  }
  useEffect(() => {
    if (interacted.current)
      headings.current[index]?.focus({ preventScroll: true });
    panels.current[index]?.scrollTo({ top: 0 });
  }, [index]);
  function keys(event: KeyboardEvent) {
    if (
      (event.target as HTMLElement).closest("input,textarea,select") ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey
    )
      return;
    if (event.key === "ArrowRight") {
      event.preventDefault();
      go(index + 1);
    }
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      go(index - 1);
    }
  }
  const title = (n: number, children: ReactNode) => (
    <h2
      id={`sie-title-${n}`}
      ref={(el) => {
        headings.current[n] = el;
      }}
      tabIndex={-1}
    >
      {children}
    </h2>
  );
  const slides = [
    <>
      <p className="sie-eyebrow">
        The road to Social Impact Excellence starts here
      </p>
      {title(
        0,
        <>
          Imagine a world where social impact was taken as seriously as{" "}
          <em>financial performance.</em>
        </>,
      )}
      <p className="sie-lead">
        From good intentions to structured, measurable and lasting change.
      </p>
      <div className="sie-signature">
        <span className="sie-line" />
        <p>
          Social Impact Excellence
          <br />
          <small>Developed by My Social Impact</small>
        </p>
      </div>
    </>,
    <>
      <p className="sie-eyebrow">One idea. A different discipline.</p>
      {title(
        1,
        <>
          A management discipline
          <br />
          for <em>lasting change.</em>
        </>,
      )}
      <p className="sie-lead">
        Make social impact part of how you lead, manage, measure and improve.
      </p>
      <div className="sie-principles">
        {[
          ["Define", "Clarify the change you exist to create."],
          [
            "Design",
            "Build the governance, data and delivery systems impact needs.",
          ],
          [
            "Embed",
            "Make impact part of everyday decisions and communication.",
          ],
        ].map(([label, copy], i) => (
          <article key={label}>
            <small>0{i + 1}</small>
            <h3>{label}</h3>
            <p>{copy}</p>
          </article>
        ))}
      </div>
      <p className="sie-takeaway">
        What gets measured, managed and led gets improved.
      </p>
    </>,
    <>
      <p className="sie-eyebrow">The framework</p>
      {title(
        2,
        <>
          Five connected pillars.
          <br />
          <em>One system.</em>
        </>,
      )}
      <p className="sie-lead">
        A connected system that turns purpose into proof. You are only as strong
        as your weakest pillar.
      </p>
      <div className="sie-pillars">
        {PILLARS.map((p) => (
          <article key={p.key}>
            <small>{p.number}</small>
            <PillarIcon pillar={p.key} />
            <h3>{p.label}</h3>
            <p>{p.strapline}</p>
          </article>
        ))}
      </div>
      <p className="sie-takeaway">
        Purpose → leadership → evidence → action → understanding.
      </p>
    </>,
    <>
      <p className="sie-eyebrow">The journey</p>
      {title(
        3,
        <>
          From insight
          <br />
          to <em>excellence.</em>
        </>,
      )}
      <p className="sie-lead">
        Start with a clear baseline. Understand what sits behind it. Turn your
        priorities into action.
      </p>
      <ol className="sie-journey">
        {journeyStages.map((stage, i) => (
          <li key={stage.title}>
            <span>0{i + 1}</span>
            <h3>{stage.title}</h3>
            <p>{stage.description}</p>
          </li>
        ))}
      </ol>
    </>,
    <>
      <p className="sie-eyebrow">Why it matters</p>
      {title(
        4,
        <>
          Good intentions
          <br />
          are no longer <em>enough.</em>
        </>,
      )}
      <div className="sie-reasons">
        {[
          ["Investors", "want confidence."],
          ["Funders", "want proof."],
          ["Leaders", "need visibility."],
          ["Stakeholders", "expect transparency."],
        ].map(([label, copy]) => (
          <p key={label}>
            <span>{label}</span>
            <strong>{copy}</strong>
          </p>
        ))}
      </div>
      <p className="sie-lead">
        Close the gap between intent and impact through strategy, evidence and
        commercially aware delivery.
      </p>
      <p className="sie-fine">
        Investor ready · Greater impact · Certification ready · Sustainable
        value · Brand &amp; talent
      </p>
    </>,
    <>
      <p className="sie-eyebrow">Technology + human expertise</p>
      {title(
        5,
        <>
          Built to enhance expertise,
          <br />
          <em>not replace human judgement.</em>
        </>,
      )}
      <div className="sie-expertise">
        <article>
          <small>THE TOOLS</small>
          <h3>Make expertise accessible.</h3>
          <p>
            Proven methodologies, practical assessments, technology and AI make
            specialist guidance more accessible, affordable and scalable.
          </p>
        </article>
        <span className="sie-plus" aria-hidden="true">
          +
        </span>
        <article>
          <small>THE PEOPLE</small>
          <h3>Make the insight meaningful.</h3>
          <p>
            Experienced professionals bring judgement, challenge, interpretation
            and support—helping you decide what matters most.
          </p>
        </article>
      </div>
      <p className="sie-takeaway">
        Professional methodology. Excellent technology. Human judgement.
      </p>
    </>,
    <>
      <p className="sie-eyebrow">The people behind the thinking</p>
      {title(
        6,
        <>
          Built by people who
          <br />
          <em>understand social impact.</em>
        </>,
      )}
      <div className="sie-people">
        {people.map((person) => (
          <article key={person.name}>
            <div className="sie-portrait">
              <Image
                src={`/brand/excellence/${person.photo}`}
                width={480}
                height={400}
                alt={person.name}
                loading="lazy"
                decoding="async"
              />
            </div>
            <div>
              <p className="sie-person-role">{person.role}</p>
              <h3>{person.name}</h3>
              <p className="sie-person-expertise">{person.expertise}</p>
              <p className="sie-person-bio">{person.bio}</p>
            </div>
          </article>
        ))}
      </div>
      <a
        className="sie-text-link"
        href="https://mysocialimpact.org/#team"
        target="_blank"
        rel="noreferrer"
      >
        Meet the people behind My Social Impact →
      </a>
    </>,
    <>
      <p className="sie-eyebrow">Your starting point</p>
      {title(
        7,
        <>
          Begin your journey towards
          <br />
          <em>Social Impact Excellence.</em>
        </>,
      )}
      <p className="sie-lead">
        25 questions across five pillars. A simple, honest starting point.
        <br />
        About 10–15 minutes. Detailed guidance whenever you need it.
      </p>
      <div className="sie-closing">
        <div>
          <h3>
            Managed with rigour.
            <br />
            <em>Measured for real impact.</em>
          </h3>
          <p>
            Developed by{" "}
            <a
              href="https://mysocialimpact.org/"
              target="_blank"
              rel="noreferrer"
            >
              My Social Impact
            </a>{" "}
            to help organisations turn good intentions into measurable, lasting
            change.
          </p>
        </div>
        <a
          className="sie-shed"
          href="https://www.theideasshed.com/"
          target="_blank"
          rel="noreferrer"
        >
          <Image
            src="/brand/excellence/ideas-shed-logo.png"
            alt="The Ideas Shed"
            width={96}
            height={96}
          />
          <span>
            <small>PLATFORM PARTNER</small>
            <strong>Built by The Ideas Shed →</strong>
            <span>Where curiosity becomes something real.</span>
          </span>
        </a>
      </div>
      <p className="sie-legal">
        The Ideas Shed Limited · Registered in England and Wales · Company
        number 17380053
      </p>
    </>,
  ];
  return (
    <div
      id="presentation"
      role="region"
      aria-label="Interactive presentation"
      tabIndex={0}
      className="sie-presentation"
      onKeyDown={keys}
    >
      <div
        className="sie-stage"
        role="group"
        aria-roledescription="carousel"
        aria-label="Social Impact Excellence presentation"
        onTouchStart={(event) => {
          const t = event.touches[0];
          touch.current = { x: t.clientX, y: t.clientY };
        }}
        onTouchEnd={(event) => {
          if (!touch.current) return;
          const t = event.changedTouches[0];
          const dx = t.clientX - touch.current.x;
          const dy = t.clientY - touch.current.y;
          touch.current = null;
          if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 1.5)
            go(index + (dx < 0 ? 1 : -1));
        }}
      >
        <div className="sie-chapter">
          <span>{chapters[index]}</span>
          <span>{String(index + 1).padStart(2, "0")} / 08</span>
        </div>
        {slides.map((content, i) => (
          <section
            key={i}
            ref={(el) => {
              panels.current[i] = el;
            }}
            role="group"
            className={`sie-slide sie-slide-${i}`}
            hidden={i !== index}
            aria-labelledby={`sie-title-${i}`}
            aria-roledescription="slide"
            style={{ "--sie-direction": direction } as CSSProperties}
          >
            {content}
          </section>
        ))}
      </div>
      <div className="sie-controls">
        <div className="sie-control-side sie-control-previous">
          <button
            onClick={() => go(index - 1)}
            disabled={index === 0}
            aria-label="Previous slide"
          >
            ← <span>Previous</span>
          </button>
          <output aria-live="polite">
            {String(index + 1).padStart(2, "0")} <span>/ 08</span>
          </output>
        </div>
        <div className="sie-control-centre">
          <nav className="sie-dots" aria-label="Presentation chapters">
            {chapters.map((label, i) => (
              <button
                key={label}
                onClick={() => go(i)}
                aria-label={`${i + 1}. ${label}`}
                aria-current={i === index ? "step" : undefined}
              >
                <span />
              </button>
            ))}
          </nav>
          <Link href="/excellence/snapshot" className="sie-primary">
            Start your Impact Maturity Assessment{" "}
            <span aria-hidden="true">→</span>
          </Link>
        </div>
        <div className="sie-control-side sie-control-next">
          <button
            onClick={() => go(index + 1)}
            disabled={index === 7}
            aria-label="Next slide"
          >
            <span>Next</span> →
          </button>
        </div>
      </div>
    </div>
  );
}
