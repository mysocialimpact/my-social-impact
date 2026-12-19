import Image from "next/image";
import { useEffect, useState } from "react";
import { brief, displayScore } from "@/lib/publication";
import { paidAssessmentAnchor } from "@/lib/paid-assessment-progress";
import type { PaidReport, PurchasedReport } from "@/lib/paid-assessments";
import {
  frameworkLogos,
  frameworkNames,
  REVIEW_ORDER,
  type Framework,
} from "@/lib/rubric";
import { CreativeCaveat } from "./creative-caveat";
import { SectionEvidence } from "./paid-assessment-reports";
import "./ultimate-results.css";

type Assessment = PurchasedReport & {
  orderId: string;
  framework: Framework;
  result: PaidReport;
};
export type Benchmark = {
  count: number | null;
  goal: number;
  granted: boolean;
  measuredAt?: string;
};

export function completedUltimate(reports: PurchasedReport[]) {
  const ready = reports.filter(
    (r): r is Assessment =>
      r.status === "ready" &&
      !!r.result &&
      !!r.framework &&
      !!r.orderId &&
      (r.sourceTier ?? r.tier) === "ultimate" &&
      !r.historical,
  );
  return ready.filter((r) =>
    REVIEW_ORDER.every((f) =>
      ready.some(
        (other) => other.orderId === r.orderId && other.framework === f,
      ),
    ),
  );
}

const guides = {
  excellence: {
    short: "Excellence",
    question: "How do you manage your impact?",
    intro:
      "You know what goes into delivering your work. Here’s how clearly a reader can follow your decisions, see what changed and understand what you learnt.",
    limitation:
      "Good practice can go undocumented. These findings cover what a reader can see in your report.",
    focus: "how your work leads to change",
  },
  claims: {
    short: "Claims Code",
    question: "Can readers trust your claims?",
    intro:
      "Think of a reader asking, “How do you know?” Here’s where your evidence helps them trust your claims and where a little more context would help.",
    limitation:
      "We compared your claims with the evidence you shared. Independent verification would require access to the underlying records.",
    focus: "the evidence behind your claims",
  },
  report: {
    short: "Design Review",
    question: "How well does your story come across?",
    intro:
      "Picture someone opening your report for the first time. Here’s what draws their eye, what helps them follow the story and where they might lose the thread.",
    limitation:
      "Your audience brings its own needs and experience to the page. Testing a few pages with real readers can help you decide which changes to make.",
    focus: "what readers should notice first",
  },
};

function interpretation(r: Assessment) {
  const score = r.scores?.overall;
  if (score == null)
    return "We couldn’t give a reliable overall score. Explore the individual findings below.";
  const focus = guides[r.framework].focus;
  const band =
    r.framework === "report" && score < 60
      ? "There’s room to improve the reading experience"
      : displayScore(score)?.label;
  const next = score >= 80 ? "Keep drawing attention to " : "Help readers see ";
  return band + ". " + next + focus + ".";
}

// Questions give readers a starting point. Recommendations and supporting
// quotations below them come directly from the assessed document.
const prompts: Record<string, string> = {
  Purpose: "Who are you helping, and what do you want to change?",
  Leadership: "Who takes responsibility for the results?",
  Data: "How will you know what changed for people?",
  Delivery: "How did feedback shape your work?",
  Communications: "What should readers remember?",
  Evidence: "What supports your most important claim?",
  Proportion: "How much can you say with confidence?",
  Transparency: "Can readers see how you got your figures?",
  Balance: "What didn’t go as planned?",
  Learning: "What have you done differently as a result?",
  "Readability & Copy":
    "Can readers follow the story without losing their place?",
  "Information Hierarchy": "What should catch the eye first?",
  "Visual Design": "Do the pages feel like they belong to you?",
  Storytelling: "Whose experience brings your work to life?",
  "Data Presentation": "What do you want the numbers to show?",
};

