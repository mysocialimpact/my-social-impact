import Image from "next/image";
import { useEffect, useState } from "react";
import { brief } from "@/lib/publication";
import {
  stopReasons,
  paidAssessmentAnchor,
} from "@/lib/paid-assessment-progress";
import type { PaidReport, PurchasedReport } from "@/lib/paid-assessments";
import {
  frameworkLogos,
  frameworkNames,
  REVIEW_ORDER,
  type Framework,
} from "@/lib/rubric";
import { CreativeCaveat } from "./creative-caveat";
import { SectionEvidence } from "./paid-assessment-reports";
import { ReviewLearning } from "./review-learning";
import { REPORT_VERSION } from "@/lib/report-methodology";
import { ReportDownload } from "./ultimate-download";
import "./ultimate-results.css";

type Item = PurchasedReport & {
  orderId: string;
  framework: Framework;
};
type Assessment = Item & {
  result: PaidReport;
};
export type Benchmark = {
  count: number | null;
  goal: number;
  granted: boolean;
  measuredAt?: string;
};

export function ultimateBundle(reports: PurchasedReport[]) {
  const items = reports.filter(
    (r): r is Item =>
      !!r.framework &&
      !!r.orderId &&
      (r.sourceTier ?? r.tier) === "ultimate" &&
      !r.historical,
  );
  return items.filter((r) =>
    REVIEW_ORDER.every((f) =>
      items.some(
        (other) => other.orderId === r.orderId && other.framework === f,
      ),
    ),
  );
}

const readingQuestions = {
  outcomes: "What changed?",
  scale: "How much changed?",
  limitations: "What are the limits?",
  nextSteps: "What happens next?",
};
const guides = {
  excellence: {
    short: "Excellence",
    question: "How do you manage your impact?",
    intro:
      "You know what goes into delivering your work. Here’s how clearly a reader can follow your decisions, see what changed and understand what you learnt.",
    limitation:
      "Good practice can go undocumented. These findings cover what a reader can see in your report.",
  },
  claims: {
    short: "Claims Code",
    question: "Can readers trust your claims?",
    intro:
      "Think of a reader asking, “How do you know?” Here’s where your evidence helps them trust your claims and where a little more context would help.",
    limitation:
      "We compared your claims with the evidence you shared. Independent verification would require access to the underlying records.",
  },
  report: {
    short: "Design Review",
    question: "How well does your story come across?",
    intro:
      "Picture someone opening your report for the first time. Here’s what draws their eye, what helps them follow the story and where they might lose the thread.",
    limitation:
      "Your audience brings its own needs and experience to the page. Testing a few pages with real readers can help you decide which changes to make.",
  },
};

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
  return priority(r).action;
}

const anchor = (r: Item) => paidAssessmentAnchor(r.orderId, r.framework);
const priority = (r: Assessment) => roadmap(r)[0];

function roadmap(r: Assessment) {
  // Original design sections were stored in rubric order. Show the largest
  // weighted point gaps first, leaving all official scores untouched.
  const gap = (name: string) => {
    const p = r.scores?.principles.find((p) => p.name === name);
    return p?.score == null ? -1 : p.maximum - p.score;
  };
  return [...r.result.sections].sort((a, b) =>
    r.framework === "report"
      ? gap(b.principle) - gap(a.principle)
      : (a.priority ?? 6) - (b.priority ?? 6),
  );
}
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

function Report({
  report,
  review,
  organisation,
  title,
}: {
  report: Assessment;
  review: string;
  organisation: string;
  title: string;
}) {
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
          <p>{brief(result.summary)}</p>
          {brief(result.summary) !== result.summary && (
            <details className="ur-executive">
              <summary>Full executive summary</summary>
              <p>{result.summary}</p>
            </details>
          )}
          <div className="ur-coverage">
            {scores && (
              <span>
                {scores.coverage} of {scores.total} criteria scored
              </span>
            )}
            {audit && <span>{audit.inspectedPages.length} pages examined</span>}
          </div>
          <a className="ur-plan-link" href={"#" + anchor(report) + "-plan"}>
            Jump to your improvement plan ↓
          </a>
          <ReportDownload
            report={report}
            organisation={organisation}
            title={title}
            plan={roadmap(report)}
          />
        </div>
        <Score report={report} />
        <nav className="ur-profile" aria-label="Explore each area">
          {scores?.principles.map((p) => {
            const index = result.sections.findIndex(
              (s) => s.principle === p.name,
            );
            if (index < 0) return null;
            return (
              <a key={p.name} href={"#" + anchor(report) + "-finding-" + index}>
                <span>{p.name}</span>
                <span className="ur-meter" aria-hidden="true">
                  <i
                    style={{
                      width:
                        p.score == null
                          ? "0%"
                          : (p.score / p.maximum) * 100 + "%",
                    }}
                  />
                </span>
                <strong>
                  {p.score == null ? "Unscored" : p.score + " / " + p.maximum} ↓
                </strong>
              </a>
            );
          })}
        </nav>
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
      {audit?.editorial.readerTest && (
        <details className="ur-scan">
          <summary>Reader test · How easy is it to find the answers?</summary>
          <p>
            This AI review follows four questions through your pages. Try them
            with your readers too.
          </p>
          <div>
            {(
              Object.keys(readingQuestions) as (keyof typeof readingQuestions)[]
            ).map((key) => {
              const answer = audit.editorial.readerTest[key];
              return (
                <section key={key}>
                  <h3>{readingQuestions[key]}</h3>
                  <strong>
                    {answer.access === "easy"
                      ? "Easy to find"
                      : answer.access === "effortful"
                        ? "Takes some effort"
                        : "Not found"}
                  </strong>
                  <p>{answer.finding}</p>
                  {answer.page && (
                    <a href={source(answer.page)}>
                      Open PDF page {answer.page} →
                    </a>
                  )}
                </section>
              );
            })}
          </div>
        </details>
      )}
      <section className="ur-analysis">
        <h3>
          Explore your {framework === "excellence" ? "five pillars" : "scores"}
        </h3>
        <p>
          Each row shows how many points it contributes to your score out of
          100. {audit && "Displayed area scores are rounded. "}Open a finding
          for examples and practical next steps.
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
                <details className="ur-tests">
                  <summary>
                    Explore the evidence and scoring ·{" "}
                    {section.criteria?.length} criteria
                  </summary>
                  <SectionEvidence section={section} source={source} />
                </details>
              </div>
            </details>
          );
        })}
        <details className="ur-more">
          <summary>How we reached this score</summary>
          <p>{guide.intro}</p>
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
      <section className="ur-road" id={anchor(report) + "-plan"} tabIndex={-1}>
        <span className="ur-kicker">Your improvement plan</span>
        <h3>What to tackle first</h3>
        <p>
          {framework === "report"
            ? "Ordered by the points available to gain in each design area. Start with changes that most help your readers."
            : "In priority order for your next report. Select a step to revisit the finding."}
        </p>
        <ol>
          {roadmap(report).map((section, i) => (
            <li key={section.principle}>
              <a
                href={
                  "#" +
                  anchor(report) +
                  "-finding-" +
                  result.sections.indexOf(section)
                }
              >
                <span aria-hidden="true">0{i + 1}</span>
                <div>
                  <strong>{section.principle} ↑</strong>
                  <p>{section.action}</p>
                </div>
              </a>
            </li>
          ))}
        </ol>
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
  onRetry,
  benchmark,
}: {
  reports: Item[];
  review: string;
  organisation: string;
  title: string;
  onRetry: (report: PurchasedReport) => Promise<void>;
  benchmark?: Benchmark;
}) {
  const [hash, setHash] = useState(() =>
    typeof window === "undefined" ? "" : window.location.hash,
  );
  const [repeat, setRepeat] = useState(0);
  useEffect(() => {
    const update = () => setHash(location.hash);
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);
  const selected = reports.find(
    (r) =>
      hash === "#" + anchor(r) ||
      hash === "#" + anchor(r) + "-plan" ||
      hash.startsWith("#" + anchor(r) + "-finding-"),
  );
  const order = selected?.orderId ?? reports[0].orderId;
  const group = REVIEW_ORDER.map((f) =>
    reports.find((r) => r.orderId === order && r.framework === f)!,
  );
  const current = selected ?? group[0];
  const ready = group.filter(isReady).length;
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
  }, [hash, !!selected, repeat]);
  return (
    <div
      className="ur"
      id="private-paid-reports"
      tabIndex={-1}
      onClick={(event) => {
        if (
          event.target instanceof Element &&
          event.target.closest("a")?.getAttribute("href") === hash &&
          !event.metaKey &&
          !event.ctrlKey &&
          !event.shiftKey
        )
          setRepeat((value) => value + 1);
      }}
    >
      <header className="ur-welcome">
        <div>
          <span className="ur-kicker">Ultimate AI · Private report</span>
          <h1>
            {organisation}{" "}
            <em>{title !== organisation ? title : "Your impact review"}</em>
          </h1>
          <p>
            Advanced AI reviews your report against 65 criteria. Explore the
            evidence and your priorities for the next edition.
          </p>
        </div>
        <div className="ur-count" role="status">
          <strong>{ready} of 3 ready</strong>
          <a href="#original-free-snapshot">Revisit free snapshot ↓</a>
          <a href="/reviews">My Progress →</a>
        </div>
      </header>
      <nav className="ur-jump" aria-label="Jump to a report">
        {group.map((r) => (
          <a key={r.framework} href={"#" + anchor(r)} data-method={r.framework}>
            <span>{guides[r.framework].short}</span>
            <strong>
              {isReady(r)
                ? (r.scores?.overall ?? "Unscored")
                : r.status === "needs_help"
                  ? "Get help"
                  : "In progress"}{" "}
              ↓
            </strong>
          </a>
        ))}
      </nav>
      <nav className="ur-cards" aria-label="Your three assessments">
        {group.map((r) => {
          const failed = r.status === "needs_help";
          const available = isReady(r);
          return (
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
                  loading="eager"
                />
                {available ? (
                  <Score report={r} />
                ) : (
                  <span className="ur-state">
                    {failed
                      ? "Needs attention"
                      : r.generation === "retrying"
                        ? "Retry scheduled"
                        : r.generation === "queued"
                          ? "Queued"
                          : "In progress"}
                  </span>
                )}
              </span>
              <strong>{frameworkNames[r.framework]}</strong>
              <span className="ur-question">
                {guides[r.framework].question}
              </span>
              <span className="ur-caption">
                {available
                  ? brief(r.result.headline || r.result.summary)
                  : failed
                    ? reason(r)
                    : r.processing?.message ||
                      "Waiting for the review to start."}
              </span>
              <b>
                {available
                  ? r === current
                    ? "Read selected report ↓"
                    : "Ready · Read report ↓"
                  : failed
                    ? "See recovery options ↓"
                    : "Check progress ↓"}
              </b>
            </a>
          );
        })}
      </nav>
      {ready < 3 && (
        <p className="ur-save">
          Your order is saved.{" "}
          {group.some((r) => r.status === "preparing")
            ? "You can leave while we work and return through My Progress. "
            : ""}
          You won’t need to upload or pay again.
        </p>
      )}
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
        {isReady(current) ? (
          <Report
            key={anchor(current)}
            report={current}
            organisation={organisation}
            title={title}
            review={review}
          />
        ) : (
          <Progress
            key={anchor(current)}
            report={current}
            review={review}
            retry={onRetry}
          />
        )}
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
      <details className="ur-research">
        <summary>How benchmarking works</summary>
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
      </details>
    </div>
  );
}