function firstStep(r: Assessment) {
  const section = priority(r);
  const action = brief(section.action, true);
  if (
    section.principle === "Data" &&
    /outcome indicator/i.test(action) &&
    /denominators/i.test(action)
  )
    return "Choose a few ways to track change. Say when you asked, how many people the figures cover and how you selected stories or made estimates.";
  if (
    section.principle === "Transparency" &&
    /methods and limitations/i.test(action) &&
    /feedback/i.test(action)
  )
    return "Add a short box explaining where your figures came from, how you collected feedback and where readers should treat estimates with care.";
  return action;
}

const anchor = (r: Assessment) => paidAssessmentAnchor(r.orderId, r.framework);
const priority = (r: Assessment) =>
  r.result.sections.find((s) => s.priority === 1) ?? r.result.sections[0];

function Score({ report }: { report: Assessment }) {
  const value = report.scores?.overall;
  return (
    <span className="ur-dial">
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <circle cx="60" cy="60" r="54" stroke="currentColor" />
        <circle
          cx="60"
          cy="60"
          r="54"
          stroke="var(--accent)"
          pathLength="100"
          strokeDasharray={String(value ?? 0) + " 100"}
          transform="rotate(-90 60 60)"
        />
      </svg>
      <strong>{value ?? "—"}</strong>
      <small>{value == null ? "Withheld" : "out of 100"}</small>
    </span>
  );
}

function Report({ report, review }: { report: Assessment; review: string }) {
  const { framework, result, scores } = report;
  const guide = guides[framework];
  const source = (page: number) =>
    "/reviews/" + review + "/source?page=" + page;
  const audit = result.designAudit;
  const top = scores?.principles
    .filter((p) => p.score != null && p.maximum > 0)
    .sort((a, b) => b.score! / b.maximum - a.score! / a.maximum)[0];
  const strongest = result.sections.find((s) => s.principle === top?.name);
  const first = priority(report);
  const question = prompts[first?.principle];
  return (
    <article
      aria-label={frameworkNames[framework]}
      data-method={framework}
      className="ur-report"
    >
      <header className="ur-cover">
        <div>
          <Image
            alt=""
            src={frameworkLogos[framework]}
            width={100}
            height={100}
          />
          <h2>{frameworkNames[framework]}</h2>
          <p>{guide.intro}</p>
        </div>
        <Score report={report} />
      </header>
      <div className="ur-reading">
        <div>
          <h3>What’s working well</h3>
          {top && top.score! >= top.maximum / 2 && (
            <strong>One of your strongest areas is {top.name}.</strong>
          )}
          <p>
            {top &&
            top.score! >= top.maximum * 0.65 &&
            strongest &&
            strongest.finding.length < 220
              ? strongest.finding
              : result.strength || result.headline || brief(result.summary)}
          </p>
        </div>
        <div>
          <h3>Where to focus</h3>
          {question && <strong>{question}</strong>}
          <p>{first ? firstStep(report) : result.weakness}</p>
          {first && (
            <a
              href={
                "#" +
                anchor(report) +
                "-finding-" +
                result.sections.indexOf(first)
              }
            >
              Explore {first.principle} ↓
            </a>
          )}
        </div>
      </div>
      <section className="ur-analysis">
        <h3>
          Explore your {framework === "excellence" ? "five pillars" : "scores"}
        </h3>
        <p>
          Each row shows how many points it contributes to your score out of
          100. Open a finding for examples and practical next steps.
        </p>
        {result.sections.map((section, i) => {
          const grade = scores?.principles.find(
            (p) => p.name === section.principle,
          );
          const example = section.evidence[0];
          return (
            <details
              className="ur-finding"
              key={section.principle}
              id={anchor(report) + "-finding-" + i}
            >
              <summary>
                <strong>{section.principle}</strong>
                <span className="ur-meter" aria-hidden="true">
                  <i
                    style={{
                      width:
                        grade?.score != null
                          ? (grade.score * 100) / grade.maximum + "%"
                          : "0%",
                    }}
                  />
                </span>
                <b>
                  {grade?.score != null ? (
                    <>
                      {grade.score}
                      <small> / {grade.maximum}</small>
                    </>
                  ) : (
                    "Unscored"
                  )}
                </b>
              </summary>
              <div className="ur-detail">
                {section === first && result.weakness && (
                  <p>{result.weakness}</p>
                )}
                <p>{section.finding}</p>
                <aside>
                  <strong>What you could do</strong>
                  <p>{section.action}</p>
                  {section.example && (
                    <p>
                      <b>For example</b> · {section.example}
                    </p>
                  )}
                </aside>
                {framework !== "report" &&
                  example &&
                  example.quote.length <= 450 && (
                    <blockquote>
                      {example.quote}{" "}
                      <a href={source(example.page)}>
                        PDF page {example.page} →
                      </a>
                    </blockquote>
                  )}
                <p>
                  <strong>What’s less certain</strong> · {section.uncertainty}
                </p>
                {section.challenge && (
                  <p>
                    <strong>Another perspective</strong> · {section.challenge}
                  </p>
                )}
                <details>
                  <summary>Explore the evidence and scoring</summary>
                  <SectionEvidence section={section} source={source} />
                </details>
              </div>
            </details>
          );
        })}
        <details className="ur-more">
          <summary>How we reached this score</summary>
          <p>{result.summary}</p>
          {result.strength && <p>{result.strength}</p>}
          <p>{scores?.explanation}</p>
          <p>{guide.limitation}</p>
          {scores && (
            <p>
              {scores.coverage} of {scores.total} criteria scored
              {report.methodologyVersion &&
                " · Methodology " + report.methodologyVersion}
            </p>
          )}
          {audit && (
            <>
              <p>
                We examined {audit.inspectedPages.length} of {audit.totalPages}{" "}
                PDF pages.
              </p>
              <p>{audit.editorial.verdict}</p>
              <p>{audit.editorial.scoreExplanation}</p>
              <details>
                <summary>Page by page observations</summary>
                {audit.observations.map((o) => (
                  <p key={o.page}>
                    <a href={source(o.page)}>Page {o.page}</a> · {o.description}
                  </p>
                ))}
              </details>
            </>
          )}
        </details>
      </section>
      {framework === "report" && (
        <CreativeCaveat
          booking
          version={
            report.methodologyVersion ?? result.methodologyVersion ?? "2.1.0"
          }
        />
      )}
    </article>
  );
}

export function UltimateResults({
  reports,
  review,
  organisation,
  title,
  introduction,
  benchmark,
}: {
  reports: Assessment[];
  review: string;
  organisation: string;
  title: string;
  introduction?: string;
  benchmark?: Benchmark;
}) {
  const [hash, setHash] = useState(() => window.location.hash);
  useEffect(() => {
    const update = () => setHash(location.hash);
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);
  const selected = reports.find(
    (r) =>
      hash === "#" + anchor(r) ||
      hash.startsWith("#" + anchor(r) + "-finding-"),
  );
  const order = selected?.orderId ?? reports[0].orderId;
  const group = REVIEW_ORDER.map((f) =>
    reports.find((r) => r.orderId === order && r.framework === f)!,
  );
  const current = selected ?? group[0];
  useEffect(() => {
    if (
      !selected &&
      ![
        "#founding-session",
        "#private-paid-reports",
        "#assessment-comparison",
        "#original-free-snapshot",
      ].includes(hash)
    )
      return;
    const target = document.getElementById(hash.slice(1));
    const disclosure = target?.closest("details");
    if (disclosure) disclosure.open = true;
    const focus =
      target instanceof HTMLDetailsElement
        ? target.querySelector("summary")
        : target;
    focus?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: "start" });
  }, [hash, !!selected]);
  const purpose = group[0].result.sections.find(
    (s) => s.principle === "Purpose",
  );
  const passage = purpose?.evidence[0];
  const quote =
    passage &&
    brief(
      passage.quote
        .replace(/^\s*\d+\s*\n/, "")
        .replace(/\s+/g, " ")
        .trim(),
    );
  const showQuote =
    quote &&
    quote.length >= 42 &&
    quote.length <= 160 &&
    /^[A-Z].*[.?!]$/.test(quote);
  const note =
    introduction || group[0].result.strength || group[0].result.summary;
  return (
    <div className="ur" id="private-paid-reports" tabIndex={-1}>
      <header className="ur-welcome">
        <div>
          <span className="ur-kicker">{organisation} · Ultimate AI</span>
          <h1>
            Thank you for taking the time <em>to reflect on your impact.</em>
          </h1>
          <p>
            {brief(note)} We hope these reviews help you tell the story of your
            work and decide where to focus next.
          </p>
          {title && title !== organisation && (
            <span className="ur-title">{title}</span>
          )}
        </div>
        {showQuote && (
          <blockquote>
            “{quote}”
            <a href={"/reviews/" + review + "/source?page=" + passage.page}>
              From your report · page {passage.page} →
            </a>
          </blockquote>
        )}
      </header>
      <nav className="ur-cards" aria-label="Your three assessments">
        {group.map((r) => (
          <a
            key={r.framework}
            data-method={r.framework}
            href={"#" + anchor(r)}
            aria-current={r === current ? "true" : undefined}
          >
            <span className="ur-art">
              <Image
                src={frameworkLogos[r.framework]}
                alt=""
                width={120}
                height={120}
              />
              <Score report={r} />
            </span>
            <strong>{frameworkNames[r.framework]}</strong>
            <span>{guides[r.framework].question}</span>
            <span className="ur-caption">{interpretation(r)}</span>
            <b>Read your assessment ↓</b>
          </a>
        ))}
      </nav>
      <aside className="ur-context">
        <strong>How to read your scores</strong>
        <p>
          We use deliberately demanding standards of excellence. A score of
          50–60 can be an encouraging starting point, with real strengths and
          room to grow. This guidance describes what your report shows. Peer
          comparisons will come once we have enough comparable reports.
        </p>
      </aside>
      <section className="ur-priorities">
        <h2>
          What to act on <em>first.</em>
        </h2>
        <div>
          {group.map((r) => {
            const first = priority(r);
            return (
              first && (
                <a
                  key={r.framework}
                  data-method={r.framework}
                  href={
                    "#" +
                    anchor(r) +
                    "-finding-" +
                    r.result.sections.indexOf(first)
                  }
                >
                  <span className="ur-kicker">
                    {guides[r.framework].short} · {first.principle}
                  </span>
                  <strong>{prompts[first.principle] || first.principle}</strong>
                  <p>{firstStep(r)}</p>
                  <b>See the finding →</b>
                </a>
              )
            );
          })}
        </div>
      </section>
      <section className="ur-switch" id={anchor(current)} tabIndex={-1}>
        <nav aria-label="Switch assessment">
          {group.map((r) => (
            <a
              key={r.framework}
              href={"#" + anchor(r)}
              aria-current={current === r ? "true" : undefined}
            >
              {guides[r.framework].short}
            </a>
          ))}
        </nav>
        <Report key={anchor(current)} report={current} review={review} />
        <nav aria-label="Continue exploring">
          {group.map((r) => (
            <a
              key={r.framework}
              href={"#" + anchor(r)}
              aria-current={current === r ? "true" : undefined}
            >
              {guides[r.framework].short}
            </a>
          ))}
        </nav>
      </section>
      <aside className="ur-bench">
        <div>
          <h2>
            Better intelligence. <em>Greater impact. Together.</em>
          </h2>
          <p>
            Thank you for taking part in this journey. With enough comparable
            reports, we’ll be able to show how reporting varies by sector,
            organisation and report type.
          </p>
          <p>
            {benchmark?.granted
              ? "Your permission lets us include this report in anonymised research. This is separate from the Founding 50 offer."
              : "Participation in anonymised benchmarking is optional and separate from the Founding 50 offer."}{" "}
            <a href="/account/research">Manage permission →</a>
          </p>
        </div>
        {benchmark?.count != null && (
          <div>
            <strong>
              {benchmark.count} <small>of {benchmark.goal}</small>
            </strong>
            <progress value={benchmark.count} max={benchmark.goal} />
            <p>
              Eligible reports with research permission towards our first
              milestone
              {benchmark.measuredAt &&
                " · " +
                  new Date(benchmark.measuredAt).toLocaleDateString("en-GB", {
                    dateStyle: "medium",
                  })}
            </p>
          </div>
        )}
        <a href="/impact#benchmarking">Explore our benchmarking work →</a>
      </aside>
    </div>
  );
}