function isReady(r: Item): r is Assessment {
  return r.status === "ready" && !!r.result;
}
function reason(r: Item) {
  return r.stopReason
    ? stopReasons[r.stopReason][1]
    : "We couldn’t finish this review. Your other assessments are safe.";
}
function Progress({
  report: r,
  review,
  retry,
}: {
  report: Item;
  review: string;
  retry: (report: PurchasedReport) => Promise<void>;
}) {
  const [state, setState] = useState("");
  const [learning, setLearning] = useState(false);
  const [positions, setPositions] = useState({
    excellence: 0,
    claims: 0,
    report: 0,
  });
  const failed = r.status === "needs_help";
  useEffect(() => {
    setState("");
  }, [r.status]);
  async function resume() {
    setState("Queuing your review…");
    try {
      await retry(r);
      setState("Retry queued. You can return through My Progress.");
    } catch {
      setState(
        "We couldn’t confirm the retry. Check My Progress or contact us for help.",
      );
    }
  }
  return (
    <section className="ur-pending" data-method={r.framework}>
      <span className="ur-kicker">{frameworkNames[r.framework]}</span>
      <h2>
        {failed
          ? "Let’s finish this review"
          : r.generation === "retrying"
            ? "We’ll try again automatically"
            : r.generation === "queued"
              ? "Your review is queued"
              : "Reviewing your report"}
      </h2>
      <p role="status">
        {state ||
          (failed
            ? reason(r)
            : r.processing?.message ||
              "We’ll update this page as each assessment finishes.")}
      </p>
      {failed ? (
        <div>
          {!r.stopReason && !r.qualityHold && (
            <button
              className="ur-button"
              disabled={
                state.startsWith("Queuing") || state.startsWith("Retry queued")
              }
              onClick={resume}
            >
              Retry assessment
            </button>
          )}
          <a href={"/feedback?from=/reviews/" + review}>
            Ask for help with this review →
          </a>
        </div>
      ) : (
        <>
          <button
            type="button"
            className="ur-button"
            aria-expanded={learning}
            onClick={() => setLearning(!learning)}
          >
            {learning
              ? "Close methodology"
              : "Explore the methodology slides →"}
          </button>
          {learning && (
            <ReviewLearning
              framework={r.framework}
              version={r.methodologyVersion ?? REPORT_VERSION}
              state="preparing"
              processing={r.processing}
              savedPositions={positions}
              onPositionChange={setPositions}
              embedded
              onViewResults={() => setLearning(false)}
              onRetry={() => {}}
              busy={false}
            />
          )}
        </>
      )}
    </section>
  );
}
